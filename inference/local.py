"""Start the development worker with only the token shared by webapp/.env.local."""
from pathlib import Path
import os
import uvicorn


if __name__ == "__main__":
    if "INFERENCE_TOKEN" not in os.environ:
        path = Path(__file__).resolve().parents[1] / "webapp/.env.local"
        for line in path.read_text().splitlines():
            if line.startswith("INFERENCE_TOKEN="):
                os.environ["INFERENCE_TOKEN"] = line.partition("=")[-1].strip().strip("'\"")
                break
    uvicorn.run("inference.main:app", host="127.0.0.1", port=7860, access_log=False)
