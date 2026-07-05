from __future__ import annotations

import os
from datetime import datetime, timezone
from uuid import uuid4

from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .model import EngagementModel
from .schemas import (
    AuthLoginRequest,
    AuthLoginResponse,
    InteractionEvent,
    LogResponse,
    PredictRequest,
    PredictResponse,
    SessionStartRequest,
    SessionStartResponse,
)
from .store import (
    EVENT_LOG_PATH,
    PREDICTION_LOG_PATH,
    InMemoryAuthStore,
    InMemorySessionStore,
    append_jsonl,
)


app = FastAPI(title="AS-ITS Model API", version="0.2.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

store = InMemorySessionStore()
auth_store = InMemoryAuthStore()
model = EngagementModel()


@app.get("/health")
def health() -> dict[str, object]:
    return {
        "status": "ok",
        "model_source": model.model_source,
        "model_mode": model.model_mode,
        "active_sessions": store.active_session_count(),
    }


@app.post("/auth/login", response_model=AuthLoginResponse)
def login(payload: AuthLoginRequest) -> AuthLoginResponse:
    try:
        record = auth_store.login(payload.student_id, payload.password)
    except ValueError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc

    return AuthLoginResponse(access_token=record.token, student_id=record.student_id)


@app.post("/sessions/start", response_model=SessionStartResponse)
def start_session(
    payload: SessionStartRequest,
    authorization: str | None = Header(default=None),
) -> SessionStartResponse:
    student_id = resolve_student_id(payload.student_id, authorization)
    session = store.start_session(student_id)
    return SessionStartResponse(
        session_id=session.session_id,
        student_id=session.student_id,
        started_at=session.started_at,
    )


@app.post("/predict", response_model=PredictResponse)
def predict(
    payload: PredictRequest,
    authorization: str | None = Header(default=None),
) -> PredictResponse:
    student_id = resolve_student_id(payload.student_id, authorization)
    session = store.record_features(payload.session_id, student_id, payload.features)
    sequence_length = int(os.getenv("MODEL_SEQUENCE_LENGTH", "30"))
    sequence = store.build_sequence(session, sequence_length)
    prediction = model.predict(payload.features, sequence=sequence, mode=payload.model_mode)
    prediction["prediction_id"] = uuid4()
    prediction["session_id"] = session.session_id
    prediction["student_id"] = session.student_id
    prediction["sequence_length"] = len(sequence)
    prediction["created_at"] = datetime.now(timezone.utc)
    store.record_prediction(session, prediction)
    append_jsonl(PREDICTION_LOG_PATH, prediction)
    return PredictResponse(**prediction)


@app.post("/predict/legacy", response_model=PredictResponse)
def predict_legacy(
    payload: PredictRequest,
    authorization: str | None = Header(default=None),
) -> PredictResponse:
    student_id = resolve_student_id(payload.student_id, authorization)
    session = store.record_features(payload.session_id, student_id, payload.features)
    prediction = model.predict_legacy(payload.features)
    prediction["prediction_id"] = uuid4()
    prediction["session_id"] = session.session_id
    prediction["student_id"] = session.student_id
    prediction["sequence_length"] = 1
    prediction["created_at"] = datetime.now(timezone.utc)
    store.record_prediction(session, prediction)
    append_jsonl(PREDICTION_LOG_PATH, prediction)
    return PredictResponse(**prediction)


@app.post("/log", response_model=LogResponse)
def log_event(
    payload: InteractionEvent,
    authorization: str | None = Header(default=None),
) -> LogResponse:
    student_id = resolve_student_id(payload.student_id, authorization)
    session = store.increment_event_count(payload.session_id, student_id)
    event_id = uuid4()
    record = {
        **payload.model_dump(),
        "event_id": event_id,
        "session_id": session.session_id,
        "student_id": session.student_id,
        "created_at": datetime.now(timezone.utc),
    }
    append_jsonl(EVENT_LOG_PATH, record)
    return LogResponse(event_id=event_id, stored=True, session_id=session.session_id)


def resolve_student_id(student_id: str, authorization: str | None) -> str:
    if authorization:
        token = authorization.removeprefix("Bearer ").strip()
        record = auth_store.resolve(token)
        if record is None:
            raise HTTPException(status_code=401, detail="invalid or expired token")
        return record.student_id
    return student_id
