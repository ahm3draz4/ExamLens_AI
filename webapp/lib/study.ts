import { randomUUID, randomInt } from "node:crypto";
import { z } from "zod";
import {
  type Account,
  type Material,
  type Question,
  byId,
  fail,
  title,
} from "./core";
import { save, reserve, publicSite } from "./store";
import { putFile, deleteFile } from "./storage";
import { validateFile } from "./request";
import { extract, classify } from "./ai";
import { cleanPages, notes, kinds } from "./notes";
import { available, settings } from "./control";
import { defaults } from "./site";

function discard(a: Account, id: string) {
  const ids = new Set(
    a.questions.filter((q) => q.paperId === id).map((q) => q.id),
  );
  a.questions = a.questions.filter((q) => !ids.has(q.id));
  for (const q of a.questions)
    q.similarIds = q.similarIds.filter((i) => !ids.has(i));
  a.attempts = a.attempts.filter((t) => !ids.has(t.questionId));
  a.exams = a.exams?.filter((e) => e.material !== id);
}
function shuffled<T>(items: T[]) {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
async function generate(a: Account, m: Material, raw: unknown) {
  const { level, types, count, chapter } = z
    .object({
      level: z.enum(["Easy", "Medium", "Hard"]),
      types: z.array(z.enum(kinds)).min(1).max(8),
      count: z.number().int().min(1).max(25),
      chapter: z.string().max(100),
    })
    .parse(raw);
  const cfg = await settings();
  available(cfg, "generate");
  if (count > cfg.questions) fail(400, "Please request fewer questions.");
  const all = notes(m.pages);
  const facts = all
    .filter((f) => !chapter || f.chapter === chapter)
    .slice(0, 400);
  const past = a.questions.filter(
    (q) => !q.study && q.subjectId === m.subjectId,
  );
  const result: Question[] = [];
  const old = new Set(
    a.questions.filter((q) => q.paperId === m.id).map((q) => q.text),
  );
  const terms = Array.from(new Set(all.slice(0, 400).map((f) => f.concept)));
  const pools = types.map((kind) => {
    const list: Question[] = [];
    for (const f of facts) {
      const { concept, quote, page } = f;
      let reference = quote,
        text = "",
        choices: string[] = [];
      const other = facts.find(
        (g) => g.chapter === f.chapter && g.concept !== concept,
      );
      const cue = level === "Easy" ? " (see " + f.chapter + ")" : "";
      const meaning = quote
        .slice(concept.length)
        .replace(
          /^\s*(?:(?:is defined as|refers to|means|is|are|denotes|describes)\s+|[:–—]\s*)/i,
          "",
        );
      if (kind === "Derivation") {
        if (
          !f.formula ||
          !quote.includes("=") ||
          !/(?:therefore|substitut|hence|implies|derive|⇒|=>|=.*=)/i.test(quote)
        )
          continue;
        text =
          "Reproduce the supported steps for " +
          concept +
          " and state each assumption given.";
      } else if (kind === "Numerical") {
        if (!f.formula && !/\d\s+[+×*÷/-]\s+\d/.test(quote)) continue;
        const match = quote.match(
          /(?:^|[=\s])([0-9]{1,6}(?:\.\d+)?)\s*([+×*÷/−-])\s*([0-9]{1,6}(?:\.\d+)?)(?=\s|$|[.,;])/,
        );
        if (!match) continue;
        const x = Number(match[1]),
          y = Number(match[3]),
          op = match[2];
        if ((op === "/" || op === "÷") && !y) continue;
        reference = String(
          Number(
            (op === "+"
              ? x + y
              : op === "×" || op === "*"
                ? x * y
                : op === "/" || op === "÷"
                  ? x / y
                  : x - y
            ).toFixed(5),
          ),
        );
        text =
          "Evaluate " +
          x +
          " " +
          op +
          " " +
          y +
          " (round to five decimal places if needed).";
      } else if (kind === "Multiple choice") {
        if (!f.definition || terms.length < 2) continue;
        choices = shuffled([
          concept,
          ...shuffled(
            terms.filter((t) => t.toLowerCase() !== concept.toLowerCase()),
          ).slice(0, level === "Easy" ? 2 : 3),
        ]);
        if (choices.length < 2) continue;
        text = "Which term matches “" + meaning + "”?";
        reference = concept;
      } else if (kind === "Definition") {
        if (!f.definition) continue;
        text =
          level === "Easy"
            ? "Name the term defined by “" + meaning + "”."
            : "Define " + concept + ".";
        if (level === "Easy") reference = concept;
      } else if (
        kind === "Long answer" ||
        (kind === "Conceptual" && level === "Hard")
      ) {
        if (!other && kind === "Conceptual") continue;
        text = other
          ? (kind === "Conceptual"
              ? "How does the chapter characterize both "
              : "Explain ") +
            concept +
            " and " +
            other.concept +
            " using both points in the chapter."
          : "Give a detailed account of " + concept + " using the source.";
        if (other) reference += " " + other.quote;
      } else if (kind === "Viva")
        text = "Explain aloud what the material says about " + concept + ".";
      else if (kind === "Conceptual")
        text =
          "What does " + concept + " mean in the context of " + f.chapter + "?";
      else
        text = f.formula
          ? "Write the relation for " + concept + "."
          : "What does the source say about " + concept + "?";
      text += cue;
      if (
        level === "Hard" &&
        other &&
        ["Short answer", "Viva"].includes(kind)
      ) {
        text += " Include the related point about " + other.concept + ".";
        reference += " " + other.quote;
      }
      if (
        old.has(text) ||
        !reference.trim() ||
        !m.pages[page - 1] ||
        !quote.trim() ||
        text.length > 4000 ||
        reference.length > 4000
      )
        continue;
      if (
        choices.length &&
        (new Set(choices.map((v) => v.trim().toLowerCase())).size !==
          choices.length ||
          choices.filter((x) => x === reference).length !== 1)
      )
        continue;
      // Reserve text only when selected below. Candidates still need to compete across types.
      const source =
        m.name +
        " · " +
        f.chapter +
        " · p. " +
        page +
        (other && reference.endsWith(other.quote) && other.page !== page
          ? " and " + other.page
          : "");
      const hits = past.filter((q) =>
        q.text.toLowerCase().includes(concept.toLowerCase()),
      ).length;
      list.push({
        id: randomUUID(),
        subjectId: m.subjectId,
        paperId: m.id,
        page,
        text,
        reference,
        source,
        topic: f.chapter,
        similarIds: [],
        modelVersion: "extractive-v1",
        confidence: null,
        study: {
          kind,
          level,
          concept,
          chapter: f.chapter,
          quote: other && reference.endsWith(other.quote) ? reference : quote,
          choices,
          hits,
        },
      });
    }
    return list.sort((a, b) => b.study!.hits - a.study!.hits);
  });
  for (let i = 0; result.length < count && pools.some((p) => i < p.length); i++)
    for (const list of pools) {
      const q = list[i];
      if (q && !old.has(q.text) && result.length < count) {
        result.push(q);
        old.add(q.text);
      }
    }
  if (!result.length)
    fail(
      422,
      "No new supported questions. Try another type or chapter. MCQs need distinct terms and numerical items need explicit arithmetic.",
    );
  if (a.questions.filter((q) => q.study).length + result.length > 300)
    fail(409, "Study bank limit reached. Remove an older bank.");
  await reserve(a._id);
  const { items } = await classify(
    result.map((q) => q.study!.quote.slice(0, 1000)),
  );
  result.forEach((q, i) => {
    const v = items[i];
    if (!v.unsupported) {
      q.topic = v.category;
      q.confidence = v.confidence;
    }
    q.modelVersion = v.model_version + "+extractive-v1";
  });
  a.questions.unshift(...result);
  (await import("./identity")).notify(
    a,
    result.length + " new practice questions saved.",
    "studylens",
  );
  await save(a);
  return { count: result.length };
}
export async function study(
  a: Account,
  method: string,
  id: string | undefined,
  read: (upload?: boolean) => Promise<unknown>,
) {
  const cfg = await settings();
  const mats = (a.materials ??= []);
  if (method === "GET" && !id)
    return {
      materials: mats,
      exams: a.exams ?? [],
      categories: ((await publicSite()) ?? defaults).categories,
    };
  if (method === "POST" && !id) {
    const { file, subjectId } = z
      .object({ file: z.instanceof(File), subjectId: title })
      .parse(await read(true));
    byId(a.subjects, subjectId);
    if (mats.length >= cfg.documents) fail(409, "Material limit reached.");
    await validateFile(file, true);
    await reserve(a._id);
    const data = await extract(file);
    if (data.pages.length > cfg.pages) fail(413, "Page limit exceeded.");
    const pages = cleanPages(data.pages);
    if (!pages.some((p) => p.trim()))
      fail(
        422,
        "No readable text. Apply OCR or export a searchable PDF first.",
      );
    if (pages.join("").length > 120000)
      fail(
        413,
        "Split this document into smaller chapters of up to 120,000 characters.",
      );
    const m = {
      id: randomUUID(),
      subjectId,
      name: file.name.slice(0, 120),
      original: file.name.slice(0, 240),
      pages,
    };
    await putFile(m.id, file);
    mats.unshift(m);
    (await import("./identity")).notify(
      a,
      "Study PDF processed · " + m.name,
      "materials",
    );
    try {
      await save(a);
    } catch (err) {
      await deleteFile(m.id);
      throw err;
    }
    return { id: m.id, incomplete: data.incomplete_pages.length };
  }
  if (method === "POST" && id === "report") {
    const { text } = z
      .object({ text: z.string().trim().min(1).max(600) })
      .parse(await read());
    const issues = (a.issues ??= []);
    if (issues.length >= 30) fail(429, "Issue limit reached.");
    issues.push({ id: randomUUID(), text, resolved: false });
    await save(a);
    return { ok: true };
  }
  const m = byId(mats, id ?? "");
  if (method === "DELETE") {
    await deleteFile(m.id);
    discard(a, m.id);
    a.materials = mats.filter((x) => x.id !== m.id);
    await save(a);
    return { ok: true };
  }
  if (m.blocked) fail(403, "This bank is paused.");
  const raw = await read();
  const { op } = z.object({ op: z.string() }).parse(raw);
  if (op === "generate") return generate(a, m, raw);
  if (op === "rename") {
    const { name } = z.object({ name: title }).parse(raw);
    for (const q of a.questions)
      if (q.paperId === m.id) q.source = name + q.source!.slice(m.name.length);
    m.name = name;
  } else if (op === "correct") {
    const { page, text } = z
      .object({
        page: z.number().int().min(1).max(m.pages.length),
        text: z.string().trim().min(1).max(120000),
      })
      .parse(raw);
    if (a.questions.some((q) => q.paperId === m.id))
      fail(409, "Clear this generated bank before editing the source.");
    m.pages[page - 1] = text;
  } else if (op === "clear") discard(a, m.id);
  else if (op === "exam") {
    available(cfg, "mock");
    const { items } = z
      .object({
        items: z
          .array(
            z.object({
              id: z.uuid(),
              response: z.string().max(4000),
              self: z.boolean(),
            }),
          )
          .min(1)
          .max(cfg.questions),
      })
      .parse(raw);
    if (new Set(items.map((x) => x.id)).size !== items.length)
      fail(400, "Duplicate item.");
    const score = items.filter((x) => {
      const q = byId(a.questions, x.id);
      if (!q.study || q.paperId !== id) fail(400, "Invalid selection.");
      return q.study.choices.length || q.study.kind === "Numerical"
        ? x.response === q.reference
        : x.self && !!x.response.trim();
    }).length;
    const exam = {
      date: new Date().toISOString(),
      title: m.name,
      material: m.id,
      score,
      total: items.length,
      items,
    };
    a.exams = [exam, ...(a.exams ?? [])].slice(0, 30);
    await save(a);
    return exam;
  } else fail(400, "Unsupported operation.");
  await save(a);
  return { ok: true };
}
