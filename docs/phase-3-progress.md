# Phase 3 progress (work log)

Phase 3 from [PLAN.md](PLAN.md) is done in slices. Each slice ends with `npm run check` and `npm run build` passing
and this file updated, so work can stop after any slice and pick up from **Next up**.

How to resume: read this file, then the slice's notes. Public copy may only claim what is in
[phase-3-features.md](phase-3-features.md) (written as slices land).

## Status

**Next up:** Phase 3 is done. Open: native review of the new ps / fa copy (owner).

| # | Slice | Status |
| --- | --- | --- |
| 0 | Before Phase 3: fix split / duplicate / detach / loop, blank dev preview, stale preview after reverse, tooltips | Done 2026-12-06 (not committed) |
| 1 | Audio analysis tools, no models: silence removal, beat detection + cut to the beat, scene detection | Done 2026-12-06 |
| 2 | Model loader (pinned CDN, cache, size shown on first use, `video_model_download`) + auto captions (Whisper, Transformers.js, WebGPU / WASM) | Done 2026-12-06 |
| 3 | Noise reduction (RNNoise WASM) and auto ducking | Done 2026-12-06 |
| 4 | Vision tools (MediaPipe): background removal, face blur with tracking, smart reframe to 9:16 | Done 2026-12-06 |
| 5 | Colour and export extras: curves, colour wheels, curve editor for keyframes, compound clips, transparent WebM, PNG sequence | Done 2026-12-06 (tested in Chrome) |
| 6 | Proxies for 1440p / 4K and heavy files | Done 2026-12-06 (tested in Chrome) |
| 7 | Cloud projects: angeyzai migration (`video_projects`, `video_library`), `/api/projects`, sync, `/projects` | Done 2026-12-06 (migration live; tested signed in against production with throwaway users) |
| 8 | Video Library: `/api/library`, Library panel, `?library=<id>`, Angyza AI images (PRD Q7: yes) | Done 2026-12-06 (tested signed in against production) |
| 9 | Phone and tablet layout | Done 2026-12-06 (tested in Chrome) |
| 10 | PWA: installable, editor shell and models offline | Done 2026-12-06 (tested in Chrome) |
| 11 | SEO pages (10), `phase-3-features.md` final, licences | Done 2026-12-06: 10 pages (`/gif-to-mp4` after animated GIF import) |
| 12 | Hub (angyza repo): docs, tutorials, changelog, analytics table, account deletion note | Done 2026-12-06 |

Slices 7, 8 and 12 change other repos (angeyzai, angyza) and need Supabase. They come after the in-browser work.

## Log

Newest first. One entry per slice: what shipped, files, decisions, anything left open.

### After commit: animated GIFs, real cloud test (2026-12-06)

- **Animated GIF import** (`engine/media/gif.ts`): ImageDecoder reads every frame, encoded as VP9 WebM with alpha,
  the GIF's own frame timings (under 20 ms = 100 ms), long side at most 1920 px; the media list keeps the .gif name.
  One-frame GIFs (or no ImageDecoder) stay still images. Relink stores the converted copy. Tested: 20-frame GIF is a
  2.00 s 160x90 clip, the animation plays, MP4 export 2.00 s, see-through WebM keeps the GIF's transparency.
  `/gif-to-mp4` page added; "GIF = still image" claims fixed here and in the hub.
- **Cloud projects and Library against production** (migration applied by the owner): two throwaway users made with
  the secret key, signed in with the real shared cookie, local AngCut pointed at production. Save, row under the
  right user, second device lists / opens it and asks for the file again, edit there, conflict prompt on the first
  device, another account gets 404 / empty list / can't delete, Library shows an Angyza AI image from storage and adds
  it through the signed link, another account's Library empty; users deleted and their rows / assets cascaded away.
