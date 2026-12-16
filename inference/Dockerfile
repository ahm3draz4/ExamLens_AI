FROM python:3.12-slim
WORKDIR /srv
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg tesseract-ocr-eng tesseract-ocr libgomp1 && apt-get clean
COPY ml/requirements.txt ml/
COPY inference/requirements.txt inference/
RUN python -m pip install --no-cache-dir -r inference/requirements.txt
COPY inference inference
COPY ml/scripts/examlens_models.py ml/scripts/
COPY ml/models ml/models
ENV PRETRAINED_DIR=/srv/weights
RUN python -m inference.download
USER 1000
CMD ["python","-m","uvicorn","inference.main:app","--host","0.0.0.0","--port","7860","--no-access-log"]
