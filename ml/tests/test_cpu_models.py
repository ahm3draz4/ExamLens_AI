"""Tests for the two trusted local CPU exports. Run after training from project root."""
from hashlib import sha256
import json
from pathlib import Path
import sys
import unittest

import joblib
import numpy as np

ML = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ML / "scripts"))

TOPICS = ["How does a router choose the next IP hop?", "How does a stack handle insertion?"]
REFERENCE = "A stack uses last in first out. The last element added is the first removed."
QUESTION = "In what order are items removed from a stack?"


def answer(text):
    return {"question": QUESTION, "reference_answer": REFERENCE, "student_answer": text}


ANSWERS = [answer("It removes the last item pushed first."), answer("Oldest first.")]


class TestModels(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.models = {}
        for task in ("topic_classifier", "answer_grader"):
            path = ML / "models" / task / "model.joblib"
            card = json.loads((ML / "results" / task / "metrics.json").read_text())
            checksum = sha256(path.read_bytes()).hexdigest()
            if checksum != card["sha256"] or checksum != path.with_suffix(".sha256").read_text().strip():
                raise ValueError(f"Invalid checksum for {task}")
            cls.models[task] = joblib.load(path)

    def test_saved_configuration(self):
        for name, model in self.models.items():
            card = json.loads((ML / "results" / name / "metrics.json").read_text())
            self.assertEqual(model.task, name)
            self.assertEqual(model.classes_.tolist(), card["classes"])
            self.assertEqual(model.version, card["version"])
            self.assertEqual(model.threshold, 0.6)
            self.assertGreater(model.temperature, 0)
            self.assertTrue(card["reload_equivalence"])
            self.assertEqual(card["chosen"], max(card["validation_candidates"],
                                                  key=lambda x:x["macro_f1"])["model"])

    def test_batch_and_single_consistency(self):
        for name, rows in [("topic_classifier", TOPICS), ("answer_grader", ANSWERS)]:
            model = self.models[name]
            p = model.predict_proba(rows)
            self.assertEqual(p.shape, (len(rows), len(model.classes_)))
            self.assertTrue(np.isfinite(p).all())
            self.assertTrue(((p>=0)&(p<=1)).all())
            np.testing.assert_allclose(p.sum(axis=1), 1)
            np.testing.assert_allclose(p, np.vstack([model.predict_proba([r]) for r in rows]))
            np.testing.assert_array_equal(model.predict(rows), model.classes_[p.argmax(axis=1)])

    def test_invalid_input(self):
        for model in self.models.values():
            for rows in (None, [], [" "], [None], [{}], [answer(" ")]):
                with self.assertRaises(ValueError):
                    model.predict_proba(rows)

    def test_grade_ignores_metadata(self):
        model = self.models["answer_grader"]
        danger = [dict(x, label=2, original_grade=99, source="example", answerMatch="test")
                  for x in ANSWERS]
        np.testing.assert_allclose(model.predict_proba(danger), model.predict_proba(ANSWERS))

    def test_holdout_evidence(self):
        for name in self.models:
            card = json.loads((ML / "results" / name / "metrics.json").read_text())
            for split in card["splits"]:
                if split == "train":
                    continue
                results = card[split]
                cm = np.asarray(results["confusion_matrix"])
                self.assertEqual(cm.sum(), card["splits"][split]["rows"])
                self.assertAlmostEqual(cm.trace() / cm.sum(), results["accuracy"])
                self.assertEqual(sum(s["n"] for s in results["by_source"].values()), cm.sum())


if __name__ == "__main__":
    unittest.main()
