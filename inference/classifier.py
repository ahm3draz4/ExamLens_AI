from .models import get_model, predict
from .schemas import Topic, Topics


def classify(questions: list[str]) -> Topics:
    model = get_model("topic_classifier")
    results = []
    for q, p in zip(questions, predict(model, questions), strict=True):
        ranked = p.argsort()[::-1]
        candidates = [str(model.classes_[i]) for i in ranked[:3]]
        top = float(p[ranked[0]])
        uncertain = top < model.threshold or not any(c.isalpha() for c in q)
        results.append(Topic(
            category="Unknown" if uncertain else candidates[0],
            alternatives=candidates[:2] if uncertain else candidates[1:],
            confidence=top,
            unsupported=uncertain,
            model_version=model.version,
        ))
    return Topics(items=results)
