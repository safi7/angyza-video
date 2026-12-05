import assert from "node:assert/strict";
import { test } from "node:test";
import { produce } from "immer";
import { layersAt } from "../src/engine/evaluate.ts";
import {
  addMediaToTimeline,
  clipEnd,
  createProject,
  deleteClips,
  detachAudio,
  duplicateClips,
  loopClip,
  mainTrack,
  moveClip,
  projectDuration,
  SECOND,
  splitAt,
  trimEnd,
  trimStart,
} from "../src/engine/timeline.ts";
import type { MediaItem, Project } from "../src/engine/types.ts";

function media(id: string, kind: MediaItem["kind"], seconds: number): MediaItem {
  return { id, kind, name: id, mime: "", size: 1, duration: seconds * SECOND, width: 1920, height: 1080, rotation: 0, hasVideo: kind !== "audio", hasAudio: kind !== "image", storeKey: id, addedAt: 0 };
}

function setup() {
  const p: Project = createProject({ width: 1920, height: 1080, fps: 30, ratioId: "16:9", background: { kind: "color", color: "black" } });
  const a = media("a", "video", 10);
  const b = media("b", "video", 4);
  p.media.push(a, b);
  return { p, a, b };
}

test("media appends one after another on the main track", () => {
  const { p, a, b } = setup();
  const c1 = addMediaToTimeline(p, a);
  const c2 = addMediaToTimeline(p, b);
  assert.equal(c1.trackId, mainTrack(p).id);
  assert.equal(c2.start, 10 * SECOND);
  assert.equal(projectDuration(p), 14 * SECOND);
});

test("split keeps source times exact", () => {
  const { p, a } = setup();
  const c = addMediaToTimeline(p, a);
  const [rightId] = splitAt(p, 3 * SECOND);
  const right = p.clips.find((x) => x.id === rightId)!;
  assert.equal(c.duration, 3 * SECOND);
  assert.equal(right.start, 3 * SECOND);
  assert.equal(right.type === "media" && right.in, 3 * SECOND);
  assert.equal(clipEnd(right), 10 * SECOND);
});

test("split, duplicate, detach and loop work on editor drafts (Immer)", () => {
  // The editor runs every edit inside Immer's produce, where clips are proxies that structuredClone refuses.
  const { p, a } = setup();
  const c = addMediaToTimeline(p, a);
  let next = produce(p, (d) => void splitAt(d as Project, 3 * SECOND));
  assert.equal(next.clips.length, 2);
  next = produce(next, (d) => void duplicateClips(d as Project, [c.id]));
  assert.equal(next.clips.length, 3);
  next = produce(next, (d) => void detachAudio(d as Project, c.id));
  assert.equal(next.clips.length, 4);
  next = produce(next, (d) => void loopClip(d as Project, c.id, 2));
  assert.equal(next.clips.length, 5);
});

test("trim start moves the source in-point and can't go before 0", () => {
  const { p, a } = setup();
  const c = addMediaToTimeline(p, a);
  trimStart(p, c.id, 2 * SECOND);
  assert.equal(c.start, 2 * SECOND);
  assert.equal(c.in, 2 * SECOND);
  trimStart(p, c.id, -5 * SECOND);
  assert.equal(c.start, 0);
  assert.equal(c.in, 0);
});

test("trim end can't run past the media", () => {
  const { p, a } = setup();
  const c = addMediaToTimeline(p, a);
  trimEnd(p, c.id, 4 * SECOND);
  assert.equal(c.duration, 4 * SECOND);
  trimEnd(p, c.id, 50 * SECOND);
  assert.equal(c.duration, 10 * SECOND);
});

test("speed changes how much source a clip can show", () => {
  const { p, a } = setup();
  const c = addMediaToTimeline(p, a);
  c.speed = 2;
  c.duration = 5 * SECOND;
  trimEnd(p, c.id, 9 * SECOND);
  assert.equal(c.duration, 5 * SECOND);
});

test("ripple delete closes the gap", () => {
  const { p, a, b } = setup();
  const c1 = addMediaToTimeline(p, a);
  const c2 = addMediaToTimeline(p, b);
  deleteClips(p, [c1.id], true);
  assert.equal(p.clips.find((c) => c.id === c2.id)!.start, 0);
});

test("move refuses overlaps", () => {
  const { p, a, b } = setup();
  addMediaToTimeline(p, a);
  const c2 = addMediaToTimeline(p, b);
  assert.equal(moveClip(p, c2.id, 5 * SECOND), false);
  assert.equal(moveClip(p, c2.id, 12 * SECOND), true);
});

test("duplicate places copies after the originals", () => {
  const { p, b } = setup();
  const c = addMediaToTimeline(p, b);
  const [copyId] = duplicateClips(p, [c.id]);
  const copy = p.clips.find((x) => x.id === copyId)!;
  assert.equal(copy.start, 4 * SECOND);
  assert.equal(copy.trackId, c.trackId);
});

test("detach audio makes an audio clip and silences the video", () => {
  const { p, a } = setup();
  const c = addMediaToTimeline(p, a);
  const audio = detachAudio(p, c.id)!;
  assert.ok(audio);
  assert.equal(c.audioMuted, true);
  assert.equal(p.tracks.find((t) => t.id === audio.trackId)!.kind, "audio");
});

test("transition layers blend the two clips around the cut", () => {
  const { p, a, b } = setup();
  addMediaToTimeline(p, a);
  const c2 = addMediaToTimeline(p, b);
  c2.transitionIn = { type: "dissolve", duration: SECOND, direction: "left" };
  const mid = layersAt(p, 10 * SECOND);
  assert.equal(mid.length, 1);
  assert.equal(mid[0]!.kind, "transition");
  assert.ok(mid[0]!.kind === "transition" && Math.abs(mid[0]!.progress - 0.5) < 1e-9);
  const before = layersAt(p, 9 * SECOND);
  assert.equal(before[0]!.kind, "clip");
});
