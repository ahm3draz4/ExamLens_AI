import { randomUUID } from "node:crypto";
import { z } from "zod";
import { Account, Question, content, fail, Fault, byId, title } from "./core";
import { classify, similar, grade } from "./ai";
import { reserve, save } from "./store";

// Original short concept checks. Review the cited material before expanding this bank.
const examples = [
  [
    "Operating System",
    "What four conditions must hold for deadlock?",
    "Mutual exclusion, hold and wait, no preemption and circular wait.",
    "Operating System Concepts, Deadlocks",
  ],
  [
    "Computer Networks",
    "What does TCP provide to applications?",
    "TCP provides a reliable, ordered byte stream between applications.",
    "RFC 9293 §2.2",
  ],
  [
    "Digital Logic",
    "When does a two-input XOR gate produce a 1?",
    "The output is 1 exactly when the two inputs differ.",
    "Digital Design, Boolean Algebra and Logic Gates",
  ],
  [
    "Programming and Data Structure",
    "In what order does a stack remove values?",
    "A stack removes values in last-in, first-out order.",
    "NIST Dictionary of Algorithms and Data Structures, stack",
  ],
  [
    "Theory of Computation",
    "What class of languages do deterministic finite automata recognize?",
    "Deterministic finite automata recognize exactly the regular languages.",
    "Introduction to the Theory of Computation, chapter 1",
  ],
  [
    "Mathematics",
    "When do two sets have an empty intersection?",
    "Their intersection is empty when they have no elements in common.",
    "Discrete Mathematics and Its Applications, Sets",
  ],
  [
    "Computer Organization and Architecture",
    "Why does a processor use a cache?",
    "A cache stores copies of frequently or recently used data near the processor to reduce average memory access time.",
    "Computer Organization and Design, Memory Hierarchy",
  ],
  [
    "General Aptitude",
    "How do you calculate the arithmetic mean of a nonempty list?",
    "Add all values and divide the sum by the number of values.",
    "OpenStax Introductory Statistics §2.5",
  ],
];
export const bank: Question[] = examples.map(
  ([topic, text, reference, source], i) => ({
    id: "bank-" + i,
    subjectId: "bank",
    paperId: "bank",
    page: null,
    text,
    topic,
    reference,
    source,
    confidence: null,
    similarIds: [],
    modelVersion: "curated-v1",
  }),
);

export function splitPaper(pages: string[], pdf: boolean) {
  const segments = pages.flatMap((page, i) => {
    const lines = page.replace(/\r/g, "").trim();
    if (!lines) return [];
    const numbered = lines.split(
      /(?:^|\n)\s*(?:Q(?:uestion)?[.\s]*)?\d{1,3}\s*[.):\-]\s+/i,
    );
    const entries =
      numbered.length > 1
        ? numbered.slice(1)
        : lines.split(/\n\s*\n|(?<=\?)\s*\n/);
    return entries
      .map((x) => ({
        text: x.replace(/\s+/g, " ").trim(),
        page: pdf ? i + 1 : null,
      }))
      .filter((s) => s.text.length > 2);
  });
  if (!segments.length)
    fail(422, "No questions found. Try pasting the questions as text.");
  if (segments.length > 100 || segments.some((q) => q.text.length > 4000))
    fail(
      422,
      "Use up to 100 questions of at most 4,000 characters each. Number each on a new line.",
    );
  return segments;
}

export async function analyze(user: Account, questions: Question[]) {
  const { items } = await classify(questions.map((q) => q.text));
  questions.forEach((q, i) => {
    q.topic = items[i].unsupported ? "Unknown" : items[i].category;
    q.confidence = items[i].confidence;
    q.modelVersion = items[i].model_version;
  });
  const old = user.questions.filter(
    (q) => q.subjectId === questions[0].subjectId && !questions.includes(q),
  );
  const fresh = new Set(questions.map((q) => q.id));
  for (const q of old)
    q.similarIds = q.similarIds.filter((id) => !fresh.has(id));
  for (const q of questions) q.similarIds = [];
  const rows = [...questions, ...old];
  function link(a: Question, b: Question) {
    if (a.id === b.id || (!fresh.has(a.id) && !fresh.has(b.id))) return;
    if (!a.similarIds.includes(b.id)) a.similarIds.push(b.id);
    if (!b.similarIds.includes(a.id)) b.similarIds.push(a.id);
  }
  const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
  for (const a of questions) {
    const s = normalize(a.text);
    for (const b of rows) if (s === normalize(b.text)) link(a, b);
  }
  // Bound semantic inference to 100 questions, prioritising the latest upload.
  const batch = rows.slice(0, 100);
  if (batch.length > 1) {
    try {
      const { pairs, model_version } = await similar(batch.map((q) => q.text));
      for (const { i, j } of pairs) link(batch[i], batch[j]);
      if (model_version.startsWith("char-")) return "lexical";
    } catch (err) {
      if (err instanceof Fault && err.status === 503) return "exact";
      throw err;
    }
  }
  return "semantic";
}

