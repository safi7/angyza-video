# Phase 4 progress: launch, languages and polish

Phase 4 of [PLAN.md](PLAN.md) is done in slices. Each slice ends with real tests in Chrome (no unit-test work),
`npm run check`, `npm run build` and this file updated, so work can stop after any slice and pick up from **Next up**.
Public copy may only claim what is in the phase-1, phase-2 and phase-3 feature lists, plus
[phase-4-features.md](phase-4-features.md) (written as slices land).

**Next up:** nothing in code. Owner steps: [launch-checklist.md](launch-checklist.md).

| # | Slice | Status |
| --- | --- | --- |
| 1 | Performance: editor bundle split (panels, export, smart tools load when used), lazy model / wasm, time to interactive measured | Done |
| 2 | Accessibility: keyboard timeline (focus, move, trim, split by keys), focus rings, labels, contrast, reduced motion; axe on landing pages and editor | Done |
| 3 | Cross-browser: Chrome, Edge, Firefox, Safari (WebKit), Android-size Chrome; clear message and fallbacks for what a browser can't do | Done |
| 4 | Stabilization (motion estimated in a worker, smoothed, applied as a transform; ships only if it looks good) | Done |
| 5 | Motion tracking: pick a box, follow it, attach text / sticker / blur to it | Done |
| 6 | Text to speech voice over (in-browser model, Apache-2.0; English first; ships only if quality is good) | Done |
| 7 | Music and sound effects: a small set made for AngCut (no licence risk), Audio panel section | Done |
| 8 | Caption translation (in-browser, only if a small enough model with a clean licence works for en / ps / fa) | Not shipped (no model met the bar) |
| 9 | Languages: RTL editor chrome with LTR timeline, `hreflang` and alternates on every page, sitemap | Done |
| 10 | Analytics for every PRD 12 metric (events and params), GA4 / Looker setup written down | Done |
| 11 | Docs (one per feature), 2+ tutorials, hub home block and showcase, `phase-4-features.md`, licences | Done (showcase after deploy) |
| 12 | Launch: hub status beta to live, changelog "AngCut is out of beta", indexing checklist for the owner | Done (deploy is the owner's) |

Owner-only steps (can't be done from code): GA4 / Looker dashboard clicks, Search Console "request indexing",
real-device iPhone / Android checks, native ps / fa review.

## Log

Newest first.

### SEO pass for the Phase 4 features (done in code)

- 5 new task pages in `src/content/tasks-4.ts` (en / ps / fa, 15 URLs; the sitemap now has 174): stabilize video,
  text to speech video, motion tracking video, free music for videos, sound effects for video. Each opens the editor
  ready for the job (new editor modes; see the table in [phase-4-features.md](phase-4-features.md)) and has a longer
  how-to guide. Task pages may now have a `guide` (validated); WebApplication JSON-LD now has `featureList`.
- Old copy fixed: the add-music page's "no music library yet" FAQ now answers "yes, a small free set"; voice over,
  blur, slideshow, transitions, TikTok and face-blur pages link to the new pages and mention the new tools (new FAQs
  on voice over and blur video). The home page has a "Smart tools on your device" card, the music card mentions free
  music and voices, and there is a free music FAQ.
- Hub `content/tools/angcut.ts`: the 5 URLs in `landingPages` and `links`, keyword owners for the head terms (task
  pages) and for "how to" and AngCut-branded terms (hub docs and tutorials). The new docs and tutorials now target
  the "how to" terms so they don't compete with the task pages, and their Open buttons go to the new pages.
- IndexNow: key file `public/3c6d509e64ef943d0c3c7b07cac44a5d.txt` and `npm run indexnow` (Bing, Yandex and others;
  Bing also feeds ChatGPT and Copilot search). Run after every deploy; see the launch checklist.

### Slice 12: launch (done in code; deploying and indexing are the owner's)

- Hub: `status: "live"`; the home page's AngCut card reads the status (it said "Beta" no matter what). "AngCut is in
  beta" is removed from the tool page limits and FAQ (en / ps / fa) and from the docs (getting started, limits). The
  limits page's "Not in AngCut yet" list is now caption translation, Pashto / Dari voices and a large music library.
- Changelog: "AngCut is out of beta" (2026-12-06), listing the Phase 4 features.
- `docs/launch-checklist.md`: native review, a listening pass on the music, real-device checks, commits, deploy
  order (AngCut first, then the hub), the URLs to request indexing for in Search Console, and the after-deploy steps
  (GA4 setup, screenshots and showcase).
- **Bug found and fixed in the production test:** with the service worker active (every returning visitor), every
  web worker failed to start ("Missing worker bootstrap config"): voice from text, stabilize, auto captions, reverse
  and the other smart tools. Turbopack passes a worker its setup in the URL fragment, and a worker answered by a
  service worker takes its address from the response, which drops the fragment. `public/sw.js` now leaves worker
  script requests to the browser (the hashed files stay in the HTTP cache for offline use). Re-tested on the
  production build with an active service worker: voice from text (Whisper heard 6/6 words) and Stabilize both work.
  Earlier production checks hadn't caught this because they ran in a fresh browser, where the service worker isn't
  in control yet.
- `npm run check` and `npm run build` pass in both repos. (Locally, the production server answers 404 for Vercel's
  `/_vercel/insights` and `/_vercel/speed-insights` scripts; those only exist on Vercel.)

### Slice 11: docs, tutorials, hub (done; showcase waits for real screenshots)

- `docs/phase-4-features.md`: what Phase 4 ships, using the app's own labels, with what copy may and may not claim
  ("still coming later": caption translation, Pashto / Dari voices, a large music library, cloud media). Phase 3's
  "coming later" points to it; both AGENTS.md files now name phase 1-4 feature lists.
- Hub docs (angyza `content/docs/angcut/`):
  - New pages: `stabilize`, `motion-tracking` (Follow motion), `voice-from-text` and `music-and-sounds`.
  - Updated pages: keyboard shortcuts (a timeline-with-the-keyboard table), audio (points to the new sections),
    limits (the voice model is a 96 MB download; the other new tools need no download), privacy (the typed text never
    leaves the browser), and voice over and recording (recording now works in Firefox and Safari 17+).
- Two new tutorials: "Steady a shaky phone video and add music" (Stabilize, Follow motion blur, free music, fade,
  export) and "Make a product video with a voice from text" (script → voice, photos timed to it, auto captions,
  whoosh, music lowered under speech). Every UI label in them was checked against `en/editor.json`.
- Hub home block: AngCut's 3rd feature card (one of the 4 shown on the home page) is now "Crop, speed, steady and
  follow", and the audio card mentions the free music and sounds and voice from text, in en / ps / fa (ps / fa need
  the native review).
- Licences: `docs/licenses.md` lists Kokoro, CMUdict and the self-made music and sounds (done in slices 6-7).
- Showcase ("Real examples"): not added. The AGENTS rule is real outputs only, and video.angyza.com isn't deployed
  yet, so there are no real screenshots to use. After deploy: `npm run screenshots -- angcut`, then add the block.
- `npm run check` in angyza passes. The one lint warning is in `google-gis-button.tsx`, which this slice didn't touch.

### Slice 10: analytics for the PRD 12 metrics (done)

- Every PRD 12 metric now has data behind it:
  - Opens that import: `video_media_imported` has `first: true` on the first import of a page load (÷
    `video_editor_opened`).
  - Imports that export: `video_export_completed` has `first: true` too.
  - Export failure rate: `video_export_failed` ÷ `video_export_started` (already there).
  - Indexing: Search Console (owner).
  - Core Web Vitals: new `video_web_vital` from `src/components/marketing/web-vitals.tsx` (Next's
    `useReportWebVitals`) on every public page: LCP, INP, CLS, FCP, TTFB, with value, rating, page type (never the
    path) and device. Once per metric per page load.
  - Editor time to interactive: new `video_editor_ready`, with ms from the start of navigation to the project being
    open and painted, plus device.
  - 1080p export speed: `video_export_completed` now carries `resolution`, `device` and an exact `speed_ratio` (the
    bucket alone can't give a median).
- New allowed params: `metric`, `metric_value`, `rating`, `device`, `speed_ratio`, `first`. They're performance
  numbers and flags only, nothing personal.
- `docs/analytics-setup.md`: GTM variables, GA4 custom dimensions and metrics, the BigQuery link, a Looker Studio
  calculated field for each ratio, and BigQuery SQL for the P75 and P50 metrics. PRD 8 and the hub's analytics doc
  are updated.
- Tested in Chrome by reading `window.dataLayer`:
  - `/ps/trim-video` sent FCP, TTFB, LCP, INP and CLS, all "good", with page "task" and no path.
  - The editor sent `video_editor_ready` once (449 ms in dev).
  - Importing 2 files flagged only the first.
  - An MP4 export sent `speed_ratio` 3.26 at 720p.
  - A first version sent each vital twice in dev (React runs effects twice, which registered the reporter twice),
    so they're now deduplicated by metric name.

### Slice 9: languages (done, mostly checking)

- Automated check of every URL in `sitemap.xml` (159) plus the noindex editor and projects pages (164 in all):
  status 200, `<html lang>` (en, ps, fa-AF) and `dir` (ltr, rtl) right, a title, a self canonical, hreflang for en,
  ps, fa-AF and x-default on every indexable page, pointing at itself and reciprocal across the three languages. The
  sitemap carries the same alternates (636 links). All pass. (The home canonical is written without the trailing
  slash; search engines treat the root with and without it as one URL.)
- RTL editor in Chrome (`/fa/editor`): page is rtl, the timeline stays ltr with time running left to right, no
  sideways scroll, and the new Phase 4 panels (music and sounds, voice from text) mirror correctly.
- No code changes were needed.

### Slice 8: caption translation (not shipped)

The condition was "only if a small enough model with a clean licence works for en / ps / fa". None did:

- NLLB-200 distilled 600M: CC-BY-NC-4.0 (non-commercial), so ruled out without testing.
- Opus-MT (`Xenova/opus-mt-en-mul` and `mul-en`, CC-BY-4.0, about 110 MB each): tested with Transformers.js. Output for
  Persian, Dari and Pashto targets was broken English and French ("Welcome to my canal", "No forget to abonne").
  There's no dedicated en-fa or en-ps model in ONNX.
- M2M100 418M (MIT, 630 MB 8-bit): Persian was partly usable but changed meaning ("cook rice" → "eat rice", dropped
  "subscribe", and turned "Kabul" into "Tehran"). Pashto was broken (Persian words mixed in, "rice" → "beard"); Pashto
  to English was wrong ("We will tell you how to post the back").

Wrong captions in Pashto are worse than none, so this stays out. What users can do today: export captions as SRT,
translate them elsewhere and import the SRT back (both buttons exist in the Captions panel). Revisit when a small
open model handles Pashto well.

### Slice 7: music and sound effects (done)

- Audio panel → "Free music and sounds": 6 music tracks (Sunny Steps upbeat 118 BPM, Late Night lo-fi 80, Calm
  Waters calm 70, Big Moment cinematic 90, Clean Slate bright 104, Street Pulse hip-hop 90; 58-68 s each, intro /
  verse / break / fuller second half / outro with a fade) and 12 sound effects (whoosh, swish, pop, click, ding,
  chime, riser, impact, glitch, camera shutter, typing, success). Play previews 12 s of a track (or the whole effect);
  + renders it and adds it at the playhead as a WAV clip.
- "Made for AngCut" taken literally: everything is synthesised by our own code with Web Audio in an
  OfflineAudioContext (`src/engine/audio/stock.ts`): oscillator instruments, filtered noise drums, a generated
  reverb, seeded so each item is the same every time. No sample files are downloaded or stored in the repo, so there
  is no licence risk; users can use them anywhere without credit (written in the panel and `docs/licenses.md`).
- Loudness evened out: music at -16 dBFS RMS, effects at -12, peaks at -1 dBFS.
- Tested in Chrome: all 18 render (a track takes 2-12 s), no clipping, no silent gaps (except the intended ones),
  and the editor's own beat finder hears 118, 80, 90 (as 181), 104 and 90 BPM on the five tracks with drums (Calm
  Waters has none on purpose). Preview play / stop works, including Stop pressed while the preview is still being
  made (fixed a bug where it then started anyway). Firefox and WebKit: preview and add work.
- Analytics: new `video_stock_added` (`kind`, `preset`), in PRD 8 and the hub's analytics doc.
- Owner check: listen to each track once; any that sounds cheap can be dropped from `STOCK` in one line.

### Slice 6: text to speech (done)

- Audio panel → "Voice from text": type English text (up to 3,000 characters), pick one of 4 voices (American or
  British, female or male), set the speed, "Make voice". The speech lands at the playhead as an audio clip (a WAV in
  the media list, peak at -1 dBFS), like a recorded voice over. Cancel works mid-way. Undo removes it.
- Model: Kokoro-82M v1.0, 8-bit ONNX (Apache-2.0), run with Transformers.js on WebAssembly in
  `src/engine/tts/tts.worker.ts`. Pinned revision; the model (92 MB) and each voice (0.5 MB) download once and stay in
  the browser cache. The first-time size is shown before the button is pressed.
- No GPL: kokoro-js and its phonemizer use espeak-ng (GPL), so they are not used. `src/engine/tts/g2p.ts` is our own
  English text-to-phoneme step: CMU Pronouncing Dictionary (BSD-style, pinned commit on jsDelivr, 3.6 MB), numbers,
  years, money, ordinals, "1080p" / "4K" / "MP4", abbreviations, a small word list (AngCut, Angyza, Kabul, YouTube…),
  suffix rules for unknown forms, spelling rules as a last resort, American flap t, unstressed small words. Long text
  is split at sentence ends into chunks the model can take, with a short pause between them.
- Quality check (Chrome): the made speech was run back through auto captions (Whisper base). Three texts: 19/22,
  33/35 and 105/106 words heard as typed; the misses were Whisper writing "1,500" as "15.00" and a brand name before
  the word list was added. The British voices work with the same American pronunciations (acceptable; noted below).
- Timing (M-series Mac, Chrome): first use with the full download 58 s for 9.7 s of speech; in a new tab with the
  model cached (new voice file only) 21 s for 11.9 s of speech, most of it loading the model.
- Browsers: Chrome, Firefox and WebKit all made and placed the voice (fresh download in each).
- Analytics: `video_smart_tool` with `tool: text_to_speech`, `preset` = voice, `duration_bucket`, or `status: failed`
  with `reason`. Never the text. Added to PRD 8 and the hub's analytics doc.
- Not done: Pashto and Dari voices (no model with a clean licence and acceptable quality); British spellings of
  pronunciations (uses the American dictionary).

### Slice 5: motion tracking (done)

- Smart tools → **Follow motion**: pick Blur, Text or Sticker, press "Draw a box to follow", drag a box on the preview
  (Esc cancels). The box is followed from the playhead to the end of the clip and the item is added on a track above,
  keyframed (x, y, and size for blur and sticker) to move with it. Text sits just above the box.
- How (`engine/motion-track.ts`, the "track" job in `engine/media/stabilize.worker.ts`, `editor/motion-track.ts`,
  `components/editor/track-picker.tsx`): frames at about 480 px; the box's look is kept as a mean-removed template
  (up to 24 x 24 samples), searched around the predicted spot (coarse, then hill-climb, sub-pixel, and 5 % smaller /
  bigger for size changes). The template adapts slowly and stays anchored to the first look. After 6 bad matches it
  counts as lost and the item ends there; the message then says how long it was followed ("then lost: a cut, or it
  left the picture. Draw a new box there to go on").
- Tests (real Chrome, `scratchpad/harness/make-moving.mjs`, `track.mjs`, `track-real.mjs`): an object moving on a
  curve across a person and growing 1.33x over 5 s: blur, text and sticker follow it on all 150 frames, median error
  0.2-0.3 %, worst 1.1 % of the width; the blur grows 1.22x. Following 5 s takes about 3 s. On real footage
  (`kid.mp4`) a face is followed until the shot changes at 2.1 s and the message says so. Esc cancels drawing.
- Analytics: `video_smart_tool` with `tool: motion_track` (`preset` = blur / text / sticker, `count` = frames
  followed) and `tool: stabilize`; added to PRD section 8 and the hub's `docs/analytics.md`.

### Slice 4: stabilization (done, ships)

- Smart tools → **Stabilize** (Light / Medium / Strong, Turn off), for video clips. A "Steady" badge shows on the clip.
- How it works (`engine/stabilize.ts`, `engine/media/stabilize.worker.ts`, `editor/stabilize.ts`): every frame is
  decoded at about 360 px in a worker; a grid of patches is block-matched (coarse to fine, sub-pixel) against a
  reference frame renewed every 15 frames, and a shift + small roll is fitted with outliers dropped. Bad matches mark a
  cut, and each shot is smoothed on its own (Gaussian, 0.3 / 0.7 / 1.6 s). Where following the smooth path would need
  more zoom than allowed (6 / 10 / 16 %), the path is pulled towards the real one and smoothed again, so quick real
  moves keep their shake removal instead of giving up. Roll is only measured when matches spread over the frame and is
  capped at 1.5°. No model, no download.
- Applied in the renderer as part of reading the frame (shared `orient()` in the layer and normalise shaders), so the
  clip keeps its place and size, effects and masks still work, preview and export match, and there are no moving edges.
  Data is per source frame (`clip.stabilize`), looked up by the decoded frame's own timestamp, so trim, split, speed
  and undo keep it lined up. It is off while a clip plays a reversed or background-removed copy.
- Measured in real Chrome (`scratchpad/harness/make-shaky.mjs`, `stab.mjs`, `measure.mts`): on a still scene with known
  shake the measured correction follows the real shake (correlation 0.93 shift, 0.88-0.98 roll) and the exported video
  has **69-70 % less shake** with the intended pan kept. On a real moving shot (child in a kitchen, camera moving) the
  fast shake drops x 1.42 → 0.70 % and y 1.21 → 0.39 % of the frame. On an edited clip with cuts it still roughly
  halves the shake. No black edges in any exported frame; analysis takes about 1-2 s per 6 s of 1080p video. Turn off,
  undo, instant strength change (cached measurement) and split all pass.
- Found while testing: the renderer looked up the correction by playhead time, one frame off from the decoded frame;
  using the frame's timestamp took the result from 50 % to 69 %.
- Limits (said in the hint): works best on one continuous shot; on a plain wall the only detail is the subject, so it
  follows the subject's shift; very fast shakes with motion blur stay a little soft.

### Slice 3: cross-browser (done)

- Tested in real browsers with Playwright: Chrome 158, Firefox 159, WebKit 27.2 (Safari's engine) and Chrome with a
  Pixel 7 phone profile. Edge is not installed on this Mac; it uses Chrome's engine.
- What each browser has (`scratchpad/harness/browsers.mjs`): all three have WebCodecs (video and audio), ImageDecoder
  for GIF, WebGL2 in OffscreenCanvas and WebGPU. Firefox has no AAC *encoder* in WebCodecs and no save-file picker;
  WebKit has no save-file picker, and in Playwright's WebKit no private file storage (OPFS). Real Safari has OPFS
  in normal windows.
- Passing in all of them (`xb.mjs`, `xb2.mjs`, `xbrec.mjs`): the editor opens, import, the preview draws, MP4 export
  with picture and sound (checked by decoding the file), animated GIF import, face blur (MediaPipe), auto captions
  (Whisper: Firefox 78 s, WebKit 61 s for the test clip, first run with download), webcam and microphone recording.
  Firefox saves recordings as WebM (it can't encode AAC live); export still writes MP4 with AAC.
- Fixes:
  - Safari crashed on webcam / screen recording (Mediabunny's live video path without MediaStreamTrackProcessor).
    Video recordings now use the browser's MediaRecorder (MP4) when there is no MediaStreamTrackProcessor and
    MediaRecorder can write MP4, which means Safari. Chrome and Firefox keep the WebCodecs path. Files are now finished
    before the devices stop.
  - Browsers that can't keep files (no OPFS, e.g. some private windows) show a one-time notice: edits are saved, the
    files will be asked for again next time (`storage.memoryOnly`, en / ps / fa).
  - The renderer skips drawing before the preview has a size (WebKit logged a WebGL zero-size warning).
  - "Can't record" message now names Chrome, Edge, Firefox and Safari.
- Known, harmless: in dev, the report-only CSP logs that it would block Vercel's debug analytics script (production
  serves it from `/_vercel`), and WebKit warns that a report-only CSP has no `report-to`. During auto captions WebKit
  logs one blocked `blob:` fetch inside the speech library; captions still finish.
- Owner-only: check on a real iPhone (Safari) and Android phone.

### Slice 2: accessibility (done)

- Keyboard timeline (`components/editor/timeline-keys.ts`): one clip is the Tab stop (the selected one, else the first
  clip on the top track). Arrow keys move between clips by where they sit on screen; keyboard focus selects the clip.
  `,` / `.` nudge one frame (Shift: one second), `Q` / `W` trim the start / end to the playhead, `Enter` moves the
  playhead to the clip, `Delete` removes it and moves focus to the clip next to it. `S`, undo, copy and so on keep
  working. After a mouse click the arrows still step frames (they only move between clips with keyboard focus).
- Actions `nudgeSelected` and `trimSelectedToPlayhead` in `editor/actions.ts`; the shortcuts list (`?`) shows the new keys.
- Clips are announced as "name, start to end" with a "clip" role description and a hidden help line
  (`timeline.keysHelp`, en / ps / fa; ps / fa need native review). The timeline is a labelled group.
- The editor page is wrapped in `<main>`. The language button's name now includes its visible language name.
  Low-contrast text raised (export note, preview duration, search placeholder, keyframe toggle icon).
- Reduced motion: the global CSS rule already cuts animations and transitions; checked in Chrome.
- Tests (real Chrome, `scratchpad/harness/a11y.mjs`, `a11y2.mjs`): axe finds 0 violations on `/`, `/trim-video`,
  `/ps/video-background-remover`, `/fa/gif-to-mp4`, `/templates`, `/projects`, `/fa`, the editor empty and with
  clips, the shortcuts dialog, and `/fa/editor` with the export dialog at desktop and phone width. Keyboard: Tab reaches
  a clip, arrows, nudge, Shift nudge, undo, Enter, Q, W, Delete with focus hand-off, mouse click keeps frame stepping:
  all pass. Earlier slice tests (phase 3 slice 1, 2, GIF) still pass.

### Slice 1: performance (done)

- Lucide's full icon set (used only for icon stickers) now loads on first use (`draw2d.ts`), not with the editor.
- `components/editor/lazy.tsx`: Export dialog, Smart tools, Colour grade, Bezier curve editor, Auto captions and the
  Library panel load with `next/dynamic` and are fetched in idle time after the editor is ready. The Export dialog
  mounts only after it is first opened. MediaPipe and Whisper models already loaded only when used.
- Preview box is sized in `useLayoutEffect`, so it no longer jumps as the editor opens.
- Dim helper text in the editor raised from 40 % to 60-65 % opacity (contrast).
- Measured (production build, `scratchpad/harness/perf.mjs`): editor JS before ready 682 KB -> 532 KB; ready in about
  0.4 s locally and about 0.9 s on a 10 Mbit link (target under 2.5 s). Landing pages load 189 KB before ready.
- Lighthouse mobile: `/` 91 / 100 / 96 / 100; task, template and ps / fa pages 100 / 100 / 96 / 100;
  `/editor` 75 -> 97 performance (TBT 1065 -> 200 ms, CLS 0.092 -> 0), a11y 96 -> 100. Best practices 92-96 is only the
  `/_vercel/insights` script missing on a local server; it is served on Vercel. SEO below 100 on `/editor` and
  `/projects` is their intentional `noindex`.
