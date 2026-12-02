"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** Reports one view per page per browser session to /api/view (shown on /admin), with the referring site's
 *  host. No cookies and no personal data: the server only keeps a daily-rotating anonymous visitor id. */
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
    // Where the visit came from: another site's host only (internal navigation keeps the first referrer).
    let ref = "";
    try {
      const r = document.referrer ? new URL(document.referrer) : null;
      if (r && r.host !== location.host) ref = r.hostname.replace(/^www\./, "");
    } catch {
      // ignore malformed referrers
    }
    const body = JSON.stringify({ path, ref });
    const sent = navigator.sendBeacon?.("/api/view/", new Blob([body], { type: "application/json" }));
    if (!sent) fetch("/api/view/", { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } }).catch(() => {});
  }, [pathname]);
  return null;
}
