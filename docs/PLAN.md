# Plan: AngCut in 4 phases

Spec: [PRD.md](PRD.md). Each phase ends with something live on video.angyza.com, its SEO pages, and matching
updates on angyza.com (tool page, docs, tutorials, changelog). A phase is done only when its acceptance criteria
pass, `npm run check` and `npm run build` pass in every repo touched, and the changelog entry is published.

| Phase | Theme | Ends with |
| --- | --- | --- |
| 1 | Foundation and core editor | Public beta: a real multi-track editor that trims, cuts, adds text, music and transitions, and exports MP4 / WebM / GIF / MP3. 16 SEO pages. Listed on the hub as beta |
| 2 | Advanced editing | Keyframes, 40+ transitions, effects, masks, chroma key, reverse, speed ramps, captions, voice over, screen recording, templates. 19 more SEO pages |
| 3 | Smart tools, cloud and mobile | In-browser AI (auto captions, silence removal, background removal, face blur, reframe, noise reduction, beats), cloud projects, Video Library, phone layout, PWA. 10 more SEO pages |
| 4 | Launch, languages and polish | Out of beta: performance, accessibility, cross-browser QA, Pashto and Dari, stretch features, full docs. Status `live` on the hub |

---

## Phase 1: Foundation and core editor

### 1.1 Repo and plumbing
- [ ] Scaffold Next.js 16 + React 19 + TypeScript strict + Tailwind v4 in `angyza-video`, same versions and lint
      config as `angeyzai`. Port `3103`.
- [ ] `AGENTS.md` (+ `CLAUDE.md` pointing to it), `README.md`, `docs/brand.md` (copied word for word),
      `.env.example`, `.gitignore`.
- [ ] Brand: `npm run brand:sync` from `../angyza-brand-kit-sunset`, tokens in `globals.css` and
      `src/config/brand.ts`, Sora self-hosted, `<Logo/>`, `<Wordmark/>` ("Video" in gradient), `.icon-tile`,
      `src/config/video-palette.ts` for user-picked colours, `scripts/check-brand.mjs`.
- [ ] Shared pieces copied from the hub: Supabase cookie options (`sb-angyza-auth`, `cookieDomainFor`),
      `safeNext`, proxy that sets `az_region`, consent banner + GTM loader + `consent.ts`, tool switcher with
      `tools.json` fallback, footer "Part of Angyza", "Help" link to `angyza.com/docs/angcut`.
- [ ] Sign in hand-off: "Sign in" links to `https://angyza.com/login?next=<full URL>`; sign out posts to
      `angyza.com/logout`. No auth pages in this repo.
- [ ] SEO plumbing: `pageMetadata()`, `<JsonLd/>`, `sitemap.ts`, `robots.ts` (disallow `/editor`, `/projects`,
      `/api`), `manifest.ts`, `llms.txt`, `brandOgImage()` per page.
- [ ] Security headers and CSP (with `wasm-unsafe-eval`, `worker-src blob:`, `media-src blob:`).
- [ ] `src/lib/analytics.ts` with `trackVideo()` and the Phase 1 events from PRD section 8.
- [ ] CI: GitHub Actions running `npm run check` and `npm run build` on every PR.
- [ ] Vercel project, env vars, `video.angyza.com` domain, Web Analytics, Speed Insights.

### 1.2 Engine core (`src/engine`)
- [ ] Project document model (zod, `schemaVersion: 1`, microsecond times) and pure timeline operations
      (insert, move, trim, split, delete, ripple delete, duplicate) with unit tests.
- [ ] Zustand store with Immer patches; undo / redo (200 steps), persisted with the project.
- [ ] Media probe and demux with Mediabunny; WebCodecs decoder worker pool with frame ring buffer and seeking;
      `ffmpeg.wasm` (single-thread, LGPL core, pinned CDN) loaded only when a file can't be decoded.
- [ ] Thumbnails (filmstrip) and waveforms in workers, cached in OPFS.
- [ ] WebGL2 compositor: transforms, crop, opacity, fit / fill / stretch, background (colour, blurred clip),
      basic colour adjustments, 10 filter presets, 6 transitions (cross dissolve, dip to black, dip to white,
      wipe, slide, push), text and element textures.
