/**
 * Upgrade project documents from older schema versions. Every loader (IndexedDB, .avproj files) calls `migrate`.
 * Missing fields get their defaults, so old projects open unchanged. Pure, unit-tested. Relative imports only.
 */
import { DEFAULT_ADJUST, DEFAULT_ANIMATION, DEFAULT_AUDIO_FX, DEFAULT_TEXT_ANIM, DEFAULT_TEXT_STYLE } from "./presets.ts";
import type { Clip, Project } from "./types.ts";
import { SCHEMA_VERSION } from "./types.ts";

type Loose = Record<string, unknown>;

function fillClip(c: Clip) {
  const x = c as unknown as Loose;
  x.keyframes ??= {};
  x.effects ??= [];
  x.mask ??= null;
  x.blend ??= "normal";
  x.groupId ??= null;
  x.animation = { ...DEFAULT_ANIMATION, ...(x.animation as object) };
  x.transitionIn ??= null;
  if (c.type === "media") {
    c.speedCurve ??= null;
    c.keepPitch ??= false;
    c.audioFx = { ...DEFAULT_AUDIO_FX, ...c.audioFx };
    c.lut ??= null;
    c.chroma ??= null;
    c.reversed ??= null;
    c.adjust = { ...DEFAULT_ADJUST, ...c.adjust };
  } else if (c.type === "text") {
    c.style = { ...DEFAULT_TEXT_STYLE, ...c.style };
    c.textAnim = { ...DEFAULT_TEXT_ANIM, ...c.textAnim };
  } else if (c.type === "adjustment") {
    c.adjust = { ...DEFAULT_ADJUST, ...c.adjust };
  } else if (c.type === "caption") {
    c.words ??= null;
  }
}

/** Upgrade in place and return the project. Safe to call on a current project. */
export function migrate(p: Project): Project {
  const from = p.schemaVersion || 1;
  for (const m of p.media ?? []) m.rotation ??= 0;
  p.media ??= [];
  p.clips ??= [];
  p.tracks ??= [];
  if (from < 2 || !p.markers || !p.luts || !p.fonts) {
    p.markers ??= [];
    p.luts ??= [];
    p.fonts ??= [];
  }
  for (const t of p.tracks) {
    t.solo ??= false;
    t.locked ??= false;
  }
  for (const c of p.clips) fillClip(c);
  p.settings.limiter ??= true;
  p.schemaVersion = SCHEMA_VERSION;
  return p;
}
