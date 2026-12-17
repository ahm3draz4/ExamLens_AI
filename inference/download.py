"""Fetch pinned public inference weights, without credentials or remote code."""
import hashlib
import os
from pathlib import Path
import sys
import tempfile

import httpx

# LFS files use SHA-256. Small files use Git's blob object ID at the pinned revision.
MODELS = {
    "minilm": (
        "sentence-transformers/all-MiniLM-L6-v2",
        "1110a243fdf4706b3f48f1d95db1a4f5529b4d41",
        {
            "onnx/model_quint8_avx2.onnx": "b941bf19f1f1283680f449fa6a7336bb5600bdcd5f84d10ddc5cd72218a0fd21",
            "tokenizer.json": "cb202bfe2e3c98645018a6d12f182a434c9d3e02",
        },
    ),
    "whisper": (
        "Systran/faster-whisper-base.en",
        "3d3d5dee26484f91867d81cb899cfcf72b96be6c",
        {
            "model.bin": "2a166925539a16005f14ff328359f9b9adb9dc4fb631bb3b227526862e93e2ef",
            "config.json": "594369787efe617005d199b03739ee0ead7e3ab7",
            "tokenizer.json": "15d7bdf9ba25718ca2504eec6a8f02bc55af0a6a",
            "vocabulary.txt": "ee695b8d3e3c10d488304e04468efec4ca27554a",
        },
    ),
}
CACHE = Path(os.getenv("PRETRAINED_DIR", "/workspace/.infer/weights"))


def valid(path, expected):
    if not path.is_file():
        return False
    if len(expected) == 40:
        digest = hashlib.sha1(f"blob {path.stat().st_size}\0".encode())
    else:
        digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1 << 20), b""):
            digest.update(chunk)
    return digest.hexdigest() == expected


def verify(name):
    return all(valid(CACHE / name / file, sha) for file, sha in MODELS[name][2].items())


def fetch(url, destination, digest):
    if valid(destination, digest):
        return
    destination.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=destination.parent, delete=False) as temp:
        try:
            with httpx.stream("GET", url, follow_redirects=True, timeout=90) as res:
                res.raise_for_status()
                for chunk in res.iter_bytes():
                    temp.write(chunk)
                    if temp.tell() > 160_000_000:
                        raise ValueError("Excessive download size")
            temp.close()
            if not valid(Path(temp.name), digest):
                raise ValueError("Model digest mismatch")
            os.replace(temp.name, destination)
        finally:
            Path(temp.name).unlink(missing_ok=True)


def available(name):
    if verify(name):
        return True
    if name not in os.environ.get("FETCH_MODELS", "").split(","):
        return False
    repo, rev, files = MODELS[name]
    try:
        for f, sha in files.items():
            fetch(f"https://huggingface.co/{repo}/resolve/{rev}/{f}", CACHE / name / f, sha)
        return verify(name)
    except (httpx.HTTPError, OSError, ValueError):
        return False


if __name__ == "__main__":
    failed = False
    for name in sys.argv[1:] or MODELS:
        repo, rev, files = MODELS[name]
        try:
            for f, sha in files.items():
                fetch(f"https://huggingface.co/{repo}/resolve/{rev}/{f}", CACHE / name / f, sha)
            print(name, "verified")
        except Exception as exc:
            # Suppress signed URLs from exception strings.
            print(name, type(exc).__name__, getattr(getattr(exc, "response", None), "status_code", ""))
            failed = True
    sys.exit(int(failed))
