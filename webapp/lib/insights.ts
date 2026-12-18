import type { Entry } from "./control";
export function summarize(
  rows: Entry[],
  start: number,
  end: number,
  students: string[],
) {
  const selected = rows.filter((e) => e.time >= start && e.time < end);
  const hits = selected.filter((e) => e.target === "visit");
  const browsers = new Map<string, Set<string>>(),
    durations = new Map<string, number>();
  const active = new Set<string>(),
    users = new Set(students);
  const pages = new Map<string, number>(),
    features = new Map<string, number>(),
    sources = new Map<string, number>(),
    devices = new Map<string, number>();
  function add(m: Map<string, number>, k: string, n = 1) {
    m.set(k, (m.get(k) || 0) + n);
  }
  const trend = new Map<string, number>();
  for (let t = start; t < end; t += 86400000)
    trend.set(new Date(t).toISOString().slice(0, 10), 0);
  for (const e of selected) {
    if (e.target === "visit") {
      if (e.browser) {
        const sessions = browsers.get(e.browser) || new Set<string>();
        sessions.add(e.actor);
        browsers.set(e.browser, sessions);
      }
      add(pages, e.action);
      add(trend, new Date(e.time).toISOString().slice(0, 10));
      const [device, source] = e.result.split(" ");
      add(devices, device);
      add(sources, source || "unknown");
    }
    if (e.target === "duration" && e.ms) add(durations, e.actor, e.ms);
    if (e.target === "learning") {
      add(features, e.action, e.count ?? 1);
      if (users.has(e.actor)) active.add(e.actor);
    }
  }
  const converted = new Set(
    selected
      .filter((e) => e.target === "conversion" && browsers.has(e.actor))
      .map((e) => e.actor),
  );
  const visitors = hits.length && !browsers.size ? null : browsers.size;
  const ordered = (m: Map<string, number>) =>
    Array.from(m).sort((a, b) => b[1] - a[1]);
  return {
    views: hits.length,
    visitors,
    active: active.size,
    returning:
      visitors === null
        ? null
        : [...browsers.values()].filter((s) => s.size > 1).length,
    conversion: browsers.size ? (100 * converted.size) / browsers.size : null,
    seconds: durations.size
      ? [...durations.values()].reduce((a, b) => a + b, 0) /
        durations.size /
        1000
      : null,
    measured: durations.size,
    trend: [...trend],
    pages: ordered(pages),
    features: ordered(features),
    devices: ordered(devices),
    sources: ordered(sources),
    uploads: features.get("PDF upload") || 0,
    generated: features.get("Generated questions") || 0,
    practice: ["Viva", "Written", "Mock exam"].reduce(
      (a, k) => a + (features.get(k) || 0),
      0,
    ),
  };
}
