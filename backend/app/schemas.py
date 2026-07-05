from datetime import datetime, timezone
from typing import Any, Literal
from uuid import UUID, uuid4

from pydantic import BaseModel, Field, field_validator


EngagementState = Literal["flow", "moderate", "bored", "confused", "frustrated"]
PredictionMode = Literal["auto", "trained", "legacy"]


class AuthLoginRequest(BaseModel):
    student_id: str = Field(default="demo-student")
    password: str = Field(default="demo")


class AuthLoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    student_id: str


class SessionStartRequest(BaseModel):
    student_id: str = Field(default="demo-student")


class SessionStartResponse(BaseModel):
    session_id: UUID
    student_id: str
    started_at: datetime


class InteractionEvent(BaseModel):
    session_id: UUID | None = None
    student_id: str = Field(default="demo-student")
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    action_type: str
    element_id: str | None = None
    value: Any = None
    duration_ms: float | None = None
    position_x: float | None = None
    position_y: float | None = None
    metadata: dict[str, Any] = Field(default_factory=dict)


class LogResponse(BaseModel):
    event_id: UUID
    stored: bool
    session_id: UUID | None = None


class PredictRequest(BaseModel):
    features: list[float]
    session_id: UUID | None = None
    student_id: str = Field(default="demo-student")
    model_mode: PredictionMode = "auto"

    @field_validator("features")
    @classmethod
    def validate_feature_length(cls, features: list[float]) -> list[float]:
        if len(features) != 48:
            raise ValueError("features must contain exactly 48 numeric values")
        return features


class PredictResponse(BaseModel):
    state: EngagementState
    confidence: float
    probabilities: dict[EngagementState, float]
    indicators: list[str]
    model_source: str
    model_mode: PredictionMode = "auto"
    served_mode: PredictionMode = "auto"
    prediction_id: UUID = Field(default_factory=uuid4)
    session_id: UUID | None = None
    student_id: str | None = None
    sequence_length: int = 0
