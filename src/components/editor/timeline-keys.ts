"use client";

/**
 * Keyboard editing on a focused timeline clip (Tab reaches the timeline; one clip is the tab stop).
 * Arrows move focus between clips by where they sit on screen, so it follows the track order the user sees.
 * Comma / period nudge, Q / W trim to the playhead, Enter jumps to the clip. Other keys fall through to the
 * editor shortcuts (S split, Delete, Ctrl+C ...).
 */
import type { KeyboardEvent as RKeyboardEvent } from "react";
import { nudgeSelected, removeSelected, seek, trimSelectedToPlayhead } from "@/editor/actions";
import { useEditor } from "@/editor/store";
import type { Clip } from "@/engine/types";

const ATTR = "data-clip-id";

function clipEls(from: HTMLElement) {
  const root = from.closest("[data-timeline]") ?? document;
  return [...root.querySelectorAll<HTMLElement>(`[${ATTR}]`)];
}

/** The clip next to `el` in a direction, by on-screen position. */
export function neighbourClip(el: HTMLElement, dir: "left" | "right" | "up" | "down") {
  const r = el.getBoundingClientRect();
  const cy = r.top + r.height / 2;
  const cx = r.left + r.width / 2;
  let best: HTMLElement | null = null;
  let bestScore = Infinity;
  for (const o of clipEls(el)) {
    if (o === el) continue;
    const q = o.getBoundingClientRect();
    const oy = q.top + q.height / 2;
    const ox = q.left + q.width / 2;
    const sameRow = Math.abs(oy - cy) < r.height / 2;
    let score = Infinity;
    if (dir === "left" && sameRow && q.left < r.left) score = r.left - q.left;
    if (dir === "right" && sameRow && q.left > r.left) score = q.left - r.left;
    if (dir === "up" && oy < cy - 4) score = (cy - oy) * 1000 + Math.abs(ox - cx);
    if (dir === "down" && oy > cy + 4) score = (oy - cy) * 1000 + Math.abs(ox - cx);
    if (score < bestScore) {
      bestScore = score;
      best = o;
    }
  }
  return best;
}

function focusClip(el: HTMLElement | null) {
  if (!el) return;
  el.focus({ focusVisible: true } as FocusOptions);
  el.scrollIntoView({ block: "nearest", inline: "nearest" });
  const id = el.getAttribute(ATTR);
  if (id) useEditor.getState().select([id]);
}

export function onClipKeyDown(e: RKeyboardEvent<HTMLElement>, clip: Clip) {
  if (e.metaKey || e.ctrlKey) return;
  const el = e.currentTarget;
  const stop = () => (e.preventDefault(), e.stopPropagation());
  const fps = useEditor.getState().project?.settings.fps ?? 30;
  const k = e.key;
  const arrows: Record<string, "left" | "right" | "up" | "down"> = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };
  // Arrows only move between clips when the clip was reached by keyboard; after a click they keep stepping frames.
  if (arrows[k] && !e.altKey && !e.shiftKey && el.matches(":focus-visible")) {
    const next = neighbourClip(el, arrows[k]);
    if (next || k === "ArrowLeft" || k === "ArrowRight") stop();
    return focusClip(next);
  }
  if (k === "," || k === "<") return stop(), void nudgeSelected(-(e.shiftKey ? fps : 1));
  if (k === "." || k === ">") return stop(), void nudgeSelected(e.shiftKey ? fps : 1);
  if (k === "q" || k === "Q") return stop(), void trimSelectedToPlayhead("start");
  if (k === "w" || k === "W") return stop(), void trimSelectedToPlayhead("end");
  if (k === "Enter") return stop(), seek(clip.start);
  if (k === "Delete" || k === "Backspace") {
    stop();
    const next = neighbourClip(el, "right") ?? neighbourClip(el, "left") ?? neighbourClip(el, "up") ?? neighbourClip(el, "down");
    const nextId = next?.getAttribute(ATTR);
    removeSelected(e.shiftKey);
    requestAnimationFrame(() => {
      const target = nextId ? document.querySelector<HTMLElement>(`[${ATTR}="${nextId}"]`) : null;
      if (target) focusClip(target);
      else document.querySelector<HTMLElement>("[data-timeline]")?.focus();
    });
  }
}

/** The clip that takes Tab focus: the first selected one, else the earliest clip on the top track. */
export function tabStopId(clips: Clip[], trackOrder: string[], selection: string[]) {
  if (selection.length && clips.some((c) => c.id === selection[0])) return selection[0];
  let best: Clip | undefined;
  for (const c of clips) {
    if (!best) best = c;
    const a = trackOrder.indexOf(c.trackId);
    const b = trackOrder.indexOf(best.trackId);
    if (a < b || (a === b && c.start < best.start)) best = c;
  }
  return best?.id;
}
