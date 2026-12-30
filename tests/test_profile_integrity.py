import json
import unittest
from pathlib import Path

from tests.test_helpers import reset_runtime_state  # noqa: F401 (ensures dotenv disabled)
from scripts.build_public_profile import build_public_profile


REPO_ROOT = Path(__file__).resolve().parents[1]
CANONICAL_PROFILE_PATH = REPO_ROOT / "backend" / "data" / "profile.json"
DESIGN_PROFILE_PATH = REPO_ROOT / "design" / "profile_72c18b.json"
PUBLIC_PROFILE_PATH = REPO_ROOT / "frontend" / "data" / "public-profile.json"


class TestProfileIntegrity(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.profile = json.loads(CANONICAL_PROFILE_PATH.read_text(encoding="utf-8"))
        cls.design_profile = json.loads(DESIGN_PROFILE_PATH.read_text(encoding="utf-8"))

    def test_required_top_level_fields_and_types(self) -> None:
        expected_types = {
            "last_updated": str,
            "identity": dict,
            "contact": dict,
            "education": dict,
            "experience": list,
            "projects": list,
            "hackathons": list,
            "certifications": list,
            "technical_skills": dict,
            "achievements": list,
            "professional_preferences": dict,
            "knowledge_policy": dict,
        }
        for key, expected_type in expected_types.items():
            self.assertIn(key, self.profile)
            self.assertIsInstance(self.profile[key], expected_type)

    def test_seven_main_projects_with_preserved_urls_and_dates(self) -> None:
        projects = self.profile["projects"]
        expected_names = [
            "CortexAI",
            "Saarthi",
            "Zestro",
            "AI Virtual Assistant",
            "YouTube Clone",
            "PixelShop",
            "QuickNotes",
        ]
        self.assertEqual([p["name"] for p in projects], expected_names)

        for project in projects:
            self.assertTrue(project["github"].startswith("https://github.com/"))
            self.assertTrue(project["live"].startswith("https://"))
            self.assertNotIn("internship_context", project)

        by_name = {p["name"]: p for p in projects}
        self.assertEqual(by_name["CortexAI"]["start_date"], "2026-08")
        self.assertEqual(by_name["CortexAI"]["end_date"], "2026-09")
        self.assertEqual(by_name["CortexAI"]["period"], "August 2026 – September 2026")

        self.assertEqual(by_name["Saarthi"]["start_date"], "2026-05")
        self.assertEqual(by_name["Saarthi"]["end_date"], "2026-06")
        self.assertEqual(by_name["Saarthi"]["period"], "May 2026 – June 2026")

        for undated_name in ["Zestro", "AI Virtual Assistant", "YouTube Clone", "PixelShop", "QuickNotes"]:
            self.assertNotIn("start_date", by_name[undated_name])
            self.assertNotIn("end_date", by_name[undated_name])
            self.assertNotIn("period", by_name[undated_name])

    def test_single_documented_internship(self) -> None:
        experience = self.profile["experience"]
        self.assertEqual(len(experience), 1)
        internship = experience[0]
        self.assertEqual(internship["company"], "DTechAcademy")
        self.assertEqual(internship["role"], "Full Stack Developer Intern")
        self.assertEqual(internship["project"], "SelloraAI")
        self.assertEqual(internship["start_date"], "2026-05-01")
        self.assertEqual(internship["end_date"], "2026-07-31")
        self.assertEqual(internship["duration"], "3 months")

        joined_resp = " ".join(internship["responsibilities"])
        self.assertIn("two-member", joined_resp)
        self.assertIn("five independent microservices", joined_resp)

    def test_warmbridge_separate_collaborative_hackathon(self) -> None:
        project_names = {p["name"] for p in self.profile["projects"]}
        self.assertNotIn("WarmBridge", project_names)

        hackathons = self.profile["hackathons"]
        self.assertEqual(len(hackathons), 1)
        hackathon = hackathons[0]
        self.assertEqual(hackathon["team"], ["Prajwal", "Avinash Kumar Sharma"])
        self.assertEqual(hackathon["participation_status"], "Participant")
        self.assertEqual(hackathon["recognition"], "Certificate of Participation")

        wb = hackathon["project"]
        self.assertEqual(wb["name"], "WarmBridge")
        self.assertIn("Razorpay operates in Test Mode", wb["important_scope_note"])
        self.assertIn("Razorpay Test Mode", wb["technologies"])
        self.assertIn("not live fundraising", wb["important_scope_note"])

    def test_certifications_and_achievements_counts(self) -> None:
        self.assertEqual(len(self.profile["certifications"]), 4)
        self.assertEqual(len(self.profile["achievements"]), 3)

        expected_urls = {
            "WeMakeDevs": "https://www.wemakedevs.org/certificates/7HD85GFYZH",
            "Simplilearn": "https://www.simplilearn.com/skillup-certificate-landing?",
            "Forage": "https://www.theforage.com/completion-certificates/ifobHAoMjQs9s6bKS/",
            "HP LIFE": "https://www.life-global.org/certificate/449528e7-1e6b-4641-b183-b19d58b666a7",
        }
        for cert in self.profile["certifications"]:
            issuer = cert["issuer"]
            self.assertIn("verification_url", cert)
            self.assertTrue(
                cert["verification_url"].startswith(expected_urls[issuer]),
                f"Unexpected verification_url for {issuer}",
            )

        debugging_ach = self.profile["achievements"][2]
        self.assertEqual(debugging_ach["title"], "1st Prize — College Debugging Competition")
        self.assertNotIn("internship", debugging_ach["title"].lower())

    def test_reconciled_skills_and_no_category_duplicates(self) -> None:
        skills = self.profile["technical_skills"]
        self.assertEqual(
            skills["programming_languages"],
            ["C", "C++", "JavaScript", "TypeScript", "SQL", "Python"],
        )
        self.assertIn("AWS Subnets", skills["cloud_and_deployment"])
        self.assertIn("AWS Security Groups", skills["cloud_and_deployment"])
        self.assertIn("Firebase Authentication", skills["tools_and_platforms"])
        self.assertIn("JWT", skills["tools_and_platforms"])
        self.assertIn("OAuth", skills["tools_and_platforms"])

        for category, items in skills.items():
            self.assertEqual(len(items), len(set(items)), f"Duplicate found in {category}")

    def test_leetcode_link_and_design_profile_preserved(self) -> None:
        self.assertEqual(
            self.profile["contact"]["leetcode"],
            "https://leetcode.com/Prajwald01",
        )
        # Design profile must remain untouched archival reference.
        self.assertEqual(
            self.design_profile["contact"]["leetcode"],
            "https://leetcode.com/Prajwald01",
        )
        self.assertNotIn("programming_languages", self.design_profile["technical_skills"])
        self.assertNotIn("start_date", self.design_profile["projects"][0])

    def test_public_profile_projection_matches_canonical_and_omits_private_fields(self) -> None:
        public_profile = json.loads(PUBLIC_PROFILE_PATH.read_text(encoding="utf-8"))
        self.assertEqual(public_profile, build_public_profile(self.profile))
        self.assertNotIn("knowledge_policy", public_profile)
        self.assertNotIn("last_updated", public_profile)
        for cert in public_profile["certifications"]:
            self.assertNotIn("credential_id", cert)
        self.assertEqual(public_profile["contact"]["leetcode"], "https://leetcode.com/Prajwald01")


if __name__ == "__main__":
    unittest.main()
