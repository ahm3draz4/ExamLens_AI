export const kinds = [
  "Multiple choice",
  "Short answer",
  "Long answer",
  "Conceptual",
  "Numerical",
  "Viva",
  "Definition",
  "Derivation",
];
export function cleanPages(pages: string[]) {
  const seen = new Set<string>();
  return pages.map((p) =>
    p
      .split(/\r?\n/)
      .map((l) => l.replace(/\s+/g, " ").trim())
      .filter((l) => {
        if (
          !l ||
          /^(?:page\s*)?\d+(?:\s*(?:of|\/)\s*\d+)?$|^copyright|^https?:\/\//i.test(
            l,
          )
        )
          return false;
        const key = l.toLowerCase();
        if (seen.has(key) && key.length > 35) return false;
        seen.add(key);
        return true;
      })
      .join("\n"),
  );
}
export function notes(pages: string[]) {
  let heading = "";
  const seen = new Set<string>();
  return pages.flatMap((text, i) => {
    const rows = text
      .split("\n")
      .map((x) => x.trim())
      .filter(Boolean);
    const facts: {
      chapter: string;
      concept: string;
      quote: string;
      page: number;
      definition: boolean;
      formula: boolean;
    }[] = [];
    let paragraph = "";
    function flush() {
      for (const quote of paragraph
        .trim()
        .split(/(?<=[.!?])\s+(?=[A-Z0-9])/)
        .map((x) => x.trim())) {
        if (
          quote.length < 12 ||
          quote.length > 1100 ||
          seen.has(quote.toLowerCase())
        )
          continue;
        const m = quote.match(
          /^(.{2,75}?)\s*(?:\s+(?:is defined as|refers to|means|is|are|denotes|describes)\s+|:\s+|\s+[–—]\s+)(.{5,})/i,
        );
        const formula = /[=±∑÷×²]/.test(quote);
        const concept = (
          m?.[1] ||
          (formula
            ? quote.split("=")[0]
            : quote.split(/\s+/).slice(0, 4).join(" "))
        )
          .trim()
          .slice(0, 75);
        if (!concept) continue;
        seen.add(quote.toLowerCase());
        facts.push({
          chapter: heading || "Page " + (i + 1),
          concept,
          quote,
          page: i + 1,
          definition: !!m,
          formula,
        });
      }
      paragraph = "";
    }
    for (const line of rows) {
      const l = line.replace(/^[•▪●-]\s*/, "");
      if (
        l.length <= 85 &&
        (/^(chapter|unit|lecture|section|lesson|module)\b/i.test(l) ||
          (!/[.:;?!＝=]$/.test(l) &&
            !/[=]/.test(l) &&
            l.split(/\s+/).length <= 6 &&
            /^[A-Z]/.test(l) &&
            !/(?:\bis\b|\bare\b|\bmeans\b|\brefers\b)/i.test(l) &&
            !paragraph))
      ) {
        flush();
        heading = l;
        continue;
      }
      if (/^[•▪●-]/.test(line) || /[:=]/.test(l)) flush();
      paragraph += " " + l;
      if (/[.!?]$/.test(l) || /[=:]/.test(l) || paragraph.length > 650) flush();
    }
    flush();
    return facts;
  });
}
