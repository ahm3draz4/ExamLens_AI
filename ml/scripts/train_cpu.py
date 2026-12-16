"""Single CPU run. Candidate selection and temperature scaling use validation only."""
import argparse
import csv
import hashlib
import json
import os
from collections import Counter
from pathlib import Path
import time

for key in ("OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS"):
    os.environ[key] = "1"

import joblib
import numpy as np
from scipy.optimize import minimize_scalar
from scipy.special import softmax
from sklearn.dummy import DummyClassifier
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix, f1_score, log_loss
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import FeatureUnion
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.svm import LinearSVC
from threadpoolctl import threadpool_limits

from examlens_models import FIELDS, GRADE_NAMES, SEED, GradingFeatures, Predictor, checked, logits

ML = Path(__file__).resolve().parents[1]


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def save(path, data):
    path.write_text(json.dumps(data, indent=2, allow_nan=False) + "\n", encoding="utf-8")


def load_split(path, grading):
    with path.open(encoding="utf-8-sig", newline="") as stream:
        rows = list(csv.DictReader(stream))
    if not rows or not all(r["split"] == path.stem and r["group_id"] for r in rows):
        raise ValueError(f"Invalid split metadata {path.name}")
    if grading:
        X = [{k: r[k] for k in FIELDS} for r in rows]
        y = np.array([int(r["label_id"]) for r in rows])
        if any(i not in range(3) or GRADE_NAMES[i] != r["label"] for i,r in zip(y, rows)):
            raise ValueError("Invalid grade label")
    else:
        X = [r["question"] for r in rows]
        y = np.array([r["topic"] for r in rows])
    return checked(X, grading), y, rows


def features(grading):
    if grading:
        yield "answer", GradingFeatures()
        return
    def word():
        return TfidfVectorizer(ngram_range=(1, 2), token_pattern=r"(?u)\b\w+\b", sublinear_tf=True)
    def char():
        return TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), min_df=2, sublinear_tf=True)
    yield "word", word()
    yield "char", char()
    yield "word+char", FeatureUnion([("word", word()), ("char", char())])


def candidates(grading, width):
    if grading:
        yield "TF-IDF cosine LR", 3, make_pipeline(StandardScaler(), LogisticRegression(max_iter=800))
        yield "LR", width, make_pipeline(StandardScaler(), LogisticRegression(max_iter=800))
        yield "balanced LR", width, make_pipeline(StandardScaler(), LogisticRegression(
            C=0.25, class_weight="balanced", max_iter=800))
        yield "balanced SVM", width, make_pipeline(StandardScaler(), LinearSVC(
            C=0.1, class_weight="balanced", random_state=SEED, max_iter=4000))
        for weight in (None, "balanced"):
            yield f"boosting {weight or 'uniform'}", width, HistGradientBoostingClassifier(
                max_iter=100, learning_rate=0.06, max_leaf_nodes=15,
                min_samples_leaf=30, l2_regularization=1.0, random_state=SEED,
                early_stopping=False, class_weight=weight)
    else:
        yield "NB 0.1", width, MultinomialNB(alpha=0.1)
        yield "LR 4", width, LogisticRegression(C=4, max_iter=500)
        yield "balanced LR 6", width, LogisticRegression(C=6, class_weight="balanced", max_iter=500)
        for c, weight in ((0.5, None), (2, None), (1, "balanced"), (4, "balanced")):
            yield f"SVM {c} {weight or 'uniform'}", width, LinearSVC(
                C=c, class_weight=weight, max_iter=6000, random_state=SEED)


def basic(y, pred, classes):
    return {"accuracy":float(accuracy_score(y,pred)),
            "macro_f1":float(f1_score(y,pred,labels=classes,average="macro",zero_division=0)),
            "weighted_f1":float(f1_score(y,pred,labels=classes,average="weighted",zero_division=0))}


def metrics(y, prob, labels, rows):
    pred = labels[prob.argmax(axis=1)]
    record = basic(y,pred,labels)
    record["n"] = len(rows)
    record["confusion_matrix"] = confusion_matrix(y,pred,labels=labels).tolist()
    report = classification_report(y,pred,labels=labels,zero_division=0, output_dict=True)
    record["per_class"] = {str(k):report[str(k)] for k in labels}
    for metric in ("precision","recall"):
        record["macro_" + metric] = float(report["macro avg"][metric])
    conf = prob.max(axis=1)
    correct = (y == pred)
    bins = np.minimum((conf * 10).astype(int), 9)
    ece = 0
    for i in np.unique(bins):
        idx = bins == i
        ece += idx.mean() * abs(correct[idx].mean() - conf[idx].mean())
    record["ece_10_bins"] = float(ece)
    record["log_loss"] = float(log_loss(y, prob, labels=labels))
    record["multiclass_brier"] = float(np.mean(np.sum((prob - (y[:,None] == labels))**2,axis=1)))
    record["review_fraction"] = float((conf < 0.60).mean())
    sources = np.array([r["source"] for r in rows])
    record["by_source"] = {}
    for s in np.unique(sources):
        idx = sources == s
        record["by_source"][str(s)] = {"n":int(idx.sum()), **basic(y[idx],pred[idx],labels)}
    return record


