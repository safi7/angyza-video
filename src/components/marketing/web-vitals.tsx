"use client";

import { useReportWebVitals } from "next/web-vitals";
import { deviceClass, trackVideo } from "@/lib/analytics";

/** Page type from the path (never the path itself): home, task, templates, template, projects. */
function pageType(path: string) {
  const p = path.replace(/^\/(ps|fa)(?=\/|$)/, "") || "/";
  if (p === "/") return "home";
  if (p === "/templates") return "templates";
  if (p.startsWith("/templates/")) return "template";
  if (p === "/projects") return "projects";
  return "task";
}

const sent = new Set<string>();

/** Core Web Vitals of the public pages to GA4 (PRD 12: "Good" on landing pages). One event per metric per page view. */
export function WebVitals() {
  useReportWebVitals((m) => {
    // Each metric once per page load (in dev, React runs effects twice, which registers the reporter twice).
    if (!["LCP", "INP", "CLS", "FCP", "TTFB"].includes(m.name) || sent.has(m.name)) return;
    sent.add(m.name);
    trackVideo("video_web_vital", {
      metric: m.name,
      metric_value: Math.round(m.name === "CLS" ? m.value * 1000 : m.value),
      rating: m.rating,
      page: pageType(window.location.pathname),
      device: deviceClass(),
    });
  });
  return null;
}
