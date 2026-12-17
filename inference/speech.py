"""Decode bounded audio from stdin only, then transcribe locally."""
from functools import lru_cache
import subprocess
import io
import shutil
import threading

import numpy as np
from fastapi import HTTPException

from .download import CACHE, MODELS, available
from .schemas import Transcript

VOICE = "faster-whisper-base.en-int8-" + MODELS["whisper"][1][:10]
_lock = threading.Lock()


@lru_cache(maxsize=1)
def recognizer():
    if not available("whisper"):
        return None
    from faster_whisper import WhisperModel
    return WhisperModel(str(CACHE / "whisper"), device="cpu", compute_type="int8",
                        local_files_only=True, cpu_threads=2)


def decode_serverless(raw):
    """Bounded, in-memory decoder for known containers when FFmpeg CLI is absent."""
    import av
    fmt = ("wav" if raw.startswith(b"RIFF") else "ogg" if raw.startswith(b"OggS")
           else "webm" if raw.startswith(b"\x1a") else "mp4" if raw[4:8] == b"ftyp" else "mp3")
    chunks = []
    size = 0
    try:
        with av.open(io.BytesIO(raw), format=fmt, options={"protocol_whitelist": "pipe"}) as stream:
            convert = av.AudioResampler(format="flt", layout="mono", rate=16000)
            for frame in stream.decode(audio=0):
                for audio in convert.resample(frame):
                    size += audio.samples
                    if size > 120 * 16000:
                        raise HTTPException(413, "Please record at most 120 seconds")
                    chunks.append(audio.to_ndarray().reshape(-1))
            chunks.extend(a.to_ndarray().reshape(-1) for a in convert.resample(None))
        return np.concatenate(chunks)
    except (av.error.FFmpegError, IndexError, ValueError, OSError):
        raise HTTPException(422, "Could not decode the recording.") from None


def decode_audio(raw):
    if not (raw.startswith((b"RIFF", b"OggS", b"\x1a\x45\xdf\xa3", b"ID3", b"\xff"))
            or raw[4:8] == b"ftyp"):
        raise HTTPException(422, "Expected WAV, Ogg, WebM, MP3 or MP4 audio")
    if not shutil.which("ffmpeg", path="/usr/bin:/bin"):
        return check_audio(decode_serverless(raw))
    try:
        result = subprocess.run(
            ["ffmpeg", "-v", "error", "-nostdin", "-threads", "1", "-protocol_whitelist",
             "pipe", "-format_whitelist", "wav,ogg,matroska,webm,mp3,mov,mp4,m4a,3gp,3g2,mj2",
             "-i", "pipe:0", "-t", "121", "-vn", "-ac", "1", "-ar", "16000",
             "-f", "f32le", "pipe:1"],
            input=raw, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
            check=True, timeout=12, env={"PATH": "/usr/bin:/bin"},
        )
    except (subprocess.SubprocessError, ValueError):
        raise HTTPException(422, "Cannot decode this audio. Please try another recording.") from None
    samples = np.frombuffer(result.stdout, dtype="<f4")
    return check_audio(samples)


def check_audio(samples):
    if len(samples) > 120 * 16_000:
        raise HTTPException(413, "Please record at most 120 seconds")
    if len(samples) < 4000 or not np.isfinite(samples).all() or np.max(np.abs(samples)) < 0.001:
        raise HTTPException(422, "No usable audio. Please try again or type your answer.")
    return samples


def transcribe(raw: bytes) -> Transcript:
    samples = decode_audio(raw)
    with _lock:
        model = recognizer()
        if model is None:
            raise HTTPException(503, "Speech recognition unavailable. Please type your answer.")
        segments, _ = model.transcribe(samples, language="en", vad_filter=True,
                                       beam_size=2, condition_on_previous_text=False)
        text = " ".join(segment.text.strip() for segment in segments).strip()
    if not text or len(text) > 4_000:
        raise HTTPException(422, "Please try a shorter, clearer recording or type your answer.")
    return Transcript(text=text, model_version=VOICE)
