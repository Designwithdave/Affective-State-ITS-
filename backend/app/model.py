from __future__ import annotations

import os
from pathlib import Path
from typing import Any, Literal

import numpy as np


STATES = ["flow", "moderate", "bored", "confused", "frustrated"]
FEATURE_COUNT = 48
PredictionMode = Literal["auto", "trained", "legacy"]


class EngagementModel:
    def __init__(self) -> None:
        self.model: Any | None = None
        self.serving_signature: Any | None = None
        self.model_mode = os.getenv("MODEL_MODE", "auto").strip().lower()
        self.model_source = "legacy-heuristic"
        self._load_model()

    def _load_model(self) -> None:
        if self.model_mode == "legacy":
            self.model = None
            self.serving_signature = None
            self.model_source = "legacy-heuristic"
            return

        model_path = os.getenv("MODEL_PATH", "backend/models/affective_model")
        path = Path(model_path)
        if not path.exists():
            self.model_source = "legacy-heuristic"
            return

        try:
            # TensorFlow is intentionally optional so the API remains runnable on
            # machines without the trained thesis artifact or GPU stack.
            import tensorflow as tf  # type: ignore

            if path.is_dir() and (path / "saved_model.pb").exists():
                self.model = tf.saved_model.load(path)
                self.serving_signature = self.model.signatures.get("serving_default")
                self.model_source = f"tensorflow-savedmodel:{path}"
                return

            self.model = tf.keras.models.load_model(path, compile=False)
            self.model_source = f"tensorflow-keras:{path}"
        except Exception as exc:  # pragma: no cover - environment dependent
            self.model = None
            self.serving_signature = None
            self.model_source = f"legacy-heuristic:model-load-failed:{exc.__class__.__name__}"

    def predict(
        self,
        features: list[float],
        sequence: list[list[float]] | None = None,
        mode: PredictionMode = "auto",
    ) -> dict[str, Any]:
        vector = np.asarray(features, dtype=np.float32)
        resolved_mode = self._resolve_mode(mode)
        if resolved_mode == "trained" and self.model is not None:
            probabilities = self._predict_with_tensorflow(vector, sequence)
        else:
            probabilities = self._predict_with_fallback(vector)

        state_index = int(np.argmax(probabilities))
        confidence = float(probabilities[state_index])
        return {
            "state": STATES[state_index],
            "confidence": round(confidence, 4),
            "probabilities": {
                state: round(float(probabilities[index]), 4)
                for index, state in enumerate(STATES)
            },
            "indicators": self._indicators(vector, STATES[state_index]),
            "model_source": self.model_source,
            "model_mode": mode,
            "served_mode": resolved_mode,
        }

    def predict_legacy(self, features: list[float]) -> dict[str, Any]:
        vector = np.asarray(features, dtype=np.float32)
        probabilities = self._predict_with_fallback(vector)
        state_index = int(np.argmax(probabilities))
        confidence = float(probabilities[state_index])
        return {
            "state": STATES[state_index],
            "confidence": round(confidence, 4),
            "probabilities": {
                state: round(float(probabilities[index]), 4)
                for index, state in enumerate(STATES)
            },
            "indicators": self._indicators(vector, STATES[state_index]),
            "model_source": "legacy-heuristic",
            "model_mode": "legacy",
            "served_mode": "legacy",
        }

    def _resolve_mode(self, mode: PredictionMode) -> PredictionMode:
        if mode == "legacy":
            self.model_source = "legacy-heuristic"
            return "legacy"
        if mode == "trained":
            if self.model is not None:
                return "trained"
            self.model_source = f"trained-unavailable:{self.model_source}"
            return "legacy"
        if self.model is not None and self.model_source.startswith("tensorflow"):
            return "trained"
        return "legacy"

    def _predict_with_tensorflow(
        self,
        vector: np.ndarray,
        sequence: list[list[float]] | None,
    ) -> np.ndarray:
        if self.serving_signature is not None:
            for candidate in self._tensor_candidates(vector, sequence):
                try:
                    outputs = self.serving_signature(candidate)
                    if isinstance(outputs, dict):
                        raw = next(iter(outputs.values()))
                    else:
                        raw = outputs
                    return self._softmax_if_needed(np.asarray(raw, dtype=np.float32))
                except Exception:
                    continue
            raise RuntimeError("TensorFlow SavedModel could not score the provided features")

        input_shape = self.model.input_shape
        if isinstance(input_shape, list):
            input_shape = input_shape[0]
        input_rank = len(input_shape) if isinstance(input_shape, tuple) else 3

        if input_rank <= 2:
            raw = self.model.predict(vector.reshape(1, FEATURE_COUNT), verbose=0)[0]
            return self._softmax_if_needed(np.asarray(raw, dtype=np.float32))

        sequence_length = int(os.getenv("MODEL_SEQUENCE_LENGTH", "30"))
        if sequence:
            sequence_array = np.asarray(sequence, dtype=np.float32)
            if sequence_array.ndim == 2 and sequence_array.shape[1] == FEATURE_COUNT:
                sequence_array = sequence_array[-sequence_length:]
                if sequence_array.shape[0] < sequence_length:
                    pad_count = sequence_length - sequence_array.shape[0]
                    pad_row = sequence_array[:1]
                    sequence_array = np.vstack([np.repeat(pad_row, pad_count, axis=0), sequence_array])
            else:
                sequence_array = np.tile(vector.reshape(1, FEATURE_COUNT), (sequence_length, 1))
        else:
            sequence_array = np.tile(vector.reshape(1, FEATURE_COUNT), (sequence_length, 1))

        raw = self.model.predict(sequence_array.reshape(1, sequence_length, FEATURE_COUNT), verbose=0)[0]
        return self._softmax_if_needed(np.asarray(raw, dtype=np.float32))

    def _tensor_candidates(
        self,
        vector: np.ndarray,
        sequence: list[list[float]] | None,
    ) -> list[Any]:
        candidates: list[Any] = []
        if sequence:
            sequence_array = np.asarray(sequence, dtype=np.float32)
            if sequence_array.ndim == 2 and sequence_array.shape[1] == FEATURE_COUNT:
                candidates.append(sequence_array[np.newaxis, ...])
        candidates.append(vector.reshape(1, FEATURE_COUNT))
        return [candidate.astype(np.float32) for candidate in candidates]

    def _predict_with_fallback(self, vector: np.ndarray) -> np.ndarray:
        if vector.shape[0] < FEATURE_COUNT:
            vector = np.pad(vector, (0, FEATURE_COUNT - vector.shape[0]))

        response_latency = vector[0]
        error_rate = vector[1]
        hint_frequency = vector[2]
        click_rate = vector[3]
        navigation_frequency = vector[4]
        attempts = vector[5]
        time_on_task = vector[6]
        accuracy = vector[7]
        inactivity = vector[8]
        attention = vector[9]
        motion = vector[10]

        scores = np.asarray(
            [
                accuracy * 1.3 + attention * 0.7 - error_rate * 0.6,
                0.72 - abs(accuracy - 0.68) * 0.45 + attention * 0.15,
                inactivity / 90 + navigation_frequency * 0.14 + max(0, click_rate - 8) * 0.05 + (1 - attention) * 0.45,
                response_latency / 18000 + hint_frequency * 0.24 + error_rate * 0.8,
                attempts * 0.15 + error_rate * 0.9 + hint_frequency * 0.12 + max(0, time_on_task - 480) / 900 + motion * 0.2,
            ],
            dtype=np.float32,
        )
        return self._softmax_if_needed(scores)

    def _softmax_if_needed(self, values: np.ndarray) -> np.ndarray:
        if np.all(values >= 0) and np.isclose(float(values.sum()), 1.0, atol=0.03):
            total = float(values.sum())
            return values / total
        shifted = values - np.max(values)
        exp = np.exp(shifted)
        return exp / exp.sum()

    def _indicators(self, vector: np.ndarray, state: str) -> list[str]:
        indicators: list[str] = []
        if vector[0] > 14000:
            indicators.append("Long response latency")
        if vector[1] > 0.3:
            indicators.append("Elevated error frequency")
        if vector[2] > 0.8:
            indicators.append("High hint usage")
        if vector[4] > 1.2:
            indicators.append("Frequent task switching")
        if vector[9] < 0.35:
            indicators.append("Low visual attention signal")
        if state == "flow" and vector[7] > 0.8:
            indicators.append("Consistent accuracy")
        return indicators or ["Stable response rhythm", "No major risk indicator"]
