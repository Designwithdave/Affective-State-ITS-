# AS-ITS Backend

Minimal FastAPI service for the AS-ITS prototype.

## Run

```bash
cd backend
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

## Model Artifact

Place the trained thesis model at `backend/models/affective_model`, or set:

```bash
set MODEL_PATH=C:\path\to\saved_model
set MODEL_SEQUENCE_LENGTH=30
```

The API loads TensorFlow/Keras models when TensorFlow and the artifact are available. If not, it uses a deterministic fallback classifier so the frontend and data pipeline remain testable.

The legacy heuristic predictor is still available at `POST /predict/legacy`.
`POST /predict` will use TensorFlow when `MODEL_MODE=auto` or `MODEL_MODE=trained`
and a model artifact is present; otherwise it falls back to the heuristic.

Set `MODEL_MODE=legacy` to force the old predictor even if TensorFlow is installed.
Prediction responses include both the requested `model_mode` and the actual
`served_mode` so the client can tell when a trained request fell back.

TensorFlow is only installed automatically on Python versions that still have official wheels. This workspace is running Python 3.14, so the live API here will stay on the fallback unless you run it in a TensorFlow-supported Python environment such as 3.12 or 3.13.

Dummy auth is available for multi-user simulation:

- `POST /auth/login` with any `student_id` and password `demo`
- subsequent `sessions`, `predict`, and `log` requests can send the returned bearer token in the `Authorization` header

To export a trained Keras model into the serving artifact:

```bash
cd backend
python scripts/export_model.py --source C:\path\to\trained_model --target backend\models\affective_model
```

## Endpoints

- `GET /health`
- `POST /sessions/start`
- `POST /predict`
- `POST /log`

`/predict` requires exactly 48 numeric features.
