"""The Node backend owns users, storage, references and daily limits."""
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

Text = Annotated[str, StringConstraints(min_length=1, max_length=4_000, strip_whitespace=True)]
Batch = Annotated[list[Text], Field(min_length=1, max_length=100)]
Confidence = Annotated[float, Field(ge=0, le=1, allow_inf_nan=False)]


class Body(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)


class Questions(Body):
    questions: Batch


class Topic(Body):
    category: Text
    alternatives: list[Text]
    confidence: Confidence
    unsupported: bool
    model_version: Text


class Topics(Body):
    items: list[Topic]


class Attempt(Body):
    question: Text
    reference: Text
    answer: Text


class Grade(Body):
    label: Literal["correct", "partial", "incorrect"]
    confidence: Confidence | None
    review_required: bool
    model_version: Text
    feedback: Text


class Similarity(Body):
    texts: Batch


class Pair(Body):
    i: int
    j: int
    score: Confidence


class Matches(Body):
    pairs: list[Pair]
    model_version: Text


class Transcript(Body):
    text: Text
    model_version: Text


class Document(Body):
    text: str
    pages: list[str]
    incomplete_pages: list[int]
