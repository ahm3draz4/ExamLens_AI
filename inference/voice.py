"""Standalone speech deployment with the same private transport controls."""
from fastapi import UploadFile
from .transport import app, read_bytes
from . import speech, schemas


@app.get("/health")
def health():
    return {"status":"ok"}


@app.get("/models")
def versions():
    return {"speech":speech.VOICE if speech.recognizer() else None}


@app.post("/transcribe")
def transcribe(file: UploadFile) -> schemas.Transcript:
    return speech.transcribe(read_bytes(file))
