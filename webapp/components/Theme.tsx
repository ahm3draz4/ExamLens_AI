import type { CSSProperties, ReactNode } from "react";
import type { Policy } from "../lib/policy";
export function Theme({
  policy: p,
  children,
}: {
  policy: Policy;
  children: ReactNode;
}) {
  const style = {
    "--ink": p.ink,
    "--paper": p.paper,
    "--accent": p.accent,
    "--muted": p.secondary,
    "--radius": p.radius + "px",
    fontFamily:
      p.font === "Sans"
        ? "Arial,sans-serif"
        : p.font === "Serif"
          ? "Georgia,serif"
          : undefined,
  } as CSSProperties;
  return (
    <div
      className={
        "themed " +
        (p.dark ? "night " : "") +
        (p.outline ? "outlined " : "") +
        p.layout
      }
      style={style}
    >
      {children}
    </div>
  );
}
