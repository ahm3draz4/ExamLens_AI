// Advisory checks only. The trained label and original confidence remain visible.
export function safeguards(reference: string, answer: string) {
  const flags: string[] = [],
    hints: string[] = [];
  const words = (s: string) => s.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  const actual = new Set(words(answer));
  const missing = [
    ...new Set(
      words(reference).filter(
        (w) =>
          w.length > 4 &&
          !actual.has(w) &&
          ![
            "which",
            "their",
            "there",
            "these",
            "where",
            "about",
            "using",
            "other",
          ].includes(w),
      ),
    ),
  ].slice(0, 5);
  if (missing.length)
    hints.push(
      "Check coverage of these reference terms or equivalent wording: " +
        missing.join(", ") +
        ".",
    );
  const quantity =
    /^\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)\s*([a-zA-ZµΩ°%²³/]*?)\s*$/;
  const r = reference.match(quantity),
    a = answer.match(quantity);
  if (r) {
    if (!a) flags.push("Check final value and notation.");
    else {
      if (!Number.isFinite(+r[1]) || !Number.isFinite(+a[1]) || +r[1] !== +a[1])
        flags.push("Numeric values differ. Check rounding and conversion.");
      if (r[2] !== a[2])
        flags.push("Units differ or are missing. Verify any conversion.");
      if (!flags.length) hints.push("Exact numeric and unit match.");
    }
  }
  const compact = (x: string) =>
    x.replace(/\s/g, "").replace(/×/g, "*").replace(/÷/g, "/");
  if (reference.includes("=") && compact(reference) !== compact(answer))
    flags.push("Formula differs. Verify algebraic equivalence and units.");
  const neg = (s: string) =>
    /\b(no|never|not|without|cannot)\b|n’t|n't/i.test(s);
  if (
    neg(reference) !== neg(answer) &&
    words(reference).filter((w) => actual.has(w)).length >= 3
  )
    flags.push("Possible reversed meaning. Check negation.");
  return { review: !!flags.length, advice: [...flags, ...hints].join(" ") };
}
