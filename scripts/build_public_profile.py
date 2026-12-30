"""Generate frontend/data/public-profile.json from backend/data/profile.json.

Excludes internal metadata, knowledge_policy, and certification credential IDs.
"""

from __future__ import annotations

import json
import re
from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parents[1]
SOURCE_PATH = REPO_ROOT / "backend" / "data" / "profile.json"
OUTPUT_PATH = REPO_ROOT / "frontend" / "data" / "public-profile.json"


def slugify(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def build_public_profile(profile: dict) -> dict:
    projects = []
    for item in profile.get("projects", []):
        slug = slugify(item["name"])
        projected = {
            "slug": slug,
            "route": f"/projects/{slug}/",
            "name": item["name"],
            "category": item.get("category"),
            "status": item.get("status"),
            **({"start_date": item["start_date"]} if item.get("start_date") else {}),
            **({"end_date": item["end_date"]} if item.get("end_date") else {}),
            **({"period": item["period"]} if item.get("period") else {}),
            "description": item.get("description"),
            **({"platform_structure": item["platform_structure"]} if item.get("platform_structure") else {}),
            **({"agent_count": item["agent_count"]} if item.get("agent_count") is not None else {}),
            **({"agents": item["agents"]} if item.get("agents") else {}),
            **({"agent_details": item["agent_details"]} if item.get("agent_details") else {}),
            **({"roles": item["roles"]} if item.get("roles") else {}),
            "core_features": item.get("core_features", []),
            "technologies": item.get("technologies", []),
            "github": item.get("github"),
            "live": item.get("live"),
        }
        projects.append(projected)

    hackathons = []
    for item in profile.get("hackathons", []):
        proj = item.get("project", {})
        slug = slugify(proj.get("name", item["name"]))
        hackathons.append(
            {
                "slug": slug,
                "route": f"/hackathons/{slug}/",
                "name": item["name"],
                "event_series": item.get("event_series"),
                "organizer": item.get("organizer"),
                "start_date": item.get("start_date"),
                "end_date": item.get("end_date"),
                "participation_status": item.get("participation_status"),
                "recognition": item.get("recognition"),
                "team": item.get("team", []),
                "team_size": item.get("team_size"),
                "project": {
                    "name": proj.get("name"),
                    "category": proj.get("category"),
                    "description": proj.get("description"),
                    "team_contribution": proj.get("team_contribution", []),
                    "roles": proj.get("roles", []),
                    "core_features": proj.get("core_features", []),
                    "architecture": proj.get("architecture"),
                    "technologies": proj.get("technologies", []),
                    "implementation_status": proj.get("implementation_status"),
                    "important_scope_note": proj.get("important_scope_note"),
                    "github": proj.get("github"),
                    "live": proj.get("live"),
                    "demo_video": proj.get("demo_video"),
                },
            }
        )

    certifications = [
        {
            "name": item["name"],
            "issuer": item.get("issuer"),
            "issued_date": item.get("issued_date"),
            **(
                {"related_hackathon": item["related_hackathon"]}
                if item.get("related_hackathon")
                else {}
            ),
            **(
                {"verification_url": item["verification_url"]}
                if item.get("verification_url")
                else {}
            ),
        }
        for item in profile.get("certifications", [])
    ]

    return {
        "identity": profile.get("identity", {}),
        "contact": profile.get("contact", {}),
        "education": profile.get("education", {}),
        "experience": profile.get("experience", []),
        "projects": projects,
        "hackathons": hackathons,
        "certifications": certifications,
        "technical_skills": profile.get("technical_skills", {}),
        "achievements": profile.get("achievements", []),
        "professional_preferences": profile.get("professional_preferences", {}),
    }


def main() -> None:
    profile = json.loads(SOURCE_PATH.read_text(encoding="utf-8"))
    public_profile = build_public_profile(profile)
    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_PATH.write_text(
        json.dumps(public_profile, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    print(f"Wrote {OUTPUT_PATH.relative_to(REPO_ROOT)} ({len(public_profile['projects'])} projects, {len(public_profile['hackathons'])} hackathons)")


if __name__ == "__main__":
    main()
