import { randomUUID } from "node:crypto";
import { z } from "zod";
import { Account, Question, byId, content, fail, title } from "./core";
import { reserve, save } from "./store";
import { deleteFile, putFile } from "./storage";
import { validateFile } from "./request";
import { extract } from "./ai";
import { analyze, splitPaper } from "./practice";

export async function addPaper(user: Account, input: unknown) {
  const {
    file,
    text,
    title: name,
    subjectId,
  } = z
    .object({
      file: z.instanceof(File).optional(),
      text: z.string().trim().max(200000).optional(),
      title,
      subjectId: title,
    })
    .parse(input);
  byId(user.subjects, subjectId);
  if (Boolean(file) === Boolean(text))
    fail(400, "Please submit one PDF or pasted text.");
  if (file) await validateFile(file, true);
  await reserve(user._id);
  const extracted = file
    ? await extract(file)
    : { pages: [text!], incomplete_pages: [] };
  const cfg = await (await import("./control")).settings();
  if (extracted.pages.length > cfg.pages || user.papers.length >= cfg.documents)
    fail(413, "Document or page limit reached.");
  const paper = {
    id: randomUUID(),
    subjectId,
    title: name,
    file: !!file,
    createdAt: new Date().toISOString(),
    incompletePages: extracted.incomplete_pages,
  };
  const questions: Question[] = splitPaper(extracted.pages, !!file).map(
    (item) => ({
      ...item,
      id: randomUUID(),
      subjectId,
      paperId: paper.id,
      topic: "Unknown",
      reference: "",
      confidence: null,
      similarIds: [],
      modelVersion: "",
    }),
  );
  const similarity = await analyze(user, questions);
  if (file) await putFile(paper.id, file);
  user.papers.unshift(paper);
  (await import("./identity")).notify(
    user,
    "Paper processed and topics analyzed · " + paper.title,
    "analysis",
  );
  user.questions.unshift(...questions);
  try {
    await save(user);
  } catch (error) {
    if (file) await deleteFile(paper.id);
    throw error;
  }
  return { paper, questions, similarity };
}
export async function editQuestion(user: Account, id: string, input: unknown) {
  const question = byId(user.questions, id);
  if (question.study) fail(409, "Edit the source in StudyLens and regenerate.");
  const { text, topic, reference } = z
    .object({
      text: content.optional(),
      topic: title.optional(),
      reference: z.string().trim().max(4000).optional(),
    })
    .parse(input);
  if (text && text !== question.text) {
    const { settings, available } = await import("./control");
    available(await settings(), "analysis");
    await reserve(user._id);
    question.text = text;
    question.reference = "";
    await analyze(user, [question]);
  }
  if (topic && topic !== question.topic) {
    question.topic = topic;
    question.confidence = null;
    question.modelVersion = "manual";
  }
  if (reference !== undefined) question.reference = reference;
  await save(user);
  return { question };
}

export async function removePapers(user: Account, ids: string[]) {
  const deleted = new Set(
    user.questions.filter((q) => ids.includes(q.paperId)).map((q) => q.id),
  );
  for (const id of ids) if (byId(user.papers, id).file) await deleteFile(id);
  user.papers = user.papers.filter((p) => !ids.includes(p.id));
  user.questions = user.questions.filter((q) => !deleted.has(q.id));
  user.attempts = user.attempts.filter((a) => !deleted.has(a.questionId));
  for (const q of user.questions)
    q.similarIds = q.similarIds.filter((id) => !deleted.has(id));
}
