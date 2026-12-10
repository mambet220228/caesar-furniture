"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { trackAnalytics } from "@/lib/analytics-client";

export function AnalyticsTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin") || pathname.startsWith("/api/")) return;
    trackAnalytics("page_view", { path: pathname });

    let activeSince = document.visibilityState === "visible" ? performance.now() : 0;
    let activeMs = 0;
    let reported = false;

    const settle = () => {
      if (activeSince) {
        activeMs += performance.now() - activeSince;
        activeSince = 0;
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") settle();
      else if (!activeSince) activeSince = performance.now();
    };
    const report = () => {
      if (reported) return;
      reported = true;
      settle();
      const durationMs = Math.min(30 * 60 * 1000, Math.max(0, Math.round(activeMs)));
      if (durationMs >= 1000) trackAnalytics("page_time", { path: pathname, durationMs });
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", report);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", report);
      report();
    };
  }, [pathname]);

  return null;
}