- [ ] Audio preview graph (volume, fade in / out, mute) synced to the video clock.
- [ ] Export worker: same compositor on `OffscreenCanvas`, `VideoEncoder` + `OfflineAudioContext` + Mediabunny
      mux → MP4 (H.264 / AAC), WebM (VP9 / Opus). GIF via `gifenc`. Audio only: MP3, WAV, M4A, OGG. Frame to
      PNG / JPG. Range export, quality presets, size estimate, progress, cancel. Target-size compression.
- [ ] Projects in IndexedDB with autosave every change (debounced), recent projects list.

### 1.3 Editor UI (`/editor`)
- [ ] Layout: top bar (project name, ratio, undo / redo, export), left panel tabs (Media, Text, Elements,
      Audio, Transitions, Filters), center preview, right inspector, bottom timeline.
- [ ] Import: drag and drop anywhere, file picker, HEIC conversion; media bin with search, sort, used / unused.
- [ ] Timeline: video / overlay / text / audio tracks, magnetic main track, snapping, zoom, playhead, J-K-L,
      frame stepping, multi-select, split, trim, move, duplicate, copy / paste, delete, ripple delete, detach
      audio, track mute and hide.
- [ ] Canvas: aspect presets + platform shortcuts + custom size, resolution and fps, on-canvas transform handles,
      crop tool, rotate 90°, flip.
- [ ] Inspector: transform, speed (0.1x-16x), volume and fades, adjustments, filter with intensity.
- [ ] Text: font (40 OFL fonts), size, weight, colour, alignment, spacing, stroke, shadow, background box;
      fade and Ken Burns presets for images.
- [ ] Elements: lucide icons, Noto emoji, basic shapes.
- [ ] Keyboard shortcuts and `?` sheet; empty states, loading states and plain error messages.
- [ ] Task mode (`?tool=`) for the 15 Phase 1 tools with "Open in full editor".
- [ ] Unsupported-browser screen.

### 1.4 SEO pages on video.angyza.com (16)
`/`, `/video-maker`, `/trim-video`, `/cut-video`, `/merge-videos`, `/crop-video`, `/resize-video`,
`/rotate-video`, `/video-to-gif`, `/video-to-mp3`, `/mute-video`, `/compress-video`, `/video-converter`,
`/add-text-to-video`, `/add-music-to-video`, `/video-speed-changer`.
Each: unique copy, real screenshot or short demo loop, 3 steps, tips, 5+ FAQs, JSON-LD, OG image, related tools.
Pages are data in `src/content/tools.ts` rendered by one `<TaskPage/>` component (same pattern as Angyza AI
`use-cases.ts`).

### 1.5 angyza.com (hub) updates
- [ ] `content/tools/angcut.ts` with every field (`status: "beta"`, `category: "Video"`, `theme: "day"`,
      `account: "optional"`, `locales: ["en"]`, keywords with owners, links to the task pages) + index line.
- [ ] Add `"Video"` to the category enum; `<ToolMark/>` case; screenshot targets and real screenshots.
- [ ] Docs `content/docs/angcut/`: Getting started, Timeline basics, Text and elements, Audio,
      Aspect ratio and canvas, Export, Keyboard shortcuts, Limits, Troubleshooting, Privacy and data, FAQ.
- [ ] Tutorials (2+): "Turn a landscape video into a TikTok", "Make a GIF from a video in 1 minute".
- [ ] `content/changelog/angcut.ts` ("AngCut beta launches") + index line.
- [ ] `docs/analytics.md` event table; privacy policy section; README tool table; PRD tool list.
- [ ] Supabase redirect URLs; GTM trigger, tag, variables; GA4 dimensions and key event.

### 1.6 Decisions that changed Phase 1

- Name AngCut (see PRD 13). All three languages (en, ps, fa) ship in Phase 1, not Phase 4: UI strings in
  `src/i18n/locales/*`, page copy in `src/content/*`. Phase 4 keeps the native-speaker review.

