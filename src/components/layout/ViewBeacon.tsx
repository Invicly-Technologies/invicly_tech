"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** Reports one view per page per browser session to /api/view (shown on /admin). No cookies, no personal data. */
export function ViewBeacon() {
  const pathname = usePathname();
  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin") || navigator.webdriver) return;
    const path = pathname.endsWith("/") ? pathname : `${pathname}/`;
    try {
      const key = `iv-viewed:${path}`;
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // Storage blocked: count the view anyway.
    }
    const body = JSON.stringify({ path });
    const sent = navigator.sendBeacon?.("/api/view/", new Blob([body], { type: "application/json" }));
    if (!sent) fetch("/api/view/", { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } }).catch(() => {});
  }, [pathname]);
  return null;
}
