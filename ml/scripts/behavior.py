"""Post-selection synthetic stress probes. These are not human evaluation evidence."""
import csv
from pathlib import Path

import joblib
from examlens_models import GRADE_NAMES

ML = Path(__file__).resolve().parents[1]
Q = "In which order does a stack remove items?"
R = "It uses last in first out. The newest item is removed first."
PROBES = [
    ("exact reference", R, R, 2),
    ("paraphrase", R, "We pop the most recently pushed element.", 2),
    ("negated", R, "It does not use last in first out. The newest item is not removed first.", 0),
    ("contradiction", R, "The oldest item is always removed first.", 0),
    ("partial", R, "It takes the item from one end only.", 1),
    ("irrelevant", R, "A circuit conducts electricity.", 0),
    ("short", R, "LIFO", 2),
    ("long", R, "Push adds an item. " * 100 + "Pop removes the last item added.", 2),
    ("technical", R, "The pop operation returns the element most recently pushed (LIFO).", 2),
    ("alternate reference", "Pop returns the last value pushed.", "Pop returns the last value pushed.", 2),
    ("transcription noise", R, "A stack uses last inn first out.", 2),
    ("outside training domain", "The Sun is a star.", "A star.", 2),
]


def main():
    model = joblib.load(ML / "models" / "answer_grader" / "model.joblib")
    examples = [{"question":Q if tag != "outside training domain" else "What is the Sun?",
                 "reference_answer":ref, "student_answer":student}
                for tag,ref,student,_ in PROBES]
    prob = model.predict_proba(examples)
    result = []
    for (tag,_,_,expected), p in zip(PROBES, prob):
        result.append({"probe":tag,"illustrative_target":GRADE_NAMES[expected],
                       "prediction":GRADE_NAMES[model.classes_[p.argmax()]],
                       "confidence":round(float(p.max()),4),
                       "below_review_threshold":bool(p.max() < model.threshold)})
    path = ML / "results" / "answer_grader" / "behavior.csv"
    with path.open("w",newline="") as out:
        writer = csv.DictWriter(out,fieldnames=result[0].keys())
        writer.writeheader()
        writer.writerows(result)
    print(path.read_text())


if __name__ == "__main__":
    main()