### Phase 1 acceptance
- Import an MP4, MOV, MP3 and PNG; cut a 3-clip edit with a transition, title and music; export 1080p MP4 that
  plays in QuickTime, VLC, WhatsApp and uploads to YouTube; export matches preview frame for frame (Playwright
  test on a reference clip).
- Reload the page: project, media links and undo history are back (media re-read from OPFS / file handles, or a
  relink prompt).
- Every task page opens the right mode; Lighthouse 90+ on landing pages; editor interactive under 2.5 s.
- Events appear in GTM preview with only allowed parameters.
- Hub shows AngCut in home, tools page, switcher, docs, changelog and sitemap.

---

## Phase 2: Advanced editing

### 2.1 Engine and editor
- [ ] Keyframes on every numeric property, easing set + custom bezier, keyframe lanes, next / previous keyframe.
- [ ] Full animation presets (in / out / loop) for clips, text and elements.
- [ ] Transitions: 40+ (gl-transitions MIT + ours), apply to all.
- [ ] Effects: blur, sharpen, vignette, grain, glow, pixelate, mirror, kaleidoscope, glitch, RGB split, VHS,
      old film, shake, zoom punch-in, light leak; 25+ filter presets; LUT `.cube` import; adjustment layers.
- [ ] Masks (6 shapes, feather, invert, keyframable), blend modes, chroma key, region blur / pixelate.
- [ ] PiP and split-screen layouts; background image / gradient.
- [ ] Speed ramps with presets and custom curve; keep pitch; reverse (reversed proxy in a worker, OPFS);
      freeze frame; loop clip.
- [ ] Advanced trims (ripple, roll, slip, slide), close gaps, markers, group / ungroup, track solo and lock,
      replace clip.
- [ ] Text: gradient, glow, curved, rich text, text animations, title templates, lower thirds; upload a font.
- [ ] Captions: manual editor, SRT / VTT import and export, styles incl. word highlight, burn in or separate file.
- [ ] Audio: pan, volume keyframes, normalize, limiter, EQ presets, compressor, echo, reverb, pitch, voice changer.
- [ ] Recording: screen (+ system audio), webcam, screen + webcam bubble, microphone; voice over onto the
      timeline with countdown and meter.
- [ ] Elements: arrows, frames, stickers, progress bar, countdown.
- [ ] Templates (8 to start); `.avproj` project file export / import; missing-media relink.
- [ ] Safe-area overlays for TikTok / Reels / Shorts, grids.
- [ ] Background export (keep editing), HEVC and AV1 where supported.

### 2.2 SEO pages (19)
`/tiktok-video-editor`, `/instagram-reels-editor`, `/youtube-shorts-maker`, `/reverse-video`, `/loop-video`,
`/add-subtitles-to-video`, `/add-logo-to-video`, `/video-filters`, `/blur-video`, `/green-screen-video-editor`,
`/split-screen-video`, `/picture-in-picture-video`, `/slideshow-maker`, `/screen-recorder`, `/webcam-recorder`,
`/voice-over-video`, `/video-transitions`, `/keyframe-animation`, `/templates` (+ one page per template).

### 2.3 Hub updates
- [ ] Docs: Keyframes, Transitions, Effects and filters, Masks and green screen, Speed and reverse, Captions,
      Voice over and recording, Templates, Projects and files.
- [ ] Tutorials (3+): "Add captions to a Reel", "Record a screen tutorial with your webcam",
      "Make a slideshow from photos with music".
- [ ] Changelog entry; tool page features and keywords updated; new screenshots; analytics table.

### Phase 2 acceptance
- A 60-second 9:16 edit with keyframed zoom, speed ramp, chroma key, captions with word highlight and a voice
  over exports correctly at 1080p60.
- Reverse a 2-minute 1080p clip without the tab running out of memory on an 8 GB laptop.
- SRT export re-imports with identical timings.

---

## Phase 3: Smart tools, cloud and mobile

### 3.1 In-browser smart tools (models from a pinned CDN, cached, first-use size shown)
- [ ] Auto captions: Whisper via Transformers.js (WebGPU when present, WASM fallback), language pick incl.
      Pashto, Dari, English, word timings into the caption track.
