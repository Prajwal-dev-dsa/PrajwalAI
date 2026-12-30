from typing import Literal
from pydantic import BaseModel, ConfigDict, Field


class ParsedDocument(BaseModel):
    filename: str
    file_type: str
    character_count: int
    text: str


class JDRequirements(BaseModel):
    model_config = ConfigDict(extra="forbid")
    is_job_description: bool
    responsibilities: list[str]
    job_title: str
    required_skills: list[str]
    preferred_skills: list[str]
    experience_requirement: str
    education_requirement: str
    other_requirements: list[str]


class RequirementAssessment(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id: str
    status: Literal["strong", "partial", "gap"]
    evidence_note: str


class JDComparisonOutput(BaseModel):
    """Internal Stage-2 LLM structured output; alignment_score is computed deterministically server-side."""

    model_config = ConfigDict(extra="forbid")
    overall_alignment: Literal["strong", "moderate", "limited"]
    summary: str
    strong_matches: list[str]
    partial_matches: list[str]
    gaps: list[str]
    relevant_projects: list[str]
    relevant_experience: list[str]
    requirement_assessments: list[RequirementAssessment]


class JDAnalysis(BaseModel):
    model_config = ConfigDict(extra="forbid")
    overall_alignment: Literal["strong", "moderate", "limited"]
    alignment_score: int | None = Field(default=None, ge=0, le=100)
    scorable_requirements_count: int = Field(default=0, ge=0)
    summary: str
    strong_matches: list[str]
    partial_matches: list[str]
    gaps: list[str]
    relevant_projects: list[str]
    relevant_experience: list[str]
    filename: str | None = Field(default=None, max_length=260)
    extracted_text: str | None = Field(default=None, max_length=4000)
    requirements: JDRequirements | None = None