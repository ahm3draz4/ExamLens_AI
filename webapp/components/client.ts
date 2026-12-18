export type User = {
  role: "admin" | "owner" | "student";
  id: string;
  name: string;
  email: string;
  speak: boolean;
  verified: boolean;
  factor: boolean;
  logins: number[];
};
export type { Subject, Paper, Question, Attempt } from "../lib/core";
import type { Subject, Paper, Question, Attempt } from "../lib/core";
export type Topic = ReturnType<
  typeof import("../lib/intelligence").rankTopics
>[number];
export type Stats = {
  notices: NonNullable<import("../lib/core").Account["notices"]>;
  muted: boolean;
  announcement?: string;
  navStudy?: string;
  disabled: string[];
  defaultLevel: string;
  external: boolean;
  maxQuestions: number;
  subjects: Subject[];
  papers: Paper[];
  questions: Question[];
  attempts: Attempt[];
  topics: Topic[];
};
export const nav = [
  "dashboard",
  "subjects",
  "papers",
  "analysis",
  "questions",
  "written",
  "viva",
  "history",
  "settings",
  "admin",
  "studylens",
  "materials",
  "mock",
  "progress",
  "files",
];
export const labels: Record<string, string> = {
  correct: "Correct",
  partial: "Partially correct",
  incorrect: "Incorrect",
  written: "Written practice",
  viva: "Viva",
};
export const dateOf = (value: string) =>
  new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
export const issue = (error: unknown) =>
  error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";

export async function api<T = unknown>(
  path: string,
  body?: object,
  method = body ? "POST" : "GET",
): Promise<T> {
  const form = body instanceof FormData;
  const r = await fetch("/api/" + path, {
    method,
    cache: "no-store",
    credentials: "same-origin",
    headers: body && !form ? { "Content-Type": "application/json" } : {},
    body: form ? body : body ? JSON.stringify(body) : undefined,
  }).catch(() => {
    throw new Error("We couldn’t connect. Check your network and try again.");
  });
  const result = await r.json().catch(() => null);
  if (r.status === 401 && !path.startsWith("auth/")) {
    location.replace(
      "/login?from=" + encodeURIComponent(location.pathname.slice(1)),
    );
    throw new Error("Sign in to continue.");
  }
  if (!r.ok)
    throw new Error(
      typeof result?.error === "string"
        ? result.error
        : "This request could not be completed. Please try again.",
    );
  return result;
}
