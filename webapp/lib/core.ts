import { z } from "zod";

export class Fault extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export function fail(status: number, message: string): never {
  throw new Fault(status, message);
}
export const local =
  process.env.NODE_ENV !== "production" && process.env.EXAMLENS_LOCAL === "1";
export function requireSetting(key: string) {
  const value = process.env[key];
  if (!value) fail(503, "This service has not been configured.");
  return value;
}
export const title = z.string().trim().min(1).max(120);
export const content = z.string().trim().min(1).max(4000);
export const confidence = z.number().min(0).max(1).nullable();
export type Subject = {
  semester?: string;
  notes?: string;
  id: string;
  name: string;
  syllabus?: string[];
};
export type Paper = {
  id: string;
  subjectId: string;
  title: string;
  createdAt: string;
  file: boolean;
  incompletePages: number[];
};
export type Question = {
  bookmarked?: boolean;
  id: string;
  subjectId: string;
  paperId: string;
  page: number | null;
  text: string;
  topic: string;
  reference: string;
  confidence: number | null;
  similarIds: string[];
  modelVersion: string;
  source?: string;
  study?: {
    kind: string;
    level: string;
    concept: string;
    chapter: string;
    quote: string;
    choices: string[];
    hits: number;
  };
};
export type Attempt = {
  id: string;
  questionId: string;
  topic: string;
  answer: string;
  label: "correct" | "partial" | "incorrect";
  modelVersion: string;
  review: boolean;
  confidence: number | null;
  mode: "written" | "viva";
  feedback: string;
  createdAt: string;
  rating?: { helpful: boolean; comment?: string };
  question: string;
  reference: string;
};
export type Material = {
  tag?: string;
  id: string;
  name: string;
  original: string;
  subjectId: string;
  pages: string[];
  blocked?: boolean;
};
export type Exam = {
  date: string;
  title: string;
  score: number;
  total: number;
  material: string;
};
export type Account = {
  googleId?: string;
  verified?: boolean;
  challenge?: import("./identity").Challenge;
  muted?: boolean;
  notices?: {
    id: string;
    text: string;
    path: string;
    time: number;
    read: boolean;
  }[];
  logins?: number[];
  factor?: import("./factor").Factor;
  pendingFactor?: { key: string; expires: number };
  step?: number;

  created?: number;
  lastLogin?: number;
  operator?: boolean;
  dailyCap?: number;
  siteHistory?: import("./site").Site[];
  disabled?: boolean;
  draft?: import("./site").Site;
  site?: import("./site").Site;
  materials?: Material[];
  exams?: Exam[];
  issues?: { id: string; text: string; resolved: boolean }[];
  _id: string;
  published?: Question[];
  revision: number;
  name: string;
  email: string;
  passwordHash: string;
  speak: boolean;
  session: string;
  expires: number;
  subjects: Subject[];
  papers: Paper[];
  questions: Question[];
  attempts: Attempt[];
};
export function byId<T extends { id: string }>(rows: T[], id: string): T {
  return rows.find((r) => r.id === id) ?? fail(404, "Record not found.");
}

// Shared content must survive retirement of the evaluator administrator.
export function publisherId() {
  return process.env.OWNER_ACCOUNT_ID || process.env.ADMIN_ACCOUNT_ID;
}
