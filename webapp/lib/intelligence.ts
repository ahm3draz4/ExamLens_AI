import type { Account, Question } from "./core";
import { weights } from "./policy";
import { notes } from "./notes";
function marks(q: Question) {
  const value = q.text.match(
    /(?:\b(\d{1,3})\s*(?:marks?|points?|pts?)\b|\bmarks?\s*[:=]\s*(\d{1,3}))/i,
  );
  return value ? Number(value[1] || value[2]) : 0;
}
function clusters(rows: Question[]) {
  const map = new Map(rows.map((q) => [q.id, q]));
  const groups: Question[][] = [];
  while (map.size) {
    const group: Question[] = [map.values().next().value!];
    map.delete(group[0].id);
    for (const q of group)
      for (const id of q.similarIds) {
        const other = map.get(id);
        if (other) {
          map.delete(id);
          group.push(other);
        }
      }
    groups.push(group);
  }
  return groups.sort((a, b) => b.length - a.length);
}
export function rankTopics(user: Account, subjectId?: string, w = weights) {
  const questions = user.questions.filter(
    (q) => !q.study && (!subjectId || q.subjectId === subjectId),
  );
  const total = questions.reduce((v, q) => v + marks(q), 0);
  const papers = new Set(questions.map((q) => q.paperId)).size;
  const syllabus = user.subjects
    .filter((s) => !subjectId || s.id === subjectId)
    .flatMap((s) => s.syllabus ?? [])
    .map((s) => s.toLowerCase());
  const passages = (user.materials ?? [])
    .filter((m) => !m.blocked && (!subjectId || m.subjectId === subjectId))
    .flatMap((m) =>
      notes(m.pages)
        .slice(0, 300)
        .map((f) => ({ ...f, name: m.name, subject: m.subjectId })),
    );
  const groups = clusters(questions);
  return Array.from(new Set(questions.map((q) => q.topic)))
    .map((topic) => {
      const qs = questions.filter((q) => q.topic === topic);
      const ids = new Set(qs.map((q) => q.id));
      const attempts = user.attempts.filter(
        (a) =>
          !a.review &&
          (ids.has(a.questionId) ||
            (a.topic === topic &&
              user.questions.some(
                (q) =>
                  q.id === a.questionId &&
                  qs.some((t) => t.subjectId === q.subjectId),
              ))),
      );
      const allocated = qs.reduce((v, q) => v + marks(q), 0);
      const sources = new Set(qs.map((q) => q.paperId));
      const links = groups.filter(
        (g) => g.some((q) => ids.has(q.id)) && g.length > 1,
      );
      const terms = passages.filter(
        (f) =>
          f.concept.length > 2 &&
          qs.some(
            (q) =>
              q.subjectId === f.subject &&
              q.text.toLowerCase().includes(f.concept.toLowerCase()),
          ),
      );
      const dependencies = terms.filter((f) =>
        /requires?|depends? on|prerequisite|necessary for/i.test(f.quote),
      );
      const aligned = syllabus.filter(
        (s) =>
          s === topic.toLowerCase() ||
          (s.length >= 3 && qs.some((q) => q.text.toLowerCase().includes(s))),
      );
      const signals = {
        recurrence: sources.size / papers,
        marks: allocated && total ? allocated / total : null,
        syllabus: syllabus.length ? Number(!!aligned.length) : null,
        dependencies: dependencies.length
          ? Math.min(1, dependencies.length / Math.max(1, terms.length))
          : null,
        weakness: attempts.length
          ? attempts.reduce(
              (v, a) =>
                v +
                (a.label === "correct" ? 0 : a.label === "partial" ? 0.5 : 1),
              0,
            ) / attempts.length
          : null,
      };
      let sum = 0,
        weight = 0;
      for (const k of Object.keys(signals) as (keyof typeof signals)[]) {
        const v = signals[k];
        if (v !== null) {
          weight += w[k];
          sum += w[k] * v;
        }
      }
      const patterns = Array.from(
        new Set(
          qs
            .map((q) =>
              q.text
                .match(
                  /\b(define|derive|compare|describe|discuss|explain|calculate|prove|list|identify|evaluate|state)\b/i,
                )?.[1]
                .toLowerCase(),
            )
            .filter(Boolean),
        ),
      );
      const idea = terms[0]?.concept || topic;
      return {
        topic,
        count: qs.length,
        priority: sum / weight,
        signals,
        allocated,
        papers: sources.size,
        patterns,
        aligned,
        dependencies: dependencies.slice(0, 3).map((f) => f.quote),
        links: links
          .slice(0, 4)
          .map((g) => g.slice(0, 4).map((q) => q.text.slice(0, 150))),
        sources: terms
          .slice(0, 5)
          .map((f) => ({
            title: f.name,
            chapter: f.chapter,
            page: f.page,
            concept: f.concept,
            quote: f.quote.slice(0, 350),
          })),
        suggestion:
          "Explain " + idea + " and justify your reasoning with an example.",
        strategy: signals.weakness
          ? "Correct earlier mistakes, then answer a linked question without notes."
          : allocated
            ? "Rehearse a timed answer with detail proportional to the stated marks."
            : "Compare question wording and explain each key term aloud.",
      };
    })
    .sort((a, b) => b.priority - a.priority || b.count - a.count);
}
