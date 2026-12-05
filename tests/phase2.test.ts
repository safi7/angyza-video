import assert from "node:assert/strict";
import { test } from "node:test";
import { activeWord, cuesOf, importCues, mergeCaptionWithNext, parseSubtitles, splitCaption, toSrt, toVtt, wordsOf } from "../src/engine/captions.ts";
import { layersAt } from "../src/engine/evaluate.ts";
import { ease, resolveClip, setKeyframe, valueAt } from "../src/engine/keyframes.ts";
import { migrate } from "../src/engine/migrate.ts";
import { matchMedia, parseProjectFile, serialiseProject } from "../src/engine/project-file.ts";
import { applySpeedCurve, curveMean, localForSource, sourceOffset } from "../src/engine/speed.ts";
import {
  addMarker,
  addMediaToTimeline,
  adjacentMarker,
  applyLayout,
  clipEnd,
  createProject,
  groupClips,
  insertFreeze,
  loopClip,
  moveClips,
  replaceMedia,
  rippleTrimEnd,
  rollEdit,
  SECOND,
  slideClip,
  slipClip,
  splitAt,
  trimStart,
  withGroups,
} from "../src/engine/timeline.ts";
import type { MediaClip, MediaItem, Project } from "../src/engine/types.ts";

function media(id: string, kind: MediaItem["kind"], seconds: number, w = 1920, h = 1080): MediaItem {
  return { id, kind, name: `${id}.mp4`, mime: "", size: 100 + id.length, duration: seconds * SECOND, width: w, height: h, rotation: 0, hasVideo: kind !== "audio", hasAudio: kind !== "image", storeKey: id, addedAt: 0 };
}

function setup(): { p: Project; a: MediaItem; b: MediaItem } {
  const p = createProject({ width: 1080, height: 1920, fps: 60, ratioId: "9:16", background: { kind: "color", color: "black" } });
  const a = media("a", "video", 10);
  const b = media("b", "video", 6);
  p.media.push(a, b);
  return { p, a, b };
}

const near = (a: number, b: number, eps = 1) => assert.ok(Math.abs(a - b) <= eps, `${a} ≉ ${b}`);

test("easing curves start at 0 and end at 1", () => {
  for (const e of ["linear", "in", "out", "in-out", "back", "bounce", "elastic"] as const) {
    near(ease(e, 0), 0, 1e-9);
    near(ease(e, 1), 1, 1e-9);
  }
  near(ease({ bezier: [0.25, 0.1, 0.25, 1] }, 0.5), 0.8024, 0.01);
  assert.equal(ease("hold", 0.99), 0);
});

test("keyframes interpolate and hold outside the keys", () => {
  const keys = [
    { t: 0, v: 1, ease: "linear" as const },
    { t: SECOND, v: 2, ease: "linear" as const },
  ];
  assert.equal(valueAt(keys, -5), 1);
  near(valueAt(keys, SECOND / 2), 1.5, 1e-9);
  assert.equal(valueAt(keys, 5 * SECOND), 2);
});

test("a keyframed zoom changes the layer scale over time", () => {
  const { p, a } = setup();
  const c = addMediaToTimeline(p, a);
  setKeyframe(c, "scale", 0, 1, "linear");
  setKeyframe(c, "scale", 2 * SECOND, 2, "linear");
  const at = (t: number) => {
    const l = layersAt(p, t)[0]!;
    return l.kind === "clip" ? l.state.scale : NaN;
  };
  near(at(0), 1, 1e-9);
  near(at(SECOND), 1.5, 1e-9);
  near(at(3 * SECOND), 2, 1e-9);
  // The stored clip is unchanged.
  assert.equal(c.transform.scale, 1);
  assert.equal(resolveClip(c, SECOND).transform.scale, 1.5);
});

