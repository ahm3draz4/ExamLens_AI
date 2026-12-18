import { z } from "zod";
export const groqModels = ["openai/gpt-oss-120b", "qwen/qwen3.8-27b"] as const;
export const features = [
  "registration",
  "papers",
  "analysis",
  "studylens",
  "teacher",
  "generate",
  "answer",
  "written",
  "viva",
  "speech",
  "mock",
  "flashcards",
  "pdf",
] as const;
export const weights = {
  recurrence: 30,
  marks: 20,
  syllabus: 20,
  dependencies: 15,
  weakness: 15,
};
const text = z
  .string()
  .trim()
  .max(500)
  .regex(/^[^<>\u0000]*$/);
const number = (n: number) => z.number().int().min(1).max(n);
const color = z.string().regex(/^#[a-fA-F0-9]{6}$/);
export const schema = z
  .object({
    maintenance: z.boolean(),
    recovery: z.boolean().default(true),
    sender: z
      .string()
      .regex(/^[a-zA-Z0-9 ._-]{2,50}$/)
      .default("ExamLens AI"),
    support: text.default("Use Feedback on ExamLens for support."),
    emailLimit: number(100).default(50),
    message: text,
    disabled: z.array(z.enum(features)).max(features.length),
    weights: z.object({
      recurrence: number(100),
      marks: number(100),
      syllabus: number(100),
      dependencies: number(100),
      weakness: number(100),
    }),
    external: z.boolean(),
    primary: z.enum(["Groq", "OpenRouter"]),
    groq: z.boolean(),
    router: z.boolean(),
    routerChosen: z.boolean().optional(),
    fallback: z.boolean(),
    routerModel: z
      .string()
      .max(140)
      .regex(/^(?:[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+:free)?$/),
    groqModel: z.enum(groqModels),
    quickModel: z.enum(groqModels),
    requests: number(500),
    studentRequests: number(50),
    tokens: number(500000),
    studentTokens: number(50000),
    input: number(6000).min(1000),
    output: number(1800).min(128),
    timeout: number(25),
    concurrent: number(10),
    warning: number(100),
    questions: number(25),
    pages: number(50),
    documents: number(15),
    fileMB: number(4),
    style: text,
    depth: text,
    academic: text,
    rubric: text,
    questionPrompt: text,
    topicPrompt: text,
    format: text,
    level: z.enum(["Easy", "Medium", "Hard"]),
    ink: color,
    paper: color,
    accent: color,
    secondary: color,
    font: z.enum(["Original", "Sans", "Serif"]),
    radius: number(32),
    layout: z.enum(["Normal", "Compact"]),
    dark: z.boolean(),
    outline: z.boolean(),
    sections: z.array(z.enum(["how", "modes", "faq"])).max(3),
  })
  .strict();
export type Policy = z.infer<typeof schema>;
export const initial: Policy = {
  maintenance: false,
  recovery: true,
  sender: "ExamLens AI",
  support: "Use Feedback on ExamLens for support.",
  emailLimit: 50,
  message: "Study services are temporarily paused.",
  disabled: [],
  weights,
  external: false,
  primary: "Groq",
  groq: true,
  router: true,
  fallback: true,
  routerModel: "",
  groqModel: "openai/gpt-oss-120b",
  quickModel: "qwen/qwen3.8-27b",
  requests: 50,
  studentRequests: 5,
  tokens: 80000,
  studentTokens: 16000,
  input: 4600,
  output: 1300,
  timeout: 15,
  concurrent: 2,
  warning: 80,
  questions: 25,
  pages: 50,
  documents: 15,
  fileMB: 4,
  style: "Explain one concept at a time.",
  depth: "Explain the reasoning and include an example if supported.",
  academic: "Undergraduate",
  rubric: "Reward essential ideas and correct units.",
  questionPrompt: "Use recall and application.",
  topicPrompt: "Identify prerequisites only when supported.",
  format: "Short answer with evidence",
  level: "Medium",
  ink: "#153e34",
  paper: "#faf9f2",
  accent: "#dff598",
  secondary: "#50645d",
  font: "Original",
  radius: 12,
  layout: "Normal",
  dark: false,
  outline: false,
  sections: ["how", "modes", "faq"],
};
export function colorsOk(p: Policy) {
  function lum(c: string) {
    const [r, g, b] = [1, 3, 5]
      .map((i) => parseInt(c.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return r * 0.2126 + g * 0.7152 + b * 0.0722 + 0.05;
  }
  return (
    [p.ink, p.secondary].every((t) =>
      [p.paper, "#ffffff"].every((b) => lum(b) / lum(t) >= 4.5),
    ) && lum(p.accent) / lum(p.ink) >= 4.5
  );
}
