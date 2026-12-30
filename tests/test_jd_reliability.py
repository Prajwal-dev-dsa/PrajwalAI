import asyncio
import json
import unittest
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch

import groq
import httpx
from fastapi.testclient import TestClient
from groq import AsyncGroq

from backend.main import app
from backend.models.jd import JDRequirements, RequirementAssessment
from backend.services import jd_service, llm_service
from tests.test_helpers import build_synthetic_pdf, reset_runtime_state, test_env_context


def _make_httpx_request(url: str = "https://api.groq.com/openai/v1/chat/completions") -> httpx.Request:
    return httpx.Request("POST", url)


def _make_httpx_response(status_code: int, body: dict | None = None, headers: dict | None = None) -> httpx.Response:
    req = _make_httpx_request()
    content = json.dumps(body or {}).encode("utf-8")
    return httpx.Response(status_code=status_code, content=content, headers=headers or {}, request=req)


def _valid_requirements_dict() -> dict:
    return {
        "is_job_description": True,
        "responsibilities": ["Build React & Node.js APIs"],
        "job_title": "Full Stack Engineer",
        "required_skills": ["React", "TypeScript", "Node.js"],
        "preferred_skills": ["AWS Lambda"],
        "experience_requirement": "2+ years",
        "education_requirement": "B.Tech CSE",
        "other_requirements": [],
    }


def _valid_analysis_dict() -> dict:
    return {
        "overall_alignment": "moderate",
        "summary": "Solid React, TypeScript, and Node.js overlap with gap on 2+ years full-time tenure.",
        "strong_matches": ["React, TypeScript, Node.js (DTechAcademy SelloraAI, CortexAI)"],
        "partial_matches": ["AWS Lambda collaborative hackathon (WarmBridge)"],
        "gaps": ["2+ years full-time experience"],
        "relevant_projects": ["CortexAI", "Saarthi"],
        "relevant_experience": ["Full Stack Developer Intern at DTechAcademy (SelloraAI)"],
        "requirement_assessments": [
            {"id": "R1", "status": "gap", "evidence_note": "3-month internship vs 2+ years"},
            {"id": "R2", "status": "strong", "evidence_note": "B.Tech CSE"},
            {"id": "R3", "status": "strong", "evidence_note": "SelloraAI, CortexAI"},
            {"id": "R4", "status": "strong", "evidence_note": "SelloraAI, Saarthi"},
            {"id": "R5", "status": "strong", "evidence_note": "SelloraAI, CortexAI"},
            {"id": "R6", "status": "partial", "evidence_note": "WarmBridge hackathon"},
        ],
    }


