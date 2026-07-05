from __future__ import annotations

import json
import secrets
from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from uuid import UUID, uuid4


DATA_DIR = Path(__file__).resolve().parents[1] / "data"
EVENT_LOG_PATH = DATA_DIR / "interactions.jsonl"
PREDICTION_LOG_PATH = DATA_DIR / "predictions.jsonl"


@dataclass
class StudentSession:
    session_id: UUID
    student_id: str
    started_at: datetime
    last_prediction: dict[str, Any] | None = None
    event_count: int = 0
    feature_buffer: list[list[float]] = field(default_factory=list)


@dataclass
class AuthRecord:
    token: str
    student_id: str
    created_at: datetime


class InMemorySessionStore:
    def __init__(self) -> None:
        self._sessions: dict[UUID, StudentSession] = {}

    def active_session_count(self) -> int:
        return len(self._sessions)

    def start_session(self, student_id: str) -> StudentSession:
        session = StudentSession(
            session_id=uuid4(),
            student_id=student_id,
            started_at=datetime.now(timezone.utc),
        )
        self._sessions[session.session_id] = session
        return session

    def get_or_create(self, session_id: UUID | None, student_id: str) -> StudentSession:
        if session_id and session_id in self._sessions:
            return self._sessions[session_id]
        return self.start_session(student_id)

    def record_features(self, session_id: UUID | None, student_id: str, features: list[float]) -> StudentSession:
        session = self.get_or_create(session_id, student_id)
        session.feature_buffer.append(features)
        session.feature_buffer = session.feature_buffer[-30:]
        return session

    def build_sequence(self, session: StudentSession, sequence_length: int = 30) -> list[list[float]]:
        sequence = [*session.feature_buffer]
        sequence = sequence[-sequence_length:]
        if not sequence:
            raise ValueError("feature_buffer is empty; record features before building a sequence")

        while len(sequence) < sequence_length:
            sequence.insert(0, sequence[0])
        return sequence

    def record_prediction(self, session: StudentSession, prediction: dict[str, Any]) -> None:
        session.last_prediction = prediction

    def increment_event_count(self, session_id: UUID | None, student_id: str) -> StudentSession:
        session = self.get_or_create(session_id, student_id)
        session.event_count += 1
        return session


class InMemoryAuthStore:
    def __init__(self) -> None:
        self._tokens: dict[str, AuthRecord] = {}

    def login(self, student_id: str, password: str) -> AuthRecord:
        expected_password = "demo"
        if password != expected_password:
            raise ValueError("invalid credentials")

        token = secrets.token_urlsafe(24)
        record = AuthRecord(token=token, student_id=student_id, created_at=datetime.now(timezone.utc))
        self._tokens[token] = record
        return record

    def resolve(self, token: str | None) -> AuthRecord | None:
        if not token:
            return None
        return self._tokens.get(token)


def append_jsonl(path: Path, payload: dict[str, Any]) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    with path.open("a", encoding="utf-8") as file:
        file.write(json.dumps(payload, default=str) + "\n")


def session_to_dict(session: StudentSession) -> dict[str, Any]:
    return asdict(session)
