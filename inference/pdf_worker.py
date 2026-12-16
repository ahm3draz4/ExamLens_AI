"""Short-lived, resource-limited PDF text extraction and English OCR worker."""
import json
import math
import resource
import subprocess
import sys


def extract(raw: bytes):
    import pypdfium2 as pdfium
    from io import BytesIO

    with pdfium.PdfDocument(raw) as pdf:
        if len(pdf) < 1 or len(pdf) > 50:
            raise OverflowError()
        pages, incomplete, total = [], [], 0
        for index in range(len(pdf)):
            page = pdf[index]
            textpage = page.get_textpage()
            text = textpage.get_text_bounded().replace("\x00", "").strip()
            if not text:
                # Limit raster dimensions before invoking OCR. Keep page alignment on failure.
                size = max(page.get_size())
                if not math.isfinite(size) or size <= 0:
                    raise ValueError()
                image = page.render(scale=min(2.5, 2400 / size)).to_pil()
                data = BytesIO()
                image.save(data, format="PNG")
                try:
                    result = subprocess.run(
                        ["tesseract", "stdin", "stdout", "-l", "eng"],
                        input=data.getvalue(), timeout=6, check=True, stdout=subprocess.PIPE,
                        stderr=subprocess.DEVNULL,
                    )
                    text = result.stdout.decode().strip()
                except (subprocess.SubprocessError, OSError):
                    text = ""
            if len(text) < 8:
                incomplete.append(index + 1)
            total += len(text)
            if total > 200_000:
                raise OverflowError()
            pages.append(text)
            page.close()
    return {"pages": pages, "incomplete_pages": incomplete}


if __name__ == "__main__":
    resource.setrlimit(resource.RLIMIT_CPU, (18, 20))
    resource.setrlimit(resource.RLIMIT_AS, (1024 * 1024**2, 1024 * 1024**2))
    try:
        print(json.dumps(extract(sys.stdin.buffer.read())))
    except OverflowError:
        sys.exit(2)
    except Exception:
        sys.exit(1)