test("split keeps keyframed values continuous", () => {
  const { p, a } = setup();
  const c = addMediaToTimeline(p, a);
  setKeyframe(c, "opacity", 0, 0, "linear");
  setKeyframe(c, "opacity", 4 * SECOND, 1, "linear");
  const [rightId] = splitAt(p, 2 * SECOND);
  const right = p.clips.find((x) => x.id === rightId)!;
  near(resolveClip(c, 2 * SECOND).transform.opacity, 0.5, 1e-9);
  near(resolveClip(right, 0).transform.opacity, 0.5, 1e-9);
  near(resolveClip(right, 2 * SECOND).transform.opacity, 1, 1e-9);
});

test("trimming the start keeps keys on the same source moment", () => {
  const { p, a } = setup();
  const c = addMediaToTimeline(p, a);
  setKeyframe(c, "x", 3 * SECOND, 0.2, "linear");
  trimStart(p, c.id, SECOND);
  assert.equal(c.keyframes.x![0]!.t, 2 * SECOND);
});

test("speed curves keep the source range and invert", () => {
  const { p, a } = setup();
  const c = addMediaToTimeline(p, a) as MediaClip;
  applySpeedCurve(c, [
    { u: 0, v: 2 },
    { u: 0.5, v: 0.5 },
    { u: 1, v: 2 },
  ]);
  near(curveMean(c.speedCurve!), 1.25, 1e-9);
  near(c.speed, 1.25, 1e-9);
  near(c.duration, 8 * SECOND, 1);
  near(sourceOffset(c, c.duration), 10 * SECOND, 2);
  const s = sourceOffset(c, 3 * SECOND);
  near(localForSource(c, s), 3 * SECOND, 5);
});

test("splitting a ramped clip keeps every source frame in place", () => {
  const { p, a } = setup();
  const c = addMediaToTimeline(p, a) as MediaClip;
  applySpeedCurve(c, [
    { u: 0, v: 3 },
    { u: 1, v: 0.5 },
  ]);
  const before = c.in + sourceOffset(c, 5 * SECOND);
  const end = c.in + sourceOffset(c, c.duration);
  const [rid] = splitAt(p, 3 * SECOND);
  const right = p.clips.find((x) => x.id === rid) as MediaClip;
  near(right.in + sourceOffset(right, 2 * SECOND), before, 50);
  near(right.in + sourceOffset(right, right.duration), end, 50);
});

test("ripple trim moves the clips after it", () => {
  const { p, a, b } = setup();
  const c1 = addMediaToTimeline(p, a);
  const c2 = addMediaToTimeline(p, b);
  rippleTrimEnd(p, c1.id, 7 * SECOND);
  assert.equal(c1.duration, 7 * SECOND);
  assert.equal(c2.start, 7 * SECOND);
});

test("roll moves the cut, slip moves the source, slide moves between neighbours", () => {
  const { p, a, b } = setup();
  const c1 = addMediaToTimeline(p, a) as MediaClip; // 0-10 s
  const c2 = addMediaToTimeline(p, b) as MediaClip; // 10-16 s
  c2.in = 2 * SECOND;
  c2.duration = 4 * SECOND; // 10-14 s, source 2-6 s
  rollEdit(p, c1.id, 8 * SECOND);
  assert.equal(c1.duration, 8 * SECOND);
  assert.equal(c2.start, 8 * SECOND);
  assert.equal(c2.in, 0);
  assert.equal(clipEnd(c2), 14 * SECOND);
  // Nothing more to show: slip stays inside the file.
  slipClip(p, c2.id, SECOND);
  assert.equal(c2.in, 0);
  const c3 = addMediaToTimeline(p, b) as MediaClip; // 14-20 s
  c3.in = 2 * SECOND;
  c3.duration = 4 * SECOND; // 14-18 s
  slideClip(p, c2.id, -SECOND);
  assert.equal(c2.start, 7 * SECOND);
  assert.equal(clipEnd(c1), 7 * SECOND);
  assert.equal(c3.start, 13 * SECOND);
  assert.equal(c3.in, SECOND);
  assert.equal(clipEnd(c3), 18 * SECOND);
});

