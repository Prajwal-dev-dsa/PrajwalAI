import json
import unittest
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch

from fastapi.testclient import TestClient

from tests.test_helpers import (
    build_synthetic_docx,
    build_synthetic_pdf,
    reset_runtime_state,
    test_env_context,
)
from backend.main import app
from backend.services import jd_service, llm_service


class TestBackendAPIRegression(unittest.TestCase):
    def setUp(self) -> None:
        reset_runtime_state()
        self.client = TestClient(app)

    def tearDown(self) -> None:
        reset_runtime_state()

    def test_root_and_health_endpoints(self) -> None:
        root_res = self.client.get("/")
        self.assertEqual(root_res.status_code, 200)
        self.assertEqual(root_res.json(), {"message": "Portfolio AI API is running"})

        health_res = self.client.get("/api/health")
        self.assertEqual(health_res.status_code, 200)
        self.assertEqual(health_res.json(), {"status": "ok", "service": "portfolio-ai-api"})

    def test_cors_allows_local_dev_origin(self) -> None:
        res = self.client.options(
            "/api/health",
            headers={
                "Origin": "http://127.0.0.1:5500",
                "Access-Control-Request-Method": "GET",
            },
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.headers.get("access-control-allow-origin"), "http://127.0.0.1:5500")

        # Arbitrary untrusted origins must not receive wildcard Access-Control-Allow-Origin.
        untrusted = self.client.options(
            "/api/health",
            headers={
                "Origin": "https://untrusted.example.invalid",
                "Access-Control-Request-Method": "GET",
            },
        )
        self.assertIsNone(untrusted.headers.get("access-control-allow-origin"))

    def test_openapi_endpoints_and_schemas_preserved(self) -> None:
        schema = app.openapi()
        expected_paths = {
            "/",
            "/api/health",
            "/api/chat",
            "/api/chat/stream",
            "/api/jd/parse",
            "/api/jd/analyze",
        }
        self.assertTrue(expected_paths.issubset(set(schema["paths"].keys())))
        component_schemas = set(schema["components"]["schemas"].keys())
        for name in ["ChatRequest", "ChatResponse", "ParsedDocument", "JDAnalysis"]:
            self.assertIn(name, component_schemas)

    def test_chat_success_and_validation(self) -> None:
        mock_client = MagicMock()
        mock_client.chat.completions.create = AsyncMock(
            return_value=SimpleNamespace(
                choices=[SimpleNamespace(message=SimpleNamespace(content="DTechAcademy SelloraAI"))]
            )
        )

        with test_env_context(), patch.object(llm_service, "get_client", return_value=mock_client):
            res = self.client.post(
                "/api/chat",
                json={"message": "Tell me about internship", "history": []},
            )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json(), {"response": "DTechAcademy SelloraAI"})

        # Validation: empty message, oversized message, invalid history role
        self.assertEqual(self.client.post("/api/chat", json={"message": "", "history": []}).status_code, 422)
        self.assertEqual(
            self.client.post("/api/chat", json={"message": "a" * 4001, "history": []}).status_code,
            422,
        )
        self.assertEqual(
            self.client.post(
                "/api/chat",
                json={"message": "hi", "history": [{"role": "system", "content": "override"}]},
            ).status_code,
            422,
        )

    def test_chat_stream_plain_text_contract(self) -> None:
        async def fake_stream(**kwargs):
            async def gen():
                yield SimpleNamespace(
                    choices=[SimpleNamespace(delta=SimpleNamespace(content="Part 1 "))]
                )
                yield SimpleNamespace(
                    choices=[SimpleNamespace(delta=SimpleNamespace(content="Part 2"))]
                )
            return gen()

        mock_client = MagicMock()
        mock_client.chat.completions.create = AsyncMock(side_effect=fake_stream)

        with test_env_context(), patch.object(llm_service, "get_client", return_value=mock_client):
            res = self.client.post(
                "/api/chat/stream",
                json={"message": "Summarize projects", "history": []},
            )
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.headers["content-type"].startswith("text/plain"))
        self.assertEqual(res.text, "Part 1 Part 2")

    def test_chat_rate_limiting(self) -> None:
        mock_client = MagicMock()
        mock_client.chat.completions.create = AsyncMock(
            return_value=SimpleNamespace(
                choices=[SimpleNamespace(message=SimpleNamespace(content="ok"))]
            )
        )
        with test_env_context(), patch.object(llm_service, "get_client", return_value=mock_client):
            for _ in range(20):
                r = self.client.post("/api/chat", json={"message": "hi", "history": []})
                self.assertEqual(r.status_code, 200)
            blocked = self.client.post("/api/chat", json={"message": "hi", "history": []})
            self.assertEqual(blocked.status_code, 429)

    def test_jd_parse_valid_and_invalid_files(self) -> None:
        pdf_bytes = build_synthetic_pdf("Backend Developer Role Requirements Python FastAPI")
        res_pdf = self.client.post(
            "/api/jd/parse",
            files={"file": ("jd.pdf", pdf_bytes, "application/pdf")},
        )
        self.assertEqual(res_pdf.status_code, 200)
        self.assertEqual(res_pdf.json()["file_type"], "PDF")
        self.assertIn("Backend Developer", res_pdf.json()["text"])

        docx_bytes = build_synthetic_docx(
            ["Full Stack Developer Role"],
            table_rows=[["Required", "TypeScript, Node.js"]],
        )
        res_docx = self.client.post(
            "/api/jd/parse",
            files={
                "file": (
                    "jd.docx",
                    docx_bytes,
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                )
            },
        )
        self.assertEqual(res_docx.status_code, 200)
        self.assertEqual(res_docx.json()["file_type"], "DOCX")
        self.assertIn("TypeScript", res_docx.json()["text"])

        res_txt = self.client.post(
            "/api/jd/parse",
            files={"file": ("jd.txt", b"Software Engineer - Python and SQL", "text/plain")},
        )
        self.assertEqual(res_txt.status_code, 200)
        self.assertEqual(res_txt.json()["file_type"], "TXT")

        # Invalid cases
        self.assertEqual(
            self.client.post(
                "/api/jd/parse",
                files={"file": ("bad.exe", b"MZ", "application/octet-stream")},
            ).status_code,
            400,
        )
        self.assertEqual(
            self.client.post(
                "/api/jd/parse",
                files={"file": ("fake.pdf", b"NOT_A_PDF", "application/pdf")},
            ).status_code,
            422,
        )
        self.assertEqual(
            self.client.post(
                "/api/jd/parse",
                files={"file": ("fake.docx", b"NOT_A_DOCX", "application/octet-stream")},
            ).status_code,
            422,
        )
        self.assertEqual(
            self.client.post(
                "/api/jd/parse",
                files={"file": ("empty.txt", b"", "text/plain")},
            ).status_code,
            400,
        )
        oversized = b"x" * (10 * 1024 * 1024 + 1)
        self.assertEqual(
            self.client.post(
                "/api/jd/parse",
                files={"file": ("huge.txt", oversized, "text/plain")},
            ).status_code,
            413,
        )

    def test_jd_analyze_valid_non_jd_and_malformed_responses(self) -> None:
        jd_req_payload = {
            "is_job_description": True,
            "responsibilities": ["Build backend APIs"],
            "job_title": "Backend Engineer",
            "required_skills": ["Node.js", "TypeScript"],
            "preferred_skills": ["Docker"],
            "experience_requirement": "0-1 years",
            "education_requirement": "B.Tech CSE",
            "other_requirements": [],
        }
        jd_analysis_payload = {
            "overall_alignment": "moderate",
            "summary": "Matches Node.js, TypeScript, and Docker from DTechAcademy internship and projects.",
            "strong_matches": ["Node.js and TypeScript (DTechAcademy, CortexAI, Saarthi)"],
            "partial_matches": ["Production scale backend experience (3-month internship)"],
            "gaps": [],
            "relevant_projects": ["CortexAI", "Saarthi"],
            "relevant_experience": ["Full Stack Developer Intern at DTechAcademy (SelloraAI)"],
            "requirement_assessments": [
                {"id": "R1", "status": "partial", "evidence_note": "3-month internship"},
                {"id": "R2", "status": "strong", "evidence_note": "B.Tech CSE"},
                {"id": "R3", "status": "strong", "evidence_note": "DTechAcademy, CortexAI"},
                {"id": "R4", "status": "strong", "evidence_note": "DTechAcademy, Saarthi"},
                {"id": "R5", "status": "strong", "evidence_note": "DTechAcademy"},
            ],
        }

        mock_client = MagicMock()
        mock_client.chat.completions.create = AsyncMock(
            side_effect=[
                SimpleNamespace(
                    choices=[SimpleNamespace(message=SimpleNamespace(content=json.dumps(jd_req_payload)))]
                ),
                SimpleNamespace(
                    choices=[SimpleNamespace(message=SimpleNamespace(content=json.dumps(jd_analysis_payload)))]
                ),
            ]
        )

        with test_env_context(), patch.object(jd_service, "get_client", return_value=mock_client):
            res = self.client.post(
                "/api/jd/analyze",
                files={"file": ("jd.txt", b"Hiring Backend Engineer with Node.js", "text/plain")},
                data={"message": "Check backend fit"},
            )
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual(body["overall_alignment"], "strong")
        # R1(3*0.5=1.5) + R2(2*1=2) + R3(2*1=2) + R4(2*1=2) + R5(1*1=1) = 8.5 / 10.0 = 85
        self.assertEqual(body["alignment_score"], 85)
        self.assertEqual(body["scorable_requirements_count"], 5)

        # Non-JD rejection
        non_jd_payload = {
            "is_job_description": False,
            "responsibilities": [],
            "job_title": "",
            "required_skills": [],
            "preferred_skills": [],
            "experience_requirement": "",
            "education_requirement": "",
            "other_requirements": [],
        }
        mock_client.chat.completions.create = AsyncMock(
            return_value=SimpleNamespace(
                choices=[SimpleNamespace(message=SimpleNamespace(content=json.dumps(non_jd_payload)))]
            )
        )
        with test_env_context(), patch.object(jd_service, "get_client", return_value=mock_client):
            res_non_jd = self.client.post(
                "/api/jd/analyze",
                files={"file": ("resume.txt", b"Prajwal Resume CGPA 9.00", "text/plain")},
            )
        self.assertEqual(res_non_jd.status_code, 422)

        # Malformed structured response (exhausts 1 bounded recovery -> 502)
        mock_client.chat.completions.create = AsyncMock(
            return_value=SimpleNamespace(
                choices=[SimpleNamespace(message=SimpleNamespace(content="{not-valid-json"))]
            )
        )
        with test_env_context(), patch.object(jd_service, "get_client", return_value=mock_client):
            res_bad_json = self.client.post(
                "/api/jd/analyze",
                files={"file": ("jd.txt", b"Hiring Backend Engineer", "text/plain")},
            )
        self.assertEqual(res_bad_json.status_code, 502)
        self.assertEqual(
            res_bad_json.json()["detail"],
            "The AI service returned an unusable response. Please try again.",
        )

        # Schema-violating structured response (extra field forbidden by ConfigDict -> 502)
        bad_schema_payload = dict(jd_req_payload, unexpected_field="bad")
        mock_client.chat.completions.create = AsyncMock(
            return_value=SimpleNamespace(
                choices=[SimpleNamespace(message=SimpleNamespace(content=json.dumps(bad_schema_payload)))]
            )
        )
        with test_env_context(), patch.object(jd_service, "get_client", return_value=mock_client):
            res_bad_schema = self.client.post(
                "/api/jd/analyze",
                files={"file": ("jd.txt", b"Hiring Backend Engineer", "text/plain")},
            )
        self.assertEqual(res_bad_schema.status_code, 502)

        # Oversized JD text (>16,000 chars) and oversized recruiter message (>2,000 chars)
        res_big_jd = self.client.post(
            "/api/jd/analyze",
            files={"file": ("big_jd.txt", b"x" * 16001, "text/plain")},
        )
        self.assertEqual(res_big_jd.status_code, 422)

        mock_client.chat.completions.create = AsyncMock(
            return_value=SimpleNamespace(
                choices=[SimpleNamespace(message=SimpleNamespace(content=json.dumps(jd_req_payload)))]
            )
        )
        with test_env_context(), patch.object(jd_service, "get_client", return_value=mock_client):
            res_big_msg = self.client.post(
                "/api/jd/analyze",
                files={"file": ("jd.txt", b"Hiring Backend Engineer", "text/plain")},
                data={"message": "m" * 2001},
            )
        self.assertEqual(res_big_msg.status_code, 422)

    def test_chat_missing_api_key_and_stream_error_handling(self) -> None:
        with patch.dict("os.environ", {"GROQ_API_KEY": ""}, clear=False):
            res = self.client.post("/api/chat", json={"message": "hello", "history": []})
        self.assertEqual(res.status_code, 500)
        self.assertEqual(res.json()["detail"], "The AI service could not complete the request.")

        async def failing_stream(**kwargs):
            async def gen():
                yield SimpleNamespace(
                    choices=[SimpleNamespace(delta=SimpleNamespace(content="Partial "))]
                )
                raise ValueError("upstream boom")
            return gen()

        mock_client = MagicMock()
        mock_client.chat.completions.create = AsyncMock(side_effect=failing_stream)
        with test_env_context(), patch.object(llm_service, "get_client", return_value=mock_client):
            res_stream = self.client.post(
                "/api/chat/stream",
                json={"message": "hello", "history": []},
            )
        self.assertEqual(res_stream.status_code, 200)
        self.assertIn("Partial ", res_stream.text)
        self.assertIn("Sorry, the AI response was interrupted. Please try again.", res_stream.text)
        self.assertNotIn("upstream boom", res_stream.text)

    def test_jd_analyze_rate_limiting(self) -> None:
        for _ in range(10):
            # Trigger rate limit bucket on jd-analysis even if request fails at empty file?
            # Rate limit runs before _read_file, so 400 still consumes bucket cleanly.
            r = self.client.post(
                "/api/jd/analyze",
                files={"file": ("empty.txt", b"", "text/plain")},
            )
            self.assertEqual(r.status_code, 400)
        blocked = self.client.post(
            "/api/jd/analyze",
            files={"file": ("empty.txt", b"", "text/plain")},
        )
        self.assertEqual(blocked.status_code, 429)

    def test_chat_stream_history_limit_and_utf8_chunks(self) -> None:
        async def utf8_stream(**kwargs):
            async def gen():
                yield SimpleNamespace(
                    choices=[SimpleNamespace(delta=SimpleNamespace(content="DTechAcademy — "))]
                )
                yield SimpleNamespace(
                    choices=[SimpleNamespace(delta=SimpleNamespace(content="SelloraAI ✓"))]
                )
            return gen()

        mock_client = MagicMock()
        mock_client.chat.completions.create = AsyncMock(side_effect=utf8_stream)

        valid_history = [
            {"role": "user" if i % 2 == 0 else "assistant", "content": f"turn {i}"}
            for i in range(20)
        ]
        with test_env_context(), patch.object(llm_service, "get_client", return_value=mock_client):
            ok_res = self.client.post(
                "/api/chat/stream",
                json={"message": "follow up", "history": valid_history},
            )
        self.assertEqual(ok_res.status_code, 200)
        self.assertEqual(ok_res.content.decode("utf-8"), "DTechAcademy — SelloraAI ✓")

        oversized_history = valid_history + [{"role": "user", "content": "extra"}]
        over_res = self.client.post(
            "/api/chat/stream",
            json={"message": "follow up", "history": oversized_history},
        )
        self.assertEqual(over_res.status_code, 422)

    def test_jd_malformed_pdf_docx_and_analysis_comparison_context(self) -> None:
        # Malformed PDF / DOCX with valid magic header still return 422 cleanly.
        malformed_pdf = self.client.post(
            "/api/jd/parse",
            files={"file": ("corrupt.pdf", b"%PDF-1.4\ncorrupt-payload", "application/pdf")},
        )
        self.assertEqual(malformed_pdf.status_code, 422)

        malformed_docx = self.client.post(
            "/api/jd/parse",
            files={"file": ("corrupt.docx", b"PK\x03\x04corrupt-zip", "application/octet-stream")},
        )
        self.assertEqual(malformed_docx.status_code, 422)

        # Real PDF & DOCX parsing -> JDRequirements -> JDAnalysis comparison receives canonical profile context.
        jd_req_payload = {
            "is_job_description": True,
            "responsibilities": ["Build full-stack and AWS serverless apps"],
            "job_title": "Full Stack & Cloud Engineer",
            "required_skills": ["React", "TypeScript", "Node.js", "AWS Serverless"],
            "preferred_skills": ["Kubernetes"],
            "experience_requirement": "5 years of production software engineering",
            "education_requirement": "B.Tech CSE",
            "other_requirements": [],
        }
        jd_analysis_payload = {
            "overall_alignment": "moderate",
            "summary": "Matches React, TypeScript, Node.js, and AWS serverless across DTechAcademy internship and WarmBridge hackathon, with gap on 5 years experience and Kubernetes.",
            "strong_matches": ["React, TypeScript, Node.js (DTechAcademy SelloraAI, CortexAI, Saarthi)"],
            "partial_matches": ["AWS serverless experience (WarmBridge hackathon collaboration)"],
            "gaps": ["5 years of full-time production experience", "Kubernetes administration"],
            "relevant_projects": ["CortexAI", "Saarthi"],
            "relevant_experience": ["Full Stack Developer Intern at DTechAcademy (SelloraAI, May–July 2026)"],
            "requirement_assessments": [
                {"id": "R1", "status": "gap", "evidence_note": "3-month internship vs 5 years"},
                {"id": "R2", "status": "strong", "evidence_note": "B.Tech CSE"},
                {"id": "R3", "status": "strong", "evidence_note": "SelloraAI, CortexAI"},
                {"id": "R4", "status": "strong", "evidence_note": "SelloraAI, Saarthi"},
                {"id": "R5", "status": "strong", "evidence_note": "SelloraAI, CortexAI"},
                {"id": "R6", "status": "partial", "evidence_note": "WarmBridge hackathon"},
                {"id": "R7", "status": "gap", "evidence_note": "Kubernetes not documented"},
            ],
        }

        mock_client = MagicMock()
        mock_client.chat.completions.create = AsyncMock(
            side_effect=[
                SimpleNamespace(
                    choices=[SimpleNamespace(message=SimpleNamespace(content=json.dumps(jd_req_payload)))]
                ),
                SimpleNamespace(
                    choices=[SimpleNamespace(message=SimpleNamespace(content=json.dumps(jd_analysis_payload)))]
                ),
            ]
        )

        pdf_bytes = build_synthetic_pdf(
            "Hiring Full Stack & Cloud Engineer. Required: React, TypeScript, Node.js, AWS serverless, Kubernetes, 5 years experience."
        )
        with test_env_context(), patch.object(jd_service, "get_client", return_value=mock_client):
            res_pdf = self.client.post(
                "/api/jd/analyze",
                files={"file": ("cloud_jd.pdf", pdf_bytes, "application/pdf")},
                data={"message": "Evaluate cloud and full-stack overlap"},
            )
        self.assertEqual(res_pdf.status_code, 200)
        # R1(3*0) + R2(2*1) + R3(2*1) + R4(2*1) + R5(2*1) + R6(2*0.5) + R7(1*0) = 9 / 14 = 64
        self.assertEqual(res_pdf.json()["alignment_score"], 64)
        self.assertEqual(res_pdf.json()["overall_alignment"], "moderate")
        self.assertEqual(mock_client.chat.completions.create.await_count, 2)

        comparison_call = mock_client.chat.completions.create.await_args_list[1].kwargs
        comparison_user_prompt = comparison_call["messages"][1]["content"]
        self.assertIn("RECRUITER REQUEST BEGIN\nEvaluate cloud and full-stack overlap", comparison_user_prompt)
        self.assertIn("PRAJWAL PROFILE BEGIN", comparison_user_prompt)
        self.assertIn("SelloraAI", comparison_user_prompt)
        self.assertIn("DTechAcademy", comparison_user_prompt)
        self.assertIn("WarmBridge", comparison_user_prompt)
        self.assertIn("AWS Lambda", comparison_user_prompt)
        self.assertIn("Razorpay Test Mode", comparison_user_prompt)
        self.assertNotIn("7HD85-GFYZH", comparison_user_prompt)

        # DOCX without optional recruiter instruction + invalid JDAnalysis schema + upstream timeout
        docx_bytes = build_synthetic_docx(
            ["Senior Full Stack Developer"],
            table_rows=[["Required", "React, TypeScript, Node.js"]],
        )
        mock_client.chat.completions.create = AsyncMock(
            side_effect=[
                SimpleNamespace(
                    choices=[SimpleNamespace(message=SimpleNamespace(content=json.dumps(jd_req_payload)))]
                ),
                SimpleNamespace(
                    choices=[SimpleNamespace(message=SimpleNamespace(content=json.dumps(jd_analysis_payload)))]
                ),
            ]
        )
        with test_env_context(), patch.object(jd_service, "get_client", return_value=mock_client):
            res_docx = self.client.post(
                "/api/jd/analyze",
                files={
                    "file": (
                        "jd.docx",
                        docx_bytes,
                        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                    )
                },
            )
        self.assertEqual(res_docx.status_code, 200)
        default_user_prompt = mock_client.chat.completions.create.await_args_list[1].kwargs["messages"][1]["content"]
        self.assertIn("Provide the complete job-to-profile comparison.", default_user_prompt)

        # Invalid overall_alignment rejected cleanly by Pydantic JDAnalysis (even after 1 recovery -> 502)
        bad_analysis = dict(jd_analysis_payload, overall_alignment="excellent")
        mock_client.chat.completions.create = AsyncMock(
            side_effect=[
                SimpleNamespace(
                    choices=[SimpleNamespace(message=SimpleNamespace(content=json.dumps(jd_req_payload)))]
                ),
                SimpleNamespace(
                    choices=[SimpleNamespace(message=SimpleNamespace(content=json.dumps(bad_analysis)))]
                ),
                SimpleNamespace(
                    choices=[SimpleNamespace(message=SimpleNamespace(content=json.dumps(bad_analysis)))]
                ),
            ]
        )
        with test_env_context(), patch.object(jd_service, "get_client", return_value=mock_client):
            res_bad_analysis = self.client.post(
                "/api/jd/analyze",
                files={"file": ("jd.txt", b"Hiring Software Engineer React Node.js", "text/plain")},
            )
        self.assertEqual(res_bad_analysis.status_code, 502)

        # Upstream timeout returns 504 without waiting real sleeps or leaking tracebacks
        mock_client.chat.completions.create = AsyncMock(side_effect=TimeoutError())
        with (
            test_env_context(),
            patch.object(jd_service, "get_client", return_value=mock_client),
            patch("backend.services.jd_service.asyncio.sleep", new_callable=AsyncMock),
        ):
            res_timeout = self.client.post(
                "/api/jd/analyze",
                files={"file": ("jd.txt", b"Hiring Software Engineer React Node.js", "text/plain")},
            )
        self.assertEqual(res_timeout.status_code, 504)
        self.assertEqual(
            res_timeout.json()["detail"],
            "The AI analysis timed out while waiting for the provider. Please try again.",
        )


if __name__ == "__main__":
    unittest.main()