class TestJDReliability(unittest.TestCase):
    def setUp(self) -> None:
        reset_runtime_state()
        self.client = TestClient(app)

    def tearDown(self) -> None:
        reset_runtime_state()

    def test_sdk_timeout_and_retry_isolation_on_real_async_groq(self) -> None:
        with test_env_context():
            llm_service.get_client.cache_clear()
            chat_client = llm_service.get_client()
            self.assertIsInstance(chat_client, AsyncGroq)
            self.assertEqual(chat_client.max_retries, 1)
            self.assertEqual(chat_client.timeout.connect, 10.0)

            jd_client = jd_service._get_jd_client()
            self.assertIsInstance(jd_client, AsyncGroq)
            self.assertEqual(jd_client.max_retries, 0)

    def test_preprocess_jd_text_preserves_end_requirements_within_limit(self) -> None:
        noisy_jd = (
            "Senior Software Engineer\r\n"
            "====================================\r\n\r\n\r\n\r\n"
            "   Responsibilities:    Build   React   apps   \r\n"
            "------------------------------------\r\n"
            + ("   \n" * 50)
            + "Required at bottom: Production Kubernetes & 5 years experience."
        )
        cleaned = jd_service.preprocess_jd_text(noisy_jd)
        self.assertNotIn("====================================", cleaned)
        self.assertNotIn("\n\n\n", cleaned)
        self.assertIn("Responsibilities: Build React apps", cleaned)
        self.assertIn("Required at bottom: Production Kubernetes & 5 years experience.", cleaned)

    def test_bad_request_token_exhaustion_recovers_once_without_logging_failed_generation(self) -> None:
        bad_req_resp = _make_httpx_response(
            400,
            {
                "error": {
                    "message": "Failed to generate JSON. Please adjust your prompt.",
                    "type": "invalid_request_error",
                    "code": "json_validate_failed",
                    "failed_generation": "SECRET_RAW_FAILED_GENERATION_BLOB",
                }
            },
        )
        bad_req_err = groq.BadRequestError(
            message="Failed to generate JSON.",
            response=bad_req_resp,
            body=bad_req_resp.json(),
        )
        success_resp = SimpleNamespace(
            choices=[
                SimpleNamespace(
                    finish_reason="stop",
                    message=SimpleNamespace(content=json.dumps(_valid_requirements_dict())),
                )
            ]
        )

        mock_client = MagicMock()
        mock_client.chat.completions.create = AsyncMock(side_effect=[bad_req_err, success_resp])

        with (
            test_env_context(),
            patch.object(jd_service, "get_client", return_value=mock_client),
            self.assertLogs("backend.services.jd_service", level="WARNING") as captured_logs,
        ):
            req = asyncio.run(jd_service.extract_jd_requirements("Hiring Full Stack Engineer with React and Node.js"))

        self.assertTrue(req.is_job_description)
        self.assertEqual(mock_client.chat.completions.create.await_count, 2)
        first_kwargs = mock_client.chat.completions.create.await_args_list[0].kwargs
        second_kwargs = mock_client.chat.completions.create.await_args_list[1].kwargs
        self.assertEqual(first_kwargs["max_completion_tokens"], jd_service.JD_EXTRACTION_MAX_COMPLETION_TOKENS)
        self.assertEqual(second_kwargs["max_completion_tokens"], jd_service.JD_EXTRACTION_RECOVERY_MAX_COMPLETION_TOKENS)
        self.assertEqual(second_kwargs["reasoning_effort"], "low")
        self.assertFalse(second_kwargs["include_reasoning"])
        self.assertEqual(second_kwargs["response_format"]["type"], "json_schema")
        self.assertTrue(second_kwargs["response_format"]["json_schema"]["strict"])

        joined_logs = "\n".join(captured_logs.output)
        self.assertIn("json_validate_failed", joined_logs)
        self.assertNotIn("SECRET_RAW_FAILED_GENERATION_BLOB", joined_logs)

    def test_finish_reason_length_exhaustion_raises_upstream_502(self) -> None:
        truncated_choice = SimpleNamespace(
            choices=[
                SimpleNamespace(
                    finish_reason="length",
                    message=SimpleNamespace(content='{"is_job_description": true'),
                )
            ]
        )
        mock_client = MagicMock()
        mock_client.chat.completions.create = AsyncMock(side_effect=[truncated_choice, truncated_choice])

        with test_env_context(), patch.object(jd_service, "get_client", return_value=mock_client):
            res = self.client.post(
                "/api/jd/analyze",
                files={"file": ("jd.txt", b"Hiring Backend Engineer with Python", "text/plain")},
            )
        self.assertEqual(res.status_code, 502)
        self.assertEqual(mock_client.chat.completions.create.await_count, 2)
        first_tokens = mock_client.chat.completions.create.await_args_list[0].kwargs["max_completion_tokens"]
        second_tokens = mock_client.chat.completions.create.await_args_list[1].kwargs["max_completion_tokens"]
        self.assertGreater(second_tokens, first_tokens)

    def test_transient_connect_timeout_and_rate_limit_retries_and_exhaustion(self) -> None:
        timeout_err = groq.APITimeoutError(request=_make_httpx_request())
        rate_limit_resp = _make_httpx_response(429, {"error": {"message": "Rate limited"}}, {"retry-after": "0.2"})
        rate_limit_err = groq.RateLimitError(
            message="Rate limited",
            response=rate_limit_resp,
            body=rate_limit_resp.json(),
        )
        ok_req = SimpleNamespace(
            choices=[SimpleNamespace(finish_reason="stop", message=SimpleNamespace(content=json.dumps(_valid_requirements_dict())))]
        )
        ok_analysis = SimpleNamespace(
            choices=[SimpleNamespace(finish_reason="stop", message=SimpleNamespace(content=json.dumps(_valid_analysis_dict())))]
        )

        # Stage 1 recovers from APITimeoutError; Stage 2 recovers from RateLimitError with Retry-After
        mock_client = MagicMock()
        mock_client.chat.completions.create = AsyncMock(
            side_effect=[timeout_err, ok_req, rate_limit_err, ok_analysis]
        )
        sleep_mock = AsyncMock()
        with (
            test_env_context(),
            patch.object(jd_service, "get_client", return_value=mock_client),
            patch("backend.services.jd_service.asyncio.sleep", sleep_mock),
        ):
            res = self.client.post(
                "/api/jd/analyze",
                files={"file": ("jd.txt", b"Hiring Full Stack Engineer", "text/plain")},
            )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(mock_client.chat.completions.create.await_count, 4)
        self.assertEqual(sleep_mock.await_count, 2)
        self.assertAlmostEqual(sleep_mock.await_args_list[1].args[0], 0.2, places=2)

        # Exhausted APIConnectionError -> 503 after max 3 attempts per stage
        conn_err = groq.APIConnectionError(request=_make_httpx_request())
        mock_client.chat.completions.create = AsyncMock(side_effect=[conn_err, conn_err, conn_err])
        with (
            test_env_context(),
            patch.object(jd_service, "get_client", return_value=mock_client),
            patch("backend.services.jd_service.asyncio.sleep", AsyncMock()),
        ):
            res_conn = self.client.post(
                "/api/jd/analyze",
                files={"file": ("jd.txt", b"Hiring Full Stack Engineer", "text/plain")},
            )
        self.assertEqual(res_conn.status_code, 503)
        self.assertEqual(mock_client.chat.completions.create.await_count, 3)

    def test_permanent_auth_and_config_errors_do_not_retry(self) -> None:
        auth_resp = _make_httpx_response(401, {"error": {"message": "Invalid API key"}})
        auth_err = groq.AuthenticationError(message="Invalid API key", response=auth_resp, body=auth_resp.json())

        mock_client = MagicMock()
        mock_client.chat.completions.create = AsyncMock(side_effect=auth_err)

        with test_env_context(), patch.object(jd_service, "get_client", return_value=mock_client):
            res_auth = self.client.post(
                "/api/jd/analyze",
                files={"file": ("jd.txt", b"Hiring Full Stack Engineer", "text/plain")},
            )
        self.assertEqual(res_auth.status_code, 500)
        self.assertEqual(mock_client.chat.completions.create.await_count, 1)

        # Non-JSON 400 config error does not retry and returns 500 (not 422)
        bad_cfg_resp = _make_httpx_response(400, {"error": {"message": "Unsupported parameter", "code": "invalid_param"}})
        bad_cfg_err = groq.BadRequestError(message="Unsupported parameter", response=bad_cfg_resp, body=bad_cfg_resp.json())
        mock_client.chat.completions.create = AsyncMock(side_effect=bad_cfg_err)

        with test_env_context(), patch.object(jd_service, "get_client", return_value=mock_client):
            res_cfg = self.client.post(
                "/api/jd/analyze",
                files={"file": ("jd.txt", b"Hiring Full Stack Engineer", "text/plain")},
            )
        self.assertEqual(res_cfg.status_code, 500)
        self.assertEqual(mock_client.chat.completions.create.await_count, 1)

    def test_stage2_recovery_never_repeats_stage1_and_respects_deadline(self) -> None:
        ok_req = SimpleNamespace(
            choices=[SimpleNamespace(finish_reason="stop", message=SimpleNamespace(content=json.dumps(_valid_requirements_dict())))]
        )
        bad_comp_resp = _make_httpx_response(
            400,
            {"error": {"message": "max completion tokens reached", "code": "json_validate_failed", "failed_generation": "{"}},
        )
        bad_comp_err = groq.BadRequestError(message="Failed to generate JSON", response=bad_comp_resp, body=bad_comp_resp.json())
        ok_analysis = SimpleNamespace(
            choices=[SimpleNamespace(finish_reason="stop", message=SimpleNamespace(content=json.dumps(_valid_analysis_dict())))]
        )

        mock_client = MagicMock()
        mock_client.chat.completions.create = AsyncMock(side_effect=[ok_req, bad_comp_err, ok_analysis])

        pdf_bytes = build_synthetic_pdf("Full Stack Engineer JD React TypeScript Node.js")
        with test_env_context(), patch.object(jd_service, "get_client", return_value=mock_client):
            res = self.client.post(
                "/api/jd/analyze",
                files={"file": ("jd.pdf", pdf_bytes, "application/pdf")},
            )
        self.assertEqual(res.status_code, 200)
        # Exactly 3 calls: 1 Stage 1 + 1 failed Stage 2 + 1 recovered Stage 2
        self.assertEqual(mock_client.chat.completions.create.await_count, 3)
        stage2_initial = mock_client.chat.completions.create.await_args_list[1].kwargs
        stage2_recovered = mock_client.chat.completions.create.await_args_list[2].kwargs
        self.assertEqual(stage2_initial["max_completion_tokens"], jd_service.JD_COMPARISON_MAX_COMPLETION_TOKENS)
        self.assertEqual(stage2_recovered["max_completion_tokens"], jd_service.JD_COMPARISON_RECOVERY_MAX_COMPLETION_TOKENS)

        # CancelledError during retry sleep propagates cleanly without swallowing
        timeout_err = groq.APITimeoutError(request=_make_httpx_request())
        mock_client.chat.completions.create = AsyncMock(side_effect=timeout_err)
        with (
            test_env_context(),
            patch.object(jd_service, "get_client", return_value=mock_client),
            patch("backend.services.jd_service.asyncio.sleep", side_effect=asyncio.CancelledError()),
        ):
            with self.assertRaises(asyncio.CancelledError):
                asyncio.run(jd_service.compare_jd_with_profile(JDRequirements.model_validate(_valid_requirements_dict())))

    def test_get_jd_analyze_remains_405_and_empty_choices_is_502(self) -> None:
        get_res = self.client.get("/api/jd/analyze")
        self.assertEqual(get_res.status_code, 405)

        empty_choices = SimpleNamespace(choices=[])
        mock_client = MagicMock()
        mock_client.chat.completions.create = AsyncMock(return_value=empty_choices)
        with test_env_context(), patch.object(jd_service, "get_client", return_value=mock_client):
            res = self.client.post(
                "/api/jd/analyze",
                files={"file": ("jd.txt", b"Hiring Full Stack Engineer", "text/plain")},
            )
        self.assertEqual(res.status_code, 502)

    def test_deterministic_scoring_weights_dedup_and_boundaries(self) -> None:
        # Duplicate skills across required/preferred must be deduplicated cleanly
        req = JDRequirements(
            is_job_description=True,
            responsibilities=["Build APIs"],
            job_title="Backend Engineer",
            required_skills=["Node.js", "node.js", "TypeScript"],
            preferred_skills=["Node.js", "Docker"],
            experience_requirement="3+ years full-time backend engineering",
            education_requirement="B.Tech CS",
            other_requirements=["CI/CD familiarity"],
        )
        scorable = jd_service.build_scorable_requirements(req)
        # R1=exp(3.0), R2=edu(2.0), R3=Node.js(2.0), R4=TypeScript(2.0), R5=Docker(1.0), R6=CI/CD(1.0)
        self.assertEqual(len(scorable), 6)
        self.assertEqual([item["id"] for item in scorable], ["R1", "R2", "R3", "R4", "R5", "R6"])
        self.assertEqual(scorable[0]["weight"], 3.0)
        self.assertEqual(scorable[2]["weight"], 2.0)
        self.assertEqual(scorable[4]["weight"], 1.0)
        self.assertEqual(scorable[5]["priority"], "unspecified")
        self.assertEqual(scorable[5]["weight"], 1.0)

        # Duplicate and unknown assessment IDs must never inflate or double-count score
        assessments = [
            RequirementAssessment(id="R1", status="gap", evidence_note="3-month internship only"),
            RequirementAssessment(id="R2", status="strong", evidence_note="B.Tech CSE"),
            RequirementAssessment(id="R3", status="strong", evidence_note="DTechAcademy"),
            RequirementAssessment(id="R3", status="strong", evidence_note="duplicate ignored"),
            RequirementAssessment(id="R4", status="strong", evidence_note="DTechAcademy"),
            RequirementAssessment(id="R5", status="partial", evidence_note="Docker in internship"),
            RequirementAssessment(id="R6", status="gap", evidence_note="Not documented"),
            RequirementAssessment(id="R99", status="strong", evidence_note="Unknown ID ignored"),
        ]
        # Earned: 0 + 2 + 2 + 2 + 0.5 + 0 = 6.5; Total = 11.0 -> round(6.5/11*100) = 59
        score, label = jd_service.compute_alignment_score(scorable, assessments)
        self.assertEqual(score, 59)
        self.assertEqual(label, "moderate")

        # Mandatory experience gap caps qualitative alignment at "moderate" even if skill score >= 75
        high_skill_exp_gap = [
            RequirementAssessment(id="R1", status="gap", evidence_note="5 years missing"),
            RequirementAssessment(id="R2", status="strong", evidence_note="ok"),
            RequirementAssessment(id="R3", status="strong", evidence_note="ok"),
            RequirementAssessment(id="R4", status="strong", evidence_note="ok"),
            RequirementAssessment(id="R5", status="strong", evidence_note="ok"),
            RequirementAssessment(id="R6", status="strong", evidence_note="ok"),
        ]
        # Earned: 8 / 11 = 73 -> moderate; test with even more skills where score >= 75
        req_many = JDRequirements(
            is_job_description=True,
            responsibilities=["Build APIs"],
            job_title="Senior Engineer",
            required_skills=["Node.js", "TypeScript", "React", "PostgreSQL", "Docker", "Redis"],
            preferred_skills=[],
            experience_requirement="5+ years full-time engineering",
            education_requirement="",
            other_requirements=[],
        )
        scorable_many = jd_service.build_scorable_requirements(req_many)
        assessments_many = [
            RequirementAssessment(id="R1", status="gap", evidence_note="Missing 5+ yrs"),
            *[RequirementAssessment(id=f"R{i}", status="strong", evidence_note="ok") for i in range(2, 8)],
        ]
        score_many, label_many = jd_service.compute_alignment_score(scorable_many, assessments_many)
        # Earned: 12 / 15 = 80, but R1 experience gap keeps label at moderate
        self.assertEqual(score_many, 80)
        self.assertEqual(label_many, "moderate")

    def test_empty_or_unscorable_requirements_never_fabricate_score(self) -> None:
        empty_req = JDRequirements(
            is_job_description=True,
            responsibilities=["General engineering duties"],
            job_title="Software Engineer",
            required_skills=[],
            preferred_skills=[],
            experience_requirement="Not specified",
            education_requirement="None",
            other_requirements=["N/A"],
        )
        scorable = jd_service.build_scorable_requirements(empty_req)
        self.assertEqual(scorable, [])
        score, label = jd_service.compute_alignment_score(scorable, [])
        self.assertIsNone(score)
        self.assertEqual(label, "limited")

        # Missing assessment IDs are treated conservatively as gap (0.0); preferred exp has weight 1.0
        req_pref_exp = JDRequirements(
            is_job_description=True,
            responsibilities=["Build web apps"],
            job_title="Junior Full Stack Developer",
            required_skills=["React", "Node.js"],
            preferred_skills=[],
            experience_requirement="1 year experience preferred",
            education_requirement="",
            other_requirements=[],
        )
        scorable_pref = jd_service.build_scorable_requirements(req_pref_exp)
        self.assertEqual(scorable_pref[0]["priority"], "preferred")
        self.assertEqual(scorable_pref[0]["weight"], 1.0)
        # Only R2 assessed strong (2.0), R1 and R3 omitted -> earned 2.0 / 5.0 = 40 -> limited
        score_partial, label_partial = jd_service.compute_alignment_score(
            scorable_pref,
            [RequirementAssessment(id="R2", status="strong", evidence_note="React documented")],
        )
        self.assertEqual(score_partial, 40)
        self.assertEqual(label_partial, "limited")


if __name__ == "__main__":
    unittest.main()