test("loop repeats a clip and pushes later clips", () => {
  const { p, a, b } = setup();
  const c1 = addMediaToTimeline(p, b);
  const c2 = addMediaToTimeline(p, a);
  const made = loopClip(p, c1.id, 3);
  assert.equal(made.length, 2);
  assert.equal(c2.start, 18 * SECOND);
});

test("freeze frame inserts a still and moves the rest", () => {
  const { p, a } = setup();
  const c = addMediaToTimeline(p, a);
  const still = media("s", "image", 0);
  p.media.push(still);
  const img = insertFreeze(p, c.id, 4 * SECOND, still, 2 * SECOND)!;
  assert.equal(img.start, 4 * SECOND);
  const right = p.clips.find((x) => x.type === "media" && x.mediaId === "a" && x.id !== c.id)!;
  assert.equal(right.start, 6 * SECOND);
  assert.equal(c.duration, 4 * SECOND);
});

test("split screen crops each clip to its pane", () => {
  const { p, a, b } = setup();
  const c1 = addMediaToTimeline(p, a) as MediaClip;
  const c2 = addMediaToTimeline(p, b, { start: 0 }) as MediaClip;
  assert.equal(applyLayout(p, [c1.id, c2.id], "split-2-stack"), 2);
  // 16:9 clips into 1080x960 panes: keep 1080/960 / (16/9) of the width.
  near(c1.crop.left, (1 - 1080 / 960 / (16 / 9)) / 2, 1e-9);
  near(c1.transform.y, 0.25, 1e-9);
  near(c2.transform.y, 0.75, 1e-9);
});

test("groups move together", () => {
  const { p, a, b } = setup();
  const c1 = addMediaToTimeline(p, a);
  const c2 = addMediaToTimeline(p, b, { start: 0 });
  groupClips(p, [c1.id, c2.id]);
  const ids = withGroups(p, [c1.id]);
  assert.deepEqual([...ids].sort(), [c1.id, c2.id].sort());
  assert.ok(moveClips(p, ids, SECOND));
  assert.equal(c2.start, SECOND);
});

test("markers sort and jump", () => {
  const { p } = setup();
  addMarker(p, 5 * SECOND);
  addMarker(p, 2 * SECOND);
  assert.equal(adjacentMarker(p, 3 * SECOND, 1), 5 * SECOND);
  assert.equal(adjacentMarker(p, 3 * SECOND, -1), 2 * SECOND);
});

test("replace keeps edits and clamps to the new file", () => {
  const { p, a, b } = setup();
  const c = addMediaToTimeline(p, a) as MediaClip;
  c.transform.scale = 1.4;
  assert.ok(replaceMedia(p, c.id, b));
  assert.equal(c.mediaId, "b");
  assert.equal(c.duration, 6 * SECOND);
  assert.equal(c.transform.scale, 1.4);
});

test("SRT export re-imports with identical timings", () => {
  const srt = "1\n00:00:01,000 --> 00:00:02,345\nHello there\n\n2\n00:00:02,500 --> 00:00:04,010\nSecond <i>line</i>\nwith two rows\n";
  const { p } = setup();
  importCues(p, parseSubtitles(srt));
  const out = toSrt(cuesOf(p));
  const again = parseSubtitles(out);
  assert.deepEqual(again, parseSubtitles(srt));
  assert.equal(toSrt(again), out);
  assert.equal(again[1]!.text, "Second line\nwith two rows");
  const vtt = toVtt(again);
  assert.deepEqual(parseSubtitles(vtt), again);
});

test("caption words, split and merge", () => {
  const { p } = setup();
  importCues(p, [{ start: 0, end: 2 * SECOND, text: "one two three four" }]);
  const line = p.clips.find((c) => c.type === "caption")!;
  assert.equal(line.type, "caption");
  if (line.type !== "caption") return;
  const words = wordsOf(line);
  assert.equal(words.length, 4);
  assert.equal(activeWord(words, 0), 0);
  assert.equal(activeWord(words, 2 * SECOND - 1), 3);
  const right = splitCaption(p, line.id, SECOND)!;
  assert.ok(right);
  // Words are timed by length, so "three" starts before 1 s and stays on the left.
  assert.equal(line.text, "one two three");
  assert.equal(right.text, "four");
  assert.ok(mergeCaptionWithNext(p, line.id));
  assert.equal(line.text, "one two three four");
  assert.equal(line.duration, 2 * SECOND);
});

