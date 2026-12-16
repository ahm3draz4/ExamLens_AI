"""Load only operator-built artifacts from a trusted local directory."""
import hashlib
import os
from pathlib import Path
import sys
import threading

import joblib
import numpy as np
from fastapi import HTTPException

ROOT = Path(__file__).resolve().parents[1]
MODEL_DIR = Path(os.environ.get("MODEL_DIR", ROOT / "ml/models"))
# joblib resolves custom classes by training-time module name.
sys.path.insert(0, str(ROOT / "ml/scripts"))
TASKS = ("topic_classifier", "answer_grader")
_loaded = {}
_lock = threading.Lock()


def verify_and_load(path: Path, task: str):
    """Digest checks detect damaged transfers. Never use joblib on untrusted input."""
    expected = (path / "model.sha256").read_text().strip()
    with (path / "model.joblib").open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != expected:
            raise ValueError("Model digest mismatch")
        stream.seek(0)
        model = joblib.load(stream)
    if model.task != task or not model.version or not 0 <= model.threshold <= 1:
        raise ValueError("Incompatible model")
    if task == "answer_grader" and set(model.classes_) != {0, 1, 2}:
        raise ValueError("Unexpected grading labels")
    return model


def get_model(task):
    with _lock:
        if task not in _loaded:
            try:
                _loaded[task] = verify_and_load(MODEL_DIR / task, task)
            except Exception:
                raise HTTPException(503, f"{task} artifact is unavailable or invalid") from None
        return _loaded[task]


def predict(model, inputs):
    with _lock:  # the exported estimator temporarily sets native thread limits
        proba = np.asarray(model.predict_proba(inputs))
    if (
        proba.shape != (len(inputs), len(model.classes_))
        or not np.isfinite(proba).all()
        or np.any((proba < 0) | (proba > 1))
        or not np.allclose(proba.sum(axis=1), 1)
    ):
        raise HTTPException(503, "Model produced an invalid prediction")
    return proba
