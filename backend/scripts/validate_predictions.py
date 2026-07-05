from __future__ import annotations

import argparse
import csv
import sys
from pathlib import Path

import httpx


EXPECTED_STATES = {"flow", "moderate", "bored", "confused", "frustrated"}


def default_vectors() -> list[tuple[list[float], str | None, float | None]]:
    return [
        ([8200, 0.08, 0.05, 4, 0.3, 1, 260, 0.91, 2, 0.82, 0.1] + [0] * 37, "flow", None),
        ([16500, 0.36, 1.2, 3, 0.6, 2, 420, 0.58, 12, 0.46, 0.2] + [0] * 37, "confused", None),
        ([18800, 0.55, 1.4, 5, 0.8, 4, 620, 0.42, 18, 0.38, 0.7] + [0] * 37, "frustrated", None),
    ]


def load_csv(path: Path) -> list[tuple[list[float], str | None, float | None]]:
    rows: list[tuple[list[float], str | None, float | None]] = []
    with path.open(newline="", encoding="utf-8") as file:
        reader = csv.DictReader(file)
        feature_names = [f"f{i}" for i in range(48)]
        for row in reader:
            features = [float(row[name]) for name in feature_names]
            expected_state = row.get("expected_state") or None
            expected_confidence = row.get("expected_confidence")
            rows.append((features, expected_state, float(expected_confidence) if expected_confidence else None))
    return rows


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="http://localhost:8000/predict")
    parser.add_argument("--session-url", default="http://localhost:8000/sessions/start")
    parser.add_argument("--student-id", default="validator")
    parser.add_argument("--csv", type=Path)
    parser.add_argument("--tolerance", type=float, default=0.05)
    args = parser.parse_args()

    vectors = load_csv(args.csv) if args.csv else default_vectors()
    failures = 0
    with httpx.Client(timeout=10) as client:
        session_id = None
        try:
            session_response = client.post(args.session_url, json={"student_id": args.student_id})
            session_response.raise_for_status()
            session_id = session_response.json()["session_id"]
        except httpx.HTTPError:
            session_id = None

        for index, (features, expected_state, expected_confidence) in enumerate(vectors, start=1):
            response = client.post(
                args.url,
                json={
                    "features": features,
                    "student_id": args.student_id,
                    "session_id": session_id,
                },
            )
            response.raise_for_status()
            prediction = response.json()
            state = prediction["state"]
            confidence = float(prediction["confidence"])
            valid = state in EXPECTED_STATES and 0 <= confidence <= 1
            matches_state = expected_state is None or state == expected_state
            matches_confidence = (
                expected_confidence is None or abs(confidence - expected_confidence) <= args.tolerance
            )
            if not valid or not matches_state or not matches_confidence:
                failures += 1
            print(
                f"{index}: state={state} confidence={confidence:.3f} "
                f"expected_state={expected_state or 'n/a'} "
                f"expected_confidence={expected_confidence if expected_confidence is not None else 'n/a'}"
            )

    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