- [ ] Silence removal (energy + VAD), scene detection (frame difference), beat detection + "cut to the beat".
- [ ] Noise reduction (RNNoise WASM), auto ducking.
- [ ] Background removal (MediaPipe selfie segmentation), face blur with tracking (MediaPipe face detector),
      smart reframe to 9:16 following the subject.
- [ ] Curve editor, colour wheels and curves, compound clips, transparent WebM export, PNG sequence export.
- [ ] Proxies for 1440p / 4K and heavy files.

### 3.2 Cloud and Video Library
- [ ] Migration in **angeyzai** for `video_projects` and `video_library` (PRD section 7), RLS, cascade, tests.
- [ ] `/api/projects` CRUD (zod, same-origin, rate limits, 50 projects / 256 KB caps); sync for signed-in
      users with conflict handling (last write wins + "a newer version exists" prompt); `/projects` page.
- [ ] `/api/library` and the Library panel with a clear empty state ("Videos you make with Angyza AI show here").
      `?library=<id>` opens a Library item straight in the editor.
- [ ] Optional: Angyza AI images from the existing Library as read-only media (if you answer yes to PRD Q7).

### 3.3 Mobile and offline
- [ ] Phone layout (single track focus, bottom sheets, large touch targets, pinch zoom on the timeline), tablet
      layout.
- [ ] PWA: installable, editor shell and models work offline after first visit.

### 3.4 SEO pages (10) and hub
`/auto-subtitle-generator`, `/remove-silence-from-video`, `/video-background-remover`, `/blur-face-in-video`,
`/auto-reframe-video`, `/video-noise-reduction`, `/audio-cutter`, `/video-volume-booster`,
`/video-frame-grabber`, `/gif-to-mp4` (section in `/video-converter` if thin).
Hub: docs for each smart tool, Cloud projects, Video Library, Install and offline; tutorials (2+):
"Auto captions for a talking video", "Cut silences from a podcast clip"; changelog; account docs mention
that deleting the Angyza account deletes cloud video projects.

### Phase 3 acceptance
- Auto captions on a 5-minute English clip finish under 2x real time on a WebGPU laptop; Pashto and Dari produce
  usable text.
- Delete an account on angyza.com: its `video_projects` and `video_library` rows are gone.
- The editor is usable on a 390 px wide phone for trim, text, music and export.

---

## Phase 4: Launch, languages and polish

- [ ] Performance pass: bundle split per panel, model and wasm lazy loading, decoder tuning, P75 metrics from
      Speed Insights and `video_export_completed` speed buckets.
- [ ] Accessibility: WCAG 2.2 AA for landing pages and editor chrome (keyboard timeline navigation, focus,
      labels, contrast, reduced motion).
- [ ] Cross-browser and device QA matrix (Chrome, Edge, Safari macOS / iOS, Firefox, Android Chrome);
      fix or document every gap.
- [ ] Pashto and Dari: editor UI strings (RTL chrome, LTR timeline), top 10 landing pages, hub tool page copy
      in ps / fa, `hreflang`.
- [ ] Stretch features, each shipped only if quality is good: stabilization, motion tracking, text to speech,
      caption translation, CC0 music and sound set (PRD Q4).
- [ ] Remaining docs complete (one per feature), 2+ more tutorials, hub home feature block and showcase.
- [ ] GA4 / Looker dashboard: funnel landing → editor → import → export; top tools; failure reasons.
- [ ] Status `beta` → `live` on the hub, changelog "AngCut is out of beta", request indexing.

### Phase 4 acceptance
- Every success metric in PRD section 12 is measurable in GA4.
- Lighthouse 90+ on all landing templates in all languages; no open P1 bugs; export failure rate under 3% over
  the last 2 weeks of beta.

---

## Working agreement
- One branch and PR per work item; each PR updates docs and changelog when it changes what users see.
- No new paid service, API or model. Anything with a licence (models, fonts, icons, shaders, wasm) is listed in
  `docs/licenses.md` with its licence before it ships.
- Analytics: new events go into `trackVideo()`'s type, PRD section 8 and the hub `docs/analytics.md` in the same PR.
- Don't break SSO: cookie options, `safeNext` and sign-out stay identical to the hub.
