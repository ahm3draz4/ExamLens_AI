import json
from pathlib import Path
import subprocess
import sys

from fastapi import HTTPException

from .schemas import Document


def extract(raw: bytes) -> Document:
    if not raw.startswith(b"%PDF-"):
        raise HTTPException(422, "Expected a PDF")
    try:
        result = subprocess.run(
            [sys.executable, "-I", str(Path(__file__).with_name("pdf_worker.py"))],
            input=raw, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
            env={"PATH": "/usr/bin:/bin", "OMP_THREAD_LIMIT": "1"},
            timeout=25,
        )
    except subprocess.TimeoutExpired:
        raise HTTPException(422, "Please split the PDF into smaller files.") from None
    if result.returncode == 2:
        raise HTTPException(413, "PDF exceeds 50 pages or 200,000 characters")
    if result.returncode:
        raise HTTPException(422, "Could not open the PDF. Check its format and password protection.")
    data = json.loads(result.stdout)
    text = "\n\n".join(data["pages"]).strip()
    if not text:
        raise HTTPException(422, "No readable text. Try a clearer PDF.")
    return Document(text=text, **data)
