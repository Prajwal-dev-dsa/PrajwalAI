import json
import unittest

from tests.test_helpers import reset_runtime_state
from backend.services import jd_service


class TestJDCandidateContext(unittest.TestCase):
    def setUp(self) -> None:
        reset_runtime_state()

    def tearDown(self) -> None:
        reset_runtime_state()

    def test_candidate_context_schema_and_omissions(self) -> None:
        raw_context = jd_service.load_candidate_context()
        ctx = json.loads(raw_context)

        self.assertNotIn("professional_experience", ctx)
        self.assertEqual(len(ctx["internship_experience"]), 1)
        exp = ctx["internship_experience"][0]
        self.assertEqual(exp["company"], "DTechAcademy")
        self.assertEqual(exp["project"], "SelloraAI")
        self.assertNotIn("internship_project", exp)

        self.assertEqual(len(ctx["projects"]), 7)
        by_name = {p["name"]: p for p in ctx["projects"]}
        self.assertEqual(by_name["CortexAI"]["period"], "August 2026 – September 2026")
        self.assertEqual(by_name["Saarthi"]["period"], "May 2026 – June 2026")
        for project in ctx["projects"]:
            self.assertNotIn("internship_context", project)
            self.assertNotIn("github", project)
            self.assertNotIn("live", project)

        self.assertEqual(len(ctx["hackathon_experience"]), 1)
        hack = ctx["hackathon_experience"][0]
        self.assertEqual(hack["project"]["name"], "WarmBridge")
        self.assertEqual(hack["team"], ["Prajwal", "Avinash Kumar Sharma"])
        self.assertEqual(hack["recognition"], "Certificate of Participation")
        self.assertIn("Razorpay operates in Test Mode", hack["project"]["important_scope_note"])
        self.assertIn("Razorpay Test Mode", hack["project"]["technologies"])
        self.assertNotIn("github", hack["project"])

        self.assertIn("programming_languages", ctx["technical_skills"])
        self.assertEqual(len(ctx["certifications"]), 4)
        self.assertEqual(len(ctx["achievements"]), 3)
        self.assertIn("target_roles", ctx["professional_preferences"])

        # Legacy removed keys must be absent.
        self.assertNotIn("current_focus", ctx)
        self.assertNotIn("future_learning", ctx)

        # Private contact details, credential IDs, and internal metadata must be omitted.
        self.assertNotIn("contact", ctx)
        self.assertNotIn("knowledge_policy", ctx)
        self.assertNotIn("last_updated", ctx)
        for cert in ctx["certifications"]:
            self.assertNotIn("credential_id", cert)

        self.assertNotIn("prajwal77dwivedi@gmail.com", raw_context)
        self.assertNotIn("8002974625", raw_context)
        self.assertNotIn("7HD85-GFYZH", raw_context)

    def test_jd_system_prompt_evidence_classification_rules(self) -> None:
        prompt = jd_service.build_jd_system_prompt()
        lowered = prompt.lower()
        self.assertIn('"strong"', lowered)
        self.assertIn('"partial"', lowered)
        self.assertIn('"gap"', lowered)
        self.assertIn("do not invent a numeric match percentage", lowered)
        self.assertIn("internship_experience", prompt)
        self.assertIn("professional_preferences", prompt)
        self.assertIn("hackathon_experience", prompt)
        self.assertNotIn("current focus", lowered)
        self.assertNotIn("future learning", lowered)


if __name__ == "__main__":
    unittest.main()
