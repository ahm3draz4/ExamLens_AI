"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
export function Visit() {
  const page = usePathname();
  useEffect(() => {
    if (
      navigator.doNotTrack === "1" ||
      !/^\/[a-z-]{0,30}$/.test(page) ||
      page === "/owner"
    )
      return;
    const timer = setTimeout(() => {
      try {
        const session =
          sessionStorage.getItem("el-session") || crypto.randomUUID();
        sessionStorage.setItem("el-session", session);
        const device = innerWidth < 760 ? "small" : "large";
        const source = !document.referrer
          ? "direct"
          : new URL(document.referrer).origin === location.origin
            ? "internal"
            : "external";
        void fetch("/api/visit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ page, session, device, source }),
          keepalive: true,
        }).catch(() => {});
      } catch {}
    }, 400);
    return () => clearTimeout(timer);
  }, [page]);
  return null;
}