export function rankTopics(user: Account, subjectId?: string) {
  const questions = user.questions.filter(
    (q) => !q.study && (!subjectId || q.subjectId === subjectId),
  );
  const ids = new Set(questions.map((q) => q.id));
  const topics = Array.from(new Set(questions.map((q) => q.topic)));
  const subjects = user.subjects.filter(
    (s) => !subjectId || s.id === subjectId,
  );
  const syllabus = subjects.flatMap((s) => s.syllabus ?? []);
  return topics
    .map((topic) => {
      const count = questions.filter((q) => q.topic === topic).length;
      const attempts = user.attempts.filter(
        (a) => a.topic === topic && ids.has(a.questionId) && !a.review,
      );
      const weakness = attempts.reduce(
        (sum, a) =>
          sum + (a.label === "correct" ? 0 : a.label === "partial" ? 0.5 : 1),
        0,
      );
      // Omit unavailable components and rescale. Upload date is not an exam date.
      const priority =
        ((0.3 * count) / questions.length +
          (attempts.length ? (0.4 * weakness) / attempts.length : 0) +
          (syllabus.includes(topic) ? 0.2 : 0)) /
        (0.3 + (attempts.length ? 0.4 : 0) + (syllabus.length ? 0.2 : 0));
      return { topic, count, priority };
    })
    .sort((a, b) => b.priority - a.priority);
}

export function chooseQuestion(user: Account, input: unknown, catalog = bank) {
  const { subjectId, topic, exclude } = z
    .object({
      subjectId: title.optional(),
      topic: title.optional(),
      exclude: z.array(title).max(500).default([]),
    })
    .parse(input);
  if (subjectId && subjectId !== "bank") byId(user.subjects, subjectId);
  const focus = rankTopics(user, subjectId);
  const available = (q: Question) =>
    !user.materials?.some((m) => m.id === q.paperId && m.blocked) &&
    q.reference &&
    (!topic || q.topic === topic) &&
    !exclude.includes(q.id);
  const privateQuestions = user.questions.filter(
    (q) => available(q) && (!subjectId || subjectId === q.subjectId),
  );
  const pool = privateQuestions.length
    ? privateQuestions
    : catalog.filter(available);
  const score = (q: Question) => {
    const attempts = user.attempts.filter((a) => a.questionId === q.id);
    return (
      (focus.find((f) => f.topic === q.topic)?.priority ?? 0) - attempts.length
    );
  };
  const question = pool.sort((a, b) => score(b) - score(a))[0];
  if (!question)
    fail(
      404,
      "No more questions with references. Add a reference or select another topic.",
    );
  return question;
}

export async function scoreAnswer(
  user: Account,
  input: unknown,
  catalog = bank,
) {
  const { questionId, answer, mode } = z
    .object({
      questionId: title,
      answer: content,
      mode: z.enum(["written", "viva"]),
    })
    .parse(input);
  const question = byId([...user.questions, ...catalog], questionId);
  if (user.materials?.some((m) => m.id === question.paperId && m.blocked))
    fail(403, "This bank is paused.");
  if (!question.reference)
    fail(422, "Add a verified reference answer before grading.");
  await reserve(user._id);
  const result = await grade(question.text, question.reference, answer);
  const attempt = {
    id: randomUUID(),
    questionId,
    topic: question.topic,
    answer,
    mode,
    createdAt: new Date().toISOString(),
    question: question.text,
    reference: question.reference,
    label: result.label,
    review: result.review_required,
    confidence: result.confidence,
    modelVersion: result.model_version,
    feedback: result.feedback,
  };
  user.attempts.unshift(attempt);
  await save(user);
  return { attempt, question };
}
