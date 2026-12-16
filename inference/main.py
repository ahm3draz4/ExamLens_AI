"""Private, stateless API. The public web app calls this service server-to-server."""
from contextlib import asynccontextmanager
import hmac
import os
from threading import BoundedSemaphore

from fastapi import FastAPI, HTTPException, Request, UploadFile
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from . import classifier, documents, grader, schemas, similarity, speech
from .models import TASKS, get_model

MAX_FILE_BYTES = 4 * 1024**2
_capacity = BoundedSemaphore(3)


@asynccontextmanager
async def lifespan(app):
    if len(os.getenv("INFERENCE_TOKEN", "")) < 32:
        raise RuntimeError("Set a private random INFERENCE_TOKEN of at least 32 characters")
    yield


app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)


def error(status, message):
    return JSONResponse({"detail": message}, status_code=status, headers={"Cache-Control": "no-store"})


@app.middleware("http")
async def private_requests(request: Request, call_next):
    if request.url.path == "/health" and request.method == "GET":
        return await call_next(request)
    key = os.getenv("INFERENCE_TOKEN", "")
    auth = request.headers.get("authorization", "")
    if len(key) < 32 or not hmac.compare_digest(auth.encode(), f"Bearer {key}".encode()):
        return error(401, "Authorization required")
    if request.method == "POST":
        # Node sends fixed-length JSON and multipart requests. Reject streaming bodies.
        length = request.headers.get("content-length", "")
        if "transfer-encoding" in request.headers or not length.isascii() or not length.isdigit():
            return error(411, "Content length required")
        if len(length) > 8 or int(length) > MAX_FILE_BYTES + 16_384:
            return error(413, "Request too large")
    if not _capacity.acquire(blocking=False):
        return error(429, "Busy. Please retry later.")
    try:
        response = await call_next(request)
        response.headers["Cache-Control"] = "no-store"
        return response
    except Exception:
        # Provider responses, uploads and rejected input must never enter logs or responses.
        return error(503, "Inference temporarily unavailable")
    finally:
        _capacity.release()


@app.exception_handler(RequestValidationError)
async def invalid_input(request, exc):
    return error(422, "Invalid input. Check required fields, types and lengths.")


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
        "speech": speech.VOICE if speech.recognizer() else None,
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


def read_bytes(file: UploadFile):
    raw = file.file.read(MAX_FILE_BYTES + 1)
    if len(raw) > MAX_FILE_BYTES:
        raise HTTPException(413, "File must not exceed 4 MiB")
    return raw


@app.post("/transcribe")
def transcribe(file: UploadFile) -> schemas.Transcript:
    return speech.transcribe(read_bytes(file))


@app.post("/extract")
def extract(file: UploadFile) -> schemas.Document:
    return documents.extract(read_bytes(file))