- `DELETE /api/projects/[id]` now answers 404 when nothing was deleted (another account's project).

### Testing Slices 5 to 10 (2026-12-06)

Real tests in headed Chrome (scratchpad harness: slice5, alpha, bezier, slice6, sqltest, slice78, slice9, slice10),
plus Slices 1 to 4 run again. Bugs found and fixed:
- **Autosave skipped the end of every drag** (older bug): changes made during a gesture were only saved with the next
  edit, so a reload lost the last drag. `editor.tsx` now also saves when a gesture ends.
- Curves: clicking the line hit the grid / diagonal guide lines, so no point was added; double-click to remove a point
  never fired (pointer events report detail 0). Guides ignore the pointer; removal uses `onDoubleClick`.
- Compound clips crashed (`structuredClone` of Immer drafts): `snapshot()` in `timeline.ts`.
- Media panel "Unused" counted files used only inside compound clips as unused.
- Editor start-up ran twice in development (React strict mode), adding a `?library=` item twice; guarded with a ref.
- Offline export failed: chunks that load only when used (export) were never cached. `scripts/sw-assets.mjs`
  (postbuild) lists the build's files (no `.wasm`, nothing over 2 MB, about 7 MB) and the worker keeps them after the
  first editor visit, dropping old deploys' files.
- Phone: track headers 60 px (mute / hide only); tablet: cloud chip icon-only below 1280 px, time no longer wraps.
- Library: videos without a poster show their first frame.
Verified: transparent WebM has real alpha (corner alpha 0, text 255); PNG sequence ZIP of numbered PNGs; proxy 720p
made in ~4 s for a 12 s 1440p clip, not remade after reload, export reads the original; migration in PGlite (RLS for
other users and signed-out, owner can't change, 256 KB, 50 cap per user, 30 saves a minute, library read-only,
cascade on account delete); cloud sync, conflict prompt both ways, offline / back online, `/projects` cloud list,
`?cloud=`, Library add video / image, `?library=`; 390 px phone and 820 px tablet: split, text, music, export, no
sideways scroll, RTL; production build offline: editor, saved project, preview and export with the network off.
Not tested: the real Supabase (no Docker here), Chrome's install prompt (automation doesn't get it).

### Slices 5 to 10 (2026-12-06)

- **Slice 5, colour and export extras.** Inspector > Colour on video clips and adjustment layers: **Curves** (master,
  red, green, blue; click to add a point, drag, double-click to remove) and **Colour wheels** (lift / gamma / gain:
  drag the dot for tint, slider for brightness). Both bake into one 256 x 1 table per clip (`engine/grade.ts`), applied
  in the adjust shader with one lookup. **Custom easing curve** for keyframes (bezier editor with presets).
  **Compound clips** (`engine/compound.ts`): select clips > Make compound (Alt+G) packs them into one clip (a
  "sequence" media item with its own tracks), which trims, moves and takes effects like any clip; Break apart restores
  them. Sound inside plays. **Transparent WebM** (VP9 with alpha; Export > WebM > Transparent background) and **PNG
  sequence** (Export > Frame > Sequence: a ZIP of numbered PNGs, `export/zip.ts`, stored entries).
- **Slice 6, proxies.** Videos above 1080p or about 25 Mbit/s get a 720p light copy in the background
  (`media/proxy.worker.ts`, Mediabunny Conversion, no audio). Preview plays from it; export always reads the original.
  Hidden derived item (`derived.kind = "proxy"`), not sent to the cloud, made again when missing. Project inspector >
  Smooth editing (on by default, saved per browser) with status; chip under the preview while copies are made.
- **Slice 7, cloud projects.** Migration `angeyzai/supabase/migrations/20261206000000_video_projects.sql`
  (`video_projects`, `video_library`, RLS, cascade on account delete, 50 projects per user in a trigger, 256 KB check,
  `video_project_save_allowed()` = 30 saves a minute through `hit_rate_limit`). **Not applied to any database yet.**
  AngCut: `/api/projects` (GET list, POST) and `/api/projects/[id]` (GET, PUT with `baseUpdatedAt` conflict check and
  `force`, DELETE) with the visitor's own session (no secret key), zod, same-origin check. `editor/cloud.ts`: signed-in
  users' projects copy to the cloud 4 s after each local save; local id to cloud id links in localStorage. Top bar chip
  (Saved in this browser / Saving / Saved to cloud / Offline / errors) and a conflict prompt (Keep this version / Open
  the newer version). `/projects` lists cloud projects from other devices (Open = `/editor?cloud=<id>`, Delete) and
  marks local ones that are also in the cloud.
