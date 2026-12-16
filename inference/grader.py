"""Formative predictions with reference-grounded prompts for self-review."""
import re
from .evaluation import checks
from sklearn.feature_extraction.text import ENGLISH_STOP_WORDS

from .models import get_model, predict
from .schemas import Attempt, Grade

LABELS = ("incorrect", "partial", "correct")
NEGATIONS = re.compile(r"\b(no|not|never|without|none|cannot|\w+n't)\b", re.I)
NUMBERS = re.compile(r"(?<!\w)[-+]?\d+(?:\.\d+)?\b")
WORDS = re.compile(r"\b[a-zA-Z][\w-]{2,}\b")


def grade(attempt: Attempt) -> Grade:
    model = get_model("answer_grader")
    q, ref, ans = attempt.question, attempt.reference, attempt.answer
    p = predict(model, [{"question": q, "reference_answer": ref, "student_answer": ans}])[0]
    idx = int((p * [1, 1, 0.9]).argmax())
    label = LABELS[int(model.classes_[idx])]
    confidence = float(p[idx])
    override, hints = checks(q,ref,ans)
    if override is not None:
        return Grade(label=LABELS[override], confidence=None, review_required=True,
                     model_version=model.version+"+reference-v1",feedback=" ".join(hints))


    if NUMBERS.search(ref) and set(NUMBERS.findall(ref)) != set(NUMBERS.findall(ans)):
        hints.append("Compare your numerical values with the reference.")
    if confidence < model.threshold:
        hints.append("The model is uncertain. Review your answer with the reference.")
    if len(ans.split()) < 3:
        hints.append("Explain the reasoning behind your response.")
    if label == "incorrect" and confidence < .70:
        hints.append("A valid paraphrase may have been missed. Compare the meaning with the reference.")
    review = bool(hints)
    if label != "correct" or review:
        seen = set(WORDS.findall(f"{q} {ans}".lower())) | ENGLISH_STOP_WORDS
        missing = list(dict.fromkeys(w for w in WORDS.findall(ref) if w.lower() not in seen))
        if missing:
            hints.append("Check whether your wording covers these reference terms: "
                         + ", ".join(w[:40] for w in missing[:3]) + ".")
        else:
            hints.append("Compare your explanation with each point in the reference.")
    else:
        hints.append("Try giving a concrete example to reinforce the explanation.")
    return Grade(label=label, confidence=confidence, review_required=review,
                 model_version=model.version+"+review-v1", feedback=" ".join(hints))
