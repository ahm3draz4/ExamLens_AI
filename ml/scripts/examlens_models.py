"""Shared feature transforms and portable CPU predictors. Keep imports stable for joblib."""
import re

import numpy as np
from scipy.special import softmax
from sklearn.base import BaseEstimator, TransformerMixin
from sklearn.decomposition import TruncatedSVD
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.preprocessing import normalize
from threadpoolctl import threadpool_limits

SEED = 2468
GRADE_NAMES = ["incorrect", "partial", "correct"]
FIELDS = ("question", "reference_answer", "student_answer")
WORD = re.compile(r"[\w']+", re.UNICODE)
NEGATIVE = frozenset("no not never cannot without none neither doesn't isn't can't won't aren't don't wasn't".split())


def checked(rows, grading):
    if not isinstance(rows, (list, tuple)) or not rows:
        raise ValueError("Expected a nonempty list of inputs")
    clean = []
    for row in rows:
        if grading and not isinstance(row, dict):
            raise ValueError("Expected grading fields")
        values = [row.get(k) for k in FIELDS] if grading else [row]
        if any(not isinstance(v, str) or not v.strip() for v in values):
            raise ValueError("Input fields must contain text")
        clean.append(dict(zip(FIELDS, values)) if grading else row)
    return clean


def _similarity(x, y):
    return np.asarray(x.multiply(y).sum(axis=1)).ravel()


def _words(text):
    return set(WORD.findall(text.casefold()))


def _pair(q, r, a):
    """Overlap after accounting for words already present in the question."""
    qw, rw, aw = map(_words, (q, r, a))
    both = rw & aw
    core_r, core_a = rw - qw, aw - qw
    shared = core_r & core_a
    nums_r = {w for w in rw if w.isnumeric()}
    nums_a = {w for w in aw if w.isnumeric()}
    return [
        len(both) / max(1, len(rw)),
        len(both) / max(1, len(aw)),
        len(both) / max(1, len(rw | aw)),
        len(shared) / max(1, len(core_r)),
        len(shared) / max(1, len(core_a)),
        len(core_a), len(core_r),
        len(qw & aw) / max(1, len(aw)),
        len(aw), len(rw), len(aw) / max(1, len(rw)),
        len(a) / max(1, len(r)), float(a.casefold().strip() == r.casefold().strip()),
        float(bool(NEGATIVE & aw) != bool(NEGATIVE & rw)),
        float(bool(nums_r) and nums_r != nums_a),
    ]


class GradingFeatures(TransformerMixin, BaseEstimator):
    """Three texts only. Project LSA vectors into pairwise similarities, never source features."""
    def fit(self, X, y=None):
        corpus = [row[k] for row in X for k in FIELDS]
        self.words = TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True,
                                    token_pattern=r"(?u)\b\w+\b", min_df=2, max_features=24000)
        tokens = self.words.fit_transform(corpus)
        self.chars = TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 4),
                                    sublinear_tf=True, min_df=4, max_features=20000).fit(corpus)
        self.latent = TruncatedSVD(n_components=min(tokens.shape[1]-1, 64),
                                   n_iter=4, random_state=SEED).fit(tokens)
        return self

    def transform(self, X):
        q, r, a = ([row[k] for row in X] for k in FIELDS)
        wq, wr, wa = (self.words.transform(values) for values in [q, r, a])
        cr, ca = (self.chars.transform(values) for values in [r, a])
        lq, lr, la = (normalize(self.latent.transform(v)) for v in (wq, wr, wa))
        overlaps = np.asarray([_pair(*texts) for texts in zip(q, r, a)])
        return np.column_stack([
            _similarity(wr, wa), _similarity(wq, wa), _similarity(wq, wr),
            _similarity(cr, ca), np.sum(lr * la, axis=1), np.sum(lq * la, axis=1),
            np.sum(lq * lr, axis=1), overlaps
        ])


def logits(model, X):
    if hasattr(model, "predict_proba"):
        return np.log(np.clip(model.predict_proba(X), 1e-12, 1))
    return model.decision_function(X)


class Predictor:
    """The service supplies lists of questions or dictionaries of the three grading fields."""
    def __init__(self, task, features, estimator, width, temperature, version):
        self.task = task
        self.features = features
        self.estimator = estimator
        self.width = width
        self.classes_ = estimator.classes_
        self.temperature = temperature
        self.version = version
        # Review heuristic, not a validated open-set detector or earned grade.
        self.threshold = 0.60

    def predict_proba(self, X):
        with threadpool_limits(limits=1):
            matrix = self.features.transform(checked(X, self.task == "answer_grader"))
            return softmax(logits(self.estimator, matrix[:, :self.width]) / self.temperature, axis=1)

    def predict(self, X):
        return self.classes_[self.predict_proba(X).argmax(axis=1)]