- **Slice 8, Video Library.** `/api/library`: `video_library` rows (ready, not expired) plus Angyza AI images from
  `assets` (signed links, 1 hour). Editor panel **Library** with signed-out, error and empty states ("Videos and images
  you make with Angyza AI show here"); click adds the item (downloaded into the browser, then imported).
  `?library=<id>` adds that item on open.
- **Slice 9, phone and tablet.** Under 768 px: side panels and the inspector open in a bottom sheet from a tab bar
  under the timeline ("Edit" when a clip is selected); compact top bar; timeline about a third of the height; pinch to
  zoom the timeline. 768 to 1023 px: side panel stays, the inspector opens as a drawer from the top bar.
- **Slice 10, PWA.** `public/sw.js` (pages network first with offline fallback, hashed assets / MediaPipe / pinned CDN
  cache first, `/api` never cached) registered in production (`localStorage["angcut:sw"] = "on"` in dev). The page
  hands the worker the files it already loaded, so the first visit is enough. File menu > Install AngCut when Chrome
  offers it.

### Slice 4: vision tools (2026-12-06)

- Smart tools (video clips) > **Remove background**: MediaPipe Selfie Segmenter on every frame of the part of the file
  the clip shows (up to 1080p), soft edges plus a little memory of the last frame against flicker, encoded as VP9 with
  alpha in WebM (sound copied as Opus). Stored in OPFS as a hidden derived item (`derived.kind = "cutout"`);
  `clip.cutout` keeps the original media and in-point, like `clip.reversed`, so "Bring background back" is instant and
  so is turning it on again. Reverse and background removal exclude each other (buttons disabled).
- **Blur faces** (Blur / Pixelate): BlazeFace short range at 8 frames a second (640 px frames), confidence 0.35. Boxes
  are linked into tracks (`trackFaces`: nearest box within 1.5 face widths, similar size, gaps up to 1.5 s; tracks seen
  fewer than 3 times dropped). One region-blur adjustment clip per track, ellipse 1.6x the face, x / y / scale
  keyframes (thinned), held 0.3 s before and after. Detection is cached per file and range, so Pixelate after Blur is
  instant.
- **Reframe to 9:16**: makes a landscape canvas 9:16 (same short side), sets the clip to fill and keyframes its x so
  the main face (the longest-seen track) stays centred, smoothed over 1 s, never showing an edge. No face: nothing
  changes. One undo restores canvas and clip.
- Runtime and models are served from this site, not a CDN: `scripts/copy-vision.mjs` (runs before `dev` and `build`)
  copies the ES module build of the MediaPipe WASM into `public/vendor/mediapipe/1.3.0` (gitignored, about 15 MB);
  the two `.tflite` models (0.5 MB) are committed in `public/models/mediapipe`. Reason: from this machine Chrome got
  about 30 KB/s from cdn.jsdelivr.net, so the first use would have taken minutes.
- Two MediaPipe problems in module workers, worked around in `vision.worker.ts`: its loader only falls back to
  `import()` on a TypeError (Chrome throws a NetworkError), and it deletes the global `ModuleFactory` after the first
  task, so the segmenter failed after a face detection in the same session. The shim restores it from the module's
  export.
- Renderer fixes found on the way (also affected Phase 2's "Blur an area"): creating a render target clobbered the
  bound source texture, so region blur showed **black** on paused frames and the first exported frame; and wide blur
  steps left streaks (now two small-step passes first).
- Files: `src/engine/media/vision.worker.ts`, `src/engine/vision-edit.ts` (pure: `trackFaces`, `clipPlacement`,
  `frameToCanvas`, `addFaceBlurs`, `subjectPath`, `reframeToSubject`, `thinKeys`), `src/editor/vision.ts`, vision
  block in `smart-tools.tsx` (progress and Cancel shown next to the tools), `VISION_*` in `src/engine/ml/models.ts`.
- Tested in real Chrome (dev and production build) on a 1280x720 studio clip with a face, a no-face shot and a face
  turning, and a 720x1280 clip of a moving child: faces covered in every exported frame checked, including while the
  child turns side-on (that gap was visible before the 1.5 s bridging); detection 0.8 s for 5-7 s of video; reframe keeps
  x within the allowed range; background removal 2.8 s for 5 s at 720p and 4.4 s for 7.5 s at 720x1280, export shows
  the new background; blocked download shows "The model couldn't load" and works again after; Cancel leaves nothing
  behind; no faces / no face messages; vision tools hidden for audio; Pashto layout checked.
- Open: the selfie segmenter is made for people seen from the waist up: a shot of only legs keeps the shoes and loses
  the trousers. Face blur can still miss a face that is side-on for long or very small; the hint tells users to check
  and cover it with "Blur an area". A false face (a jacket, 1.7 s) becomes its own blur layer (safer than missing one);
  delete it by hand. The timeline label shows the derived file name (`-cutout.webm`), as reverse does. The ONNX runtime
  for captions still loads from cdn.jsdelivr.net (same slow-CDN risk; self-hosting it is about 25 MB).

### Slice 3: noise reduction and auto ducking (2026-12-06)

- Smart tools > **Reduce background noise**: Off / Light / Strong. RNNoise (`@shiguredo/rnnoise-wasm`, Apache-2.0,
  WASM bundled in the worker chunk, no CDN) makes a cleaned copy of the file's sound at 48 kHz (AAC, or Opus when
  AAC can't encode), stored in OPFS as a hidden derived media item (`derived.kind = "denoise"`, per strength).
  `audioFx.denoise` points the clip's sound at it; `audioMediaOf()` in `audio/envelope.ts` is the one place the mixer
  picks the file, so preview, export, captions and loudness all hear the cleaned sound. Light keeps 35 % of the original.
- Smart tools > **Lower under speech** (clips on audio tracks): finds speech in the other clips (everything that isn't
  a 0.4 s pause) and writes volume keyframes: A little / Medium / A lot = 50 / 25 / 12 % with 0.3 s ramps; sentences
  closer than 1 s share one dip. "Remove" deletes the volume keyframes.
- Files: `src/engine/media/denoise.worker.ts`, `duckingKeys` / `subtractSpans` / `mergeSpans` in
  `src/engine/smart-edit.ts`, `setNoiseReduction` / `duckUnderSpeech` in `src/editor/smart.ts`.
- Tested in real Chrome on speech with added hiss and 100 Hz hum: noise in pauses -32.6 dBFS -> silent (Strong) /
  -42.6 dBFS (Light), speech -20.2 -> -20.9 dBFS, timing unchanged, 11.7 s cleaned in 0.8 s, switching back on is
  instant. Ducking dips at exactly the 4 sentences of the test talk.
- Open: the timeline waveform still draws the original sound (before noise reduction and ducking).

### Slice 2: auto captions (2026-12-06)

- Captions panel > **Auto captions**: spoken language (auto-detect, English, Pashto, Dari / Persian and 17 more),
  model Fast (Whisper base, 80 MB) or Accurate (Whisper small, 252 MB; picked automatically for Pashto and Dari).
  The first use says how much downloads; after that the chip says "ready". One undo step; replaces existing lines.
- It captions the timeline's own mix (OfflineMixer at 16 kHz), so lines land in the right place after cuts, pause
  removal and speed changes. Windows of 18-28 s cut at the quietest moment; word times are snapped to where the
  sound starts and stops; lines break at sentence ends, pauses (0.7 s) and 42 characters, without leaving a lone
  word on the next line.
- Files: `src/engine/ml/models.ts` (pinned revisions, sizes, languages), `src/engine/ml/whisper.worker.ts`,
  `src/editor/auto-captions.ts`, `src/components/editor/auto-captions-panel.tsx`, `wordsToCues` in
  `src/engine/captions.ts` (Cue now carries optional words). CSP lists huggingface.co, *.hf.co, cdn.jsdelivr.net.
- Findings that shaped the code:
  - Transformers.js has no language detection: with no language it silently uses English, which turned a Malay clip
    into an English translation. The worker now detects the language itself (one decoder step, best language
    token) and the toast says which language it heard.
  - WASM beat WebGPU with these 8-bit models on every run (5 min of speech: base 56 s vs 72 s, small 166 s vs 187 s),
    so captions use WASM. Both are far inside the "under 2x real time" goal.
  - The model work never yields to the worker's message queue, so "cancel" waited for the end. The worker now
    yields between windows.
  - Transformers.js reports progress while reading its cache; the UI only shows "Downloading" when the model
    isn't cached.
- Tested in real Chrome: word-perfect English with timings within 0.15 s, captions follow the timeline after pause
  removal, SRT download, undo, cancel, blocked download message, Arabic (right-to-left) with the Accurate model.
- Open: Pashto and Dari quality is untested on real speech (no native audio available here; macOS has no Pashto or
  Dari voice). Needs a native speaker with a real recording before public copy claims "usable".

### Slice 1: pauses, beats, scene changes (2026-12-06)

- Inspector > **Smart tools** on any video / audio clip. Each tool first marks what it found on the timeline
  (red = pauses, green = beats, orange = scene changes), then applies it in one undoable step.
  - Remove pauses: Gentle / Normal / Tight (min pause 1 / 0.6 / 0.35 s, keeps 0.25 / 0.15 / 0.08 s around words).
    The threshold adapts to the recording (between the noise floor and the speech level). Later clips on every
    unlocked track and markers move left so music, titles and captions stay in sync.
  - Beats: tempo by autocorrelation, beats by dynamic programming (Ellis 2007). Refuses speech / noise ("no steady
    beat"). Add markers (every 1 / 2 / 4 beats) or cut the main track's clips so every cut lands on a beat.
  - Scene changes: 64x36 frames, pixel + colour histogram difference, peaks above the local median. Low / Normal /
    High sensitivity. Split the clip at the found times.
- Files: `src/engine/analysis.ts` (pure: features, silences, tempo, beats, scene cuts), `src/engine/smart-edit.ts`
  (pure: remove spans with ripple, split at times, cut to beat), `src/engine/media/analysis.worker.ts` (decode in a
  worker; `AudioBuffer` doesn't exist in workers, so it uses `AudioSampleSink`), `src/editor/smart.ts` (cache per
  file, store `smartPreview`), `src/components/editor/smart-tools.tsx`, timeline overlay `SmartPreview`.
- Analytics: `video_smart_tool` with `tool` = silence_removal / beats / cut_to_beat / scene_detection.
- Tested in real Chrome (headed) with generated media whose answers are known (speech with 3 pauses, 3 coloured
  scenes cut at 4 s / 8 s, 120 BPM click track) plus real files: pauses found within 0.05 s, both scene cuts exact,
  120 BPM with all 32 beats, cut-to-beat lands every cut on a beat, the MP4 exported after removing pauses has the
  right length, frames and no pause left. Undo restores everything.
