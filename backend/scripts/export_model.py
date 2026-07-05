from __future__ import annotations

import argparse
import shutil
import sys
from pathlib import Path


def export_saved_model(source: Path, target: Path) -> None:
    try:
        import tensorflow as tf  # type: ignore
    except Exception as exc:  # pragma: no cover - environment dependent
        raise RuntimeError("TensorFlow is required to export the trained model.") from exc

    model = tf.keras.models.load_model(source, compile=False)
    if target.exists():
        shutil.rmtree(target)
    if hasattr(model, "export"):
        model.export(target)
    else:  # pragma: no cover - legacy TensorFlow fallback
        tf.saved_model.save(model, target)


def main() -> int:
    parser = argparse.ArgumentParser(description="Export the thesis model for serving.")
    parser.add_argument("--source", type=Path, required=True, help="Path to the trained Keras model or SavedModel source.")
    parser.add_argument(
        "--target",
        type=Path,
        default=Path("backend/models/affective_model"),
        help="Output directory for the SavedModel artifact.",
    )
    args = parser.parse_args()

    export_saved_model(args.source, args.target)
    print(f"Exported model to {args.target}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
