import os
os.environ.update(PRETRAINED_DIR='/tmp/examlens-weights', FETCH_MODELS='whisper')
from inference.voice import app
