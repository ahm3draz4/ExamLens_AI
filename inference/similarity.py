"""Mean-pooled MiniLM or a clearly labelled local lexical comparison."""
from functools import lru_cache

import numpy as np
from sklearn.feature_extraction.text import HashingVectorizer

from .download import CACHE, MODELS, available
from .schemas import Matches, Pair

LEXICAL = "char-ngram-cosine-v1"
SEMANTIC = "all-MiniLM-L6-v2-onnx-" + MODELS["minilm"][1][:10]


@lru_cache(maxsize=1)
def encoder():
    if not available("minilm"):
        return None
    import onnxruntime as ort
    from tokenizers import Tokenizer

    root = CACHE / "minilm"
    tok = Tokenizer.from_file(str(root / "tokenizer.json"))
    tok.enable_truncation(max_length=256)
    tok.enable_padding()
    opts = ort.SessionOptions()
    opts.intra_op_num_threads = 2
    return tok, ort.InferenceSession(str(root / "onnx/model_quint8_avx2.onnx"),
                                      opts, providers=["CPUExecutionProvider"])


def encode(model, texts):
    tokenizer, session = model
    vectors = []
    for start in range(0, len(texts), 8):
        parts = tokenizer.encode_batch(texts[start:start + 8])
        data = {
            "input_ids": np.array([p.ids for p in parts], dtype=np.int64),
            "attention_mask": np.array([p.attention_mask for p in parts], dtype=np.int64),
            "token_type_ids": np.array([p.type_ids for p in parts], dtype=np.int64),
        }
        hidden = session.run(None, {i.name: data[i.name] for i in session.get_inputs()})[0]
        mask = data["attention_mask"][:, :, None]
        mean = (hidden * mask).sum(axis=1) / np.maximum(1, mask.sum(axis=1))
        vectors.append(mean / np.maximum(1e-12, np.linalg.norm(mean, axis=1, keepdims=True)))
    return np.vstack(vectors)


def compare(texts: list[str]) -> Matches:
    model = encoder()
    if model is None:
        vectorizer = HashingVectorizer(analyzer="char_wb", ngram_range=(3, 5),
                                       alternate_sign=False)
        x = vectorizer.transform([" ".join(t.split()) for t in texts])
        scores = (x @ x.T).toarray()
        version, threshold = LEXICAL, 0.78
    else:
        x = encode(model, texts)
        scores = x @ x.T
        version, threshold = SEMANTIC, 0.82
    if not np.isfinite(scores).all():
        raise ValueError("Invalid similarity scores")
    pairs = [Pair(i=int(i), j=int(j), score=min(1.0, float(scores[i, j])))
             for i, j in zip(*np.where(np.triu(scores, 1) >= threshold))]
    return Matches(pairs=pairs, model_version=version)
