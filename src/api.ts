import { EngagementPrediction, EngagementState } from "./domain";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000";
const AUTH_TOKEN_PREFIX = "asits.authToken.";

export interface SessionResponse {
  session_id: string;
  student_id: string;
  started_at: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: "bearer";
  student_id: string;
}

export type PredictionMode = "auto" | "trained" | "legacy";

function authHeaders(studentId: string): Record<string, string> {
  const token = window.localStorage.getItem(`${AUTH_TOKEN_PREFIX}${studentId}`);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function login(studentId: string, password = "demo"): Promise<LoginResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ student_id: studentId, password })
  });

  if (!response.ok) {
    throw new Error(`Login failed: ${response.status}`);
  }

  const payload = (await response.json()) as LoginResponse;
  window.localStorage.setItem(`${AUTH_TOKEN_PREFIX}${studentId}`, payload.access_token);
  return payload;
}

export async function startSession(studentId: string): Promise<SessionResponse> {
  const response = await fetch(`${API_BASE_URL}/sessions/start`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders(studentId) },
    body: JSON.stringify({ student_id: studentId })
  });

  if (!response.ok) {
    throw new Error(`Session start failed: ${response.status}`);
  }

  return response.json();
}

export async function requestPrediction(
  features: number[],
  sessionId: string | null,
  studentId: string,
  modelMode: PredictionMode
): Promise<EngagementPrediction & { model_source?: string }> {
  const response = await fetch(`${API_BASE_URL}/predict`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders(studentId) },
    body: JSON.stringify({
      features,
      session_id: sessionId,
      student_id: studentId,
      model_mode: modelMode
    })
  });

  if (!response.ok) {
    throw new Error(`Prediction failed: ${response.status}`);
  }

  const payload = (await response.json()) as {
    state: EngagementState;
    confidence: number;
    probabilities: Record<EngagementState, number>;
    indicators: string[];
    model_source?: string;
    model_mode?: PredictionMode;
    served_mode?: PredictionMode;
    session_id?: string;
    student_id?: string;
    sequence_length?: number;
  };

  return payload;
}

export async function logInteraction(payload: {
  session_id: string | null;
  student_id: string;
  action_type: string;
  element_id?: string;
  value?: unknown;
  duration_ms?: number;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  await fetch(`${API_BASE_URL}/log`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders(payload.student_id) },
    body: JSON.stringify(payload)
  });
}
