"use client";

/**
 * Parts of the editor that aren't needed to start editing load on first use (smaller first download), and are
 * fetched quietly once the editor is idle so they still open at once.
 */
import dynamic from "next/dynamic";

const load = {
  exportDialog: () => import("./export-dialog"),
  smartTools: () => import("./smart-tools"),
  gradeTools: () => import("./grade-tools"),
  autoCaptions: () => import("./auto-captions-panel"),
  library: () => import("./library-panel"),
  voice: () => import("./voice-panel"),
  stock: () => import("./stock-panel"),
};

export const ExportDialog = dynamic(() => load.exportDialog().then((m) => m.ExportDialog), { ssr: false });
export const SmartSection = dynamic(() => load.smartTools().then((m) => m.SmartSection), { ssr: false });
export const GradeSection = dynamic(() => load.gradeTools().then((m) => m.GradeSection), { ssr: false });
export const BezierEditor = dynamic(() => load.gradeTools().then((m) => m.BezierEditor), { ssr: false });
export const AutoCaptions = dynamic(() => load.autoCaptions().then((m) => m.AutoCaptions), { ssr: false });
export const VoiceFromText = dynamic(() => load.voice().then((m) => m.VoiceFromText), { ssr: false });
export const StockSounds = dynamic(() => load.stock().then((m) => m.StockSounds), { ssr: false });
export const LibraryPanel = dynamic(() => load.library().then((m) => m.LibraryPanel), { ssr: false });

/** Fetch the lazy parts in the background (call once the editor is on screen). */
export function preloadEditorParts() {
  const run = () => Object.values(load).forEach((f) => void f().catch(() => undefined));
  if ("requestIdleCallback" in window) window.requestIdleCallback(run, { timeout: 4000 });
  else setTimeout(run, 2000);
}
