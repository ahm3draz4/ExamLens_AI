import os
os.environ.update(PRETRAINED_DIR='/tmp/examlens-weights', FETCH_MODELS='minilm')
from inference.main import app
