"""Private inference service with optional dedicated Whisper worker."""
import os
import httpx
from fastapi import UploadFile, HTTPException
from .transport import app, read_bytes
from . import classifier, documents, grader, schemas, similarity, speech
from .models import TASKS, get_model


def voice(path, audio=None):
    url = os.environ["VOICE_URL"]
    if not url.startswith("https://") or not url.endswith(".vercel.app"):
        raise ValueError("Trusted service URL required")
    headers = {"Authorization":"Bearer " + os.environ["VOICE_TOKEN"]}
    response = httpx.request("GET" if audio is None else "POST", url + path,
                             files={"file": ("answer", audio)} if audio is not None else None,
                             timeout=48, headers=headers, follow_redirects=False)
    if response.status_code in (413,422):
        raise HTTPException(response.status_code,"Try a shorter, clearer recording.")
    response.raise_for_status()
    return response.json()


def voice_version():
    if not os.getenv("VOICE_URL"):
        return speech.VOICE if speech.recognizer() else None
    try:
        return speech.VOICE if voice("/models").get("speech")==speech.VOICE else None
    except (httpx.HTTPError, ValueError, KeyError):
        return None


@app.get("/health")
def health():
    for task in TASKS:
        get_model(task)
    return {"status": "ok"}


@app.get("/models")
def versions():
    return {
        **{task: get_model(task).version for task in TASKS},
        "similarity": similarity.SEMANTIC if similarity.encoder() else similarity.LEXICAL,
        "speech": voice_version(),
    }


@app.post("/classify")
def classify(request: schemas.Questions) -> schemas.Topics:
    return classifier.classify(request.questions)


@app.post("/grade")
def grade(request: schemas.Attempt) -> schemas.Grade:
    return grader.grade(request)


@app.post("/similarity")
def similar(request: schemas.Similarity) -> schemas.Matches:
    return similarity.compare(request.texts)


@app.post("/transcribe")
def transcribe(file: UploadFile) -> schemas.Transcript:
    raw = read_bytes(file)
    if os.getenv("VOICE_URL"):
        return schemas.Transcript.model_validate(voice("/transcribe",raw))
    return speech.transcribe(raw)


@app.post("/extract")
def extract(file: UploadFile) -> schemas.Document:
    return documents.extract(read_bytes(file))