def select(train, val, grading):
    x, y, _ = train
    xv, yv, _ = val
    labels = np.unique(y)
    sweep = []
    dummy = DummyClassifier(strategy="most_frequent").fit(x, y)
    sweep.append({"model":"majority",**basic(yv, dummy.predict(xv),labels)})
    best = -1.0
    for name, transform in features(grading):
        a, b = transform.fit_transform(x), transform.transform(xv)
        for model_name, width, clf in candidates(grading, a.shape[1]):
            clf.fit(a[:, :width], y)
            scores = basic(yv,clf.predict(b[:, :width]),labels)
            choice = name + " / " + model_name
            sweep.append({"model":choice, **scores})
            print(choice, round(scores["macro_f1"],4), flush=True)
            if scores["macro_f1"] > best:
                best = scores["macro_f1"]
                chosen = choice, transform, clf, width, logits(clf, b[:, :width])
    return chosen, sweep


def run(task):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--splits", type=Path, required=True, help="Audited V3 splits directory")
    parser.add_argument("--topics", choices=["classification","fine_topics"], default="classification")
    parser.add_argument("--predictions",type=Path,help="Optional private test-row predictions for scoring")
    args = parser.parse_args()
    with threadpool_limits(limits=1):
        train(task, args)


def train(task, args):
    grading = task == "answer_grader"
    corpus = "grading" if grading else args.topics
    source = args.splits / corpus
    model_dir, results_dir = ML / "models" / task, ML / "results" / task
    for directory in (model_dir,results_dir):
        directory.mkdir(parents=True, exist_ok=True)
    summary = {"task":task, "corpus":corpus, "seed":SEED, "input_hashes":{}, "splits":{}}
    seen_groups = set()
    def read(split):
        path = source / (split + ".csv")
        x, y, rows = load_split(path,grading)
        groups = {r["group_id"] for r in rows}
        if groups & seen_groups:
            raise ValueError(f"Question family crosses {split} boundary")
        seen_groups.update(groups)
        summary["input_hashes"][split] = digest(path)
        summary["splits"][split] = {"rows": len(x),"groups":len(groups),
                                    "labels":dict(Counter(str(k) for k in y))}
        return x,y,rows

    tr = read("train")
    va = read("validation")
    if not set(va[1]) <= set(tr[1]):
        raise ValueError("Validation contains previously unseen classes")
    (name, transform, clf, width, scores), sweep = select(tr, va, grading)
    classes = clf.classes_
    # A scalar temperature preserves argmax. Independent calibration metrics use holdouts.
    def loss(t):
        return log_loss(va[1], softmax(scores / t, axis=1), labels=classes)
    calibration = minimize_scalar(loss, bounds=(0.05, 10), method="bounded")
    if not calibration.success:
        raise ValueError("Calibration failed")
    version = corpus + "-cpu-v3-" + summary["input_hashes"]["train"][:8] + "-" + digest(Path(__file__))[:6]
    pred = Predictor(task,transform,clf,width,float(calibration.x),version)
    summary.update({"version":version,"chosen":name,"classes":classes.tolist(),
                    "temperature":pred.temperature,"review_threshold":pred.threshold,
                    "validation_logloss_before":float(loss(1)), "validation_candidates":sweep})
    if grading:
        summary["grade_names"] = GRADE_NAMES
    path = model_dir / "model.joblib"
    temp = path.with_suffix(".tmp")
    joblib.dump(pred,temp,compress=3)
    temp.replace(path)
    summary["sha256"] = digest(path)
    (model_dir / "model.sha256").write_text(summary["sha256"]+"\n")
    summary["artifact_bytes"] = path.stat().st_size
    loaded = joblib.load(path)
    prob = loaded.predict_proba(va[0])
    np.testing.assert_allclose(prob,softmax(scores/pred.temperature,axis=1),atol=1e-8)
    summary["reload_equivalence"] = True
    summary["validation"] = metrics(va[1],prob,classes,va[2])
    timings = []
    for example in va[0][:50]:
        start = time.perf_counter_ns()
        loaded.predict_proba([example])
        timings.append((time.perf_counter_ns() - start) / 1e6)
    summary["latency_ms_single"] = {"n":len(timings),"median":float(np.median(timings)),
                                     "p95":float(np.percentile(timings,95))}
    save(results_dir / "selection.json", summary)
    # The serialized predictor and selection record are frozen before opening final test inputs.
    for split in (["test","test_unseen_domains"] if grading else ["test"]):
        x,y,rows = read(split)
        prob = loaded.predict_proba(x)
        summary[split] = metrics(y,prob,classes,rows)
        if split == "test" and args.predictions:
            with args.predictions.open("w", newline="") as out:
                writer = csv.writer(out)
                writer.writerow(["test_row","predicted_id"])
                writer.writerows(enumerate(classes[prob.argmax(axis=1)], start=1))
    if grading:
        summary["external_test"] = {"status":"not evaluated, use rights pending"}
    save(results_dir / "metrics.json", summary)
    print(task,name,summary["test"]["macro_f1"],"reload verified",flush=True)