test("version 1 projects upgrade", () => {
  const old = {
    schemaVersion: 1,
    id: "p1",
    title: "Old",
    createdAt: 0,
    updatedAt: 0,
    settings: { width: 1920, height: 1080, fps: 30, ratioId: "16:9", background: { kind: "color", color: "black" } },
    media: [],
    tracks: [{ id: "t1", kind: "visual", muted: false, hidden: false }],
    clips: [{ id: "c1", type: "text", trackId: "t1", start: 0, duration: SECOND, transform: { x: 0.5, y: 0.5, scale: 1, rotation: 0, opacity: 1 }, animation: { in: "none", inDuration: 1, out: "none", outDuration: 1, loop: "none" }, transitionIn: null, text: "Hi", style: { font: "Inter", size: 96 } }],
  } as unknown as Project;
  const p = migrate(old);
  assert.equal(p.schemaVersion, 2);
  assert.deepEqual(p.markers, []);
  assert.equal(p.tracks[0]!.locked, false);
  const c = p.clips[0]!;
  assert.deepEqual(c.keyframes, {});
  assert.equal(c.type === "text" && c.style.curve, 0);
});

test("project files round-trip and get a new id", () => {
  const { p, a } = setup();
  addMediaToTimeline(p, a);
  const back = parseProjectFile(serialiseProject(p), "p_new");
  assert.equal(back.id, "p_new");
  assert.equal(back.clips.length, 1);
  assert.throws(() => parseProjectFile("{\"format\":\"other\"}", "x"));
  assert.equal(matchMedia(p.media, { name: "a.mp4", size: a.size })?.id, "a");
});

test("every template places grouped clips that render", async () => {
  const { applyTemplate, TEMPLATE_IDS } = await import("../src/engine/templates.ts");
  for (const id of TEMPLATE_IDS) {
    const { p } = setup();
    const ids = applyTemplate(p, id, SECOND, { title: "T", subtitle: "S", extra: "E", button: "B" }, { accent: "orange", dark: "black", light: "white", highlight: "gold" });
    assert.ok(ids.length >= 2, id);
    const groups = new Set(p.clips.filter((c) => ids.includes(c.id)).map((c) => c.groupId));
    assert.equal(groups.size, 1, id);
    assert.ok(layersAt(p, 3 * SECOND).length >= 1, id);
  }
});

test("LUT files parse with red changing fastest", async () => {
  const { parseCube } = await import("../src/engine/media/lut.ts");
  const lines = ["TITLE \"Test\"", "LUT_3D_SIZE 2"];
  for (let b = 0; b < 2; b++) for (let g = 0; g < 2; g++) for (let r = 0; r < 2; r++) lines.push(`${r} ${g} ${b}`);
  const lut = parseCube(lines.join("\n"));
  assert.equal(lut.size, 2);
  assert.deepEqual([...lut.data.slice(4, 8)], [255, 0, 0, 255]);
  assert.throws(() => parseCube("LUT_3D_SIZE 2\n0 0 0"));
});

test("loudness meter reads a full-scale sine near -3 LUFS", async () => {
  const { LoudnessMeter, normaliseGain } = await import("../src/engine/audio/dsp.ts");
  const rate = 48_000;
  const m = new LoudnessMeter(rate);
  const n = rate * 3;
  const l = new Float32Array(n);
  for (let i = 0; i < n; i++) l[i] = Math.sin((2 * Math.PI * 1000 * i) / rate);
  m.add(l, l);
  const lufs = m.lufs();
  // A 1 kHz full-scale sine on both channels measures about 0 LUFS (+3 dB for two channels, -3 dB RMS).
  assert.ok(lufs > -2 && lufs < 2, String(lufs));
  near(normaliseGain(lufs, -14), -14 - lufs, 1e-9);
});
