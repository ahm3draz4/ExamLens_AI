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
    let stop = () => {};
    const timer = setTimeout(() => {
      try {
        const now = Date.now();
        const visitor =
          (Number(localStorage.getItem("el-until")) > now &&
            localStorage.getItem("el-visitor")) ||
          crypto.randomUUID();
        if (visitor !== localStorage.getItem("el-visitor")) {
          localStorage.setItem("el-visitor", visitor);
          localStorage.setItem("el-until", String(now + 90 * 86400000));
        }
        const session =
          (now - Number(sessionStorage.getItem("el-last")) < 1800000 &&
            sessionStorage.getItem("el-session")) ||
          crypto.randomUUID();
        sessionStorage.setItem("el-last", String(now));
        sessionStorage.setItem("el-session", session);
        const device = innerWidth < 760 ? "small" : "large";
        const source = !document.referrer
          ? "direct"
          : new URL(document.referrer).origin === location.origin
            ? "internal"
            : "external";
        const send = (duration?: number) =>
          void fetch("/api/visit", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              page,
              session,
              visitor,
              device,
              source,
              duration,
            }),
            keepalive: true,
          }).catch(() => {});
        send();
        let started = document.hidden ? 0 : Date.now();
        const flush = () => {
          if (started) {
            const elapsed = Date.now() - started;
            started = 0;
            if (elapsed >= 1000 && elapsed <= 1800000) send(elapsed);
          }
        };
        function visibility() {
          if (document.hidden) flush();
          else started = Date.now();
        }
        document.addEventListener("visibilitychange", visibility);
        stop = () => {
          document.removeEventListener("visibilitychange", visibility);
          flush();
        };
      } catch {}
    }, 400);
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [page]);
  return null;
}
