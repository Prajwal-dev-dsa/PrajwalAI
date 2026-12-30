from typing import Annotated, Literal
from pydantic import BaseModel, ConfigDict, Field


BoundedShortStr = Annotated[str, Field(max_length=300)]
BoundedMedStr = Annotated[str, Field(max_length=500)]


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(
        min_length=1,
        max_length=4000
    )


class ChatJDRequirements(BaseModel):
    """Structured JD requirements retained in conversation state (untrusted client payload)."""

    model_config = ConfigDict(extra="forbid")
    is_job_description: bool = True
    job_title: str = Field(default="", max_length=200)
    responsibilities: list[BoundedMedStr] = Field(default_factory=list, max_length=25)
    required_skills: list[BoundedShortStr] = Field(default_factory=list, max_length=35)
    preferred_skills: list[BoundedShortStr] = Field(default_factory=list, max_length=35)
    experience_requirement: str = Field(default="", max_length=400)
    education_requirement: str = Field(default="", max_length=400)
    other_requirements: list[BoundedMedStr] = Field(default_factory=list, max_length=25)


class ActiveJDContext(BaseModel):
    """Active job description, requirements, text excerpt, and computed analysis in a session."""

    model_config = ConfigDict(extra="forbid")
    filename: str = Field(min_length=1, max_length=260)
    alignment_score: int | None = Field(default=None, ge=0, le=100)
    overall_alignment: Literal["strong", "moderate", "limited"]
    scorable_requirements_count: int = Field(default=0, ge=0)
    summary: str = Field(default="", max_length=1200)
    strong_matches: list[BoundedMedStr] = Field(default_factory=list, max_length=12)
    partial_matches: list[BoundedMedStr] = Field(default_factory=list, max_length=12)
    gaps: list[BoundedMedStr] = Field(default_factory=list, max_length=12)
    relevant_projects: list[BoundedShortStr] = Field(default_factory=list, max_length=10)
    relevant_experience: list[BoundedShortStr] = Field(default_factory=list, max_length=6)
    requirements: ChatJDRequirements | None = None
    extracted_text_excerpt: str | None = Field(default=None, max_length=4000)


class PreviousJDSummary(BaseModel):
    """Compact summary of an earlier JD analyzed in the same conversation."""

    model_config = ConfigDict(extra="forbid")
    filename: str = Field(min_length=1, max_length=260)
    job_title: str = Field(default="", max_length=200)
    alignment_score: int | None = Field(default=None, ge=0, le=100)
    overall_alignment: Literal["strong", "moderate", "limited"]
    summary: str = Field(default="", max_length=600)
    gaps: list[BoundedShortStr] = Field(default_factory=list, max_length=6)
    required_skills: list[BoundedShortStr] = Field(default_factory=list, max_length=15)


class JDConversationContext(BaseModel):
    """Unified JD memory passed by the client on follow-up chat turns."""

    model_config = ConfigDict(extra="forbid")
    active_jd: ActiveJDContext | None = None
    previous_jds: list[PreviousJDSummary] = Field(default_factory=list, max_length=3)


class ChatRequest(BaseModel):
    message: str = Field(
        min_length=1,
        max_length=4000
    )

    history: list[ChatMessage] = Field(
        default_factory=list,
        max_length=20
    )

    jd_context: JDConversationContext | None = None

    conversation_summary: str | None = Field(
        default=None,
        max_length=1600,
    )


class ChatResponse(BaseModel):
    response: str