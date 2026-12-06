# AngCut: agent guide

AngCut (video.angyza.com) is Angyza's free, in-browser video editor. Next.js 16 App Router, React 19, TypeScript strict,
Tailwind v4, next-intl (en, ps, fa). Port 3103. Product spec: `docs/PRD.md`; phases: `docs/PLAN.md`;
Phase 1 and 2 claims and task pages: `docs/phase-1-features.md` and `docs/phase-2-features.md` (the source of truth
for public copy). **Phase 3 is in progress in slices: read `docs/phase-3-progress.md` first and continue from "Next up".**

## Ground rules

- **Video never leaves the device.** Import, preview and export run in the browser (Mediabunny + WebCodecs, WebGL2,
  Web Audio). No route may accept or store media. Projects are JSON in IndexedDB; media copies live in OPFS.
- **Free, no watermark, no account needed.** Don't add limits, credits or paywalls.
- **No COOP/COEP headers.** They break GTM. Don't rely on SharedArrayBuffer.
- Next.js 16: `src/proxy.ts` (not middleware), route `params` are promises.

## Code map

- `src/engine/` pure editing engine: `types.ts` (project model, integer microseconds, positions as canvas fractions,
  text size in px at 1080 tall), `timeline.ts` (pure ops, tested in `tests/`), `evaluate.ts`, `render/` (one WebGL2
  renderer for preview and export), `audio/`, `media/`, `export/`, `storage/`.
- `src/editor/` zustand store (undo history, gestures), session (import, autosave), actions.
- `src/components/editor/` editor UI. `src/components/marketing/` and `src/components/pages/` public pages.
- `src/engine/` also: `keyframes.ts`, `speed.ts` (ramps), `captions.ts` (SRT / VTT), `migrate.ts` (schema versions),
  `project-file.ts` (.avproj), `templates.ts`, `audio/dsp.ts` + `audio/mix.ts` (one JS mix for preview and export),
  `media/reverse.worker.ts` (reversed copies in a worker), `media/vision.worker.ts` + `vision-edit.ts` (MediaPipe face
  blur, reframe, background removal; the WASM runtime is copied into `public/vendor/` by `scripts/copy-vision.mjs`
  before dev and build).
- `src/editor/` also: `export-job.ts` (background export), `recording.ts` (screen, webcam, mic, voice over).
- `src/content/` page copy as data (home, task pages in `tasks*.ts`, `templates.ts`; all 3 locales). `npm run check:content` validates it.
- `src/i18n/locales/<locale>/{common,editor}.json` UI strings. Keys must match across locales.

## Brand (shared Angyza rules, see docs/brand.md)

- Colours only through tokens in `src/app/globals.css`. Hex values are allowed only in `src/config/brand.ts`,
  `src/app/globals.css` and `src/config/video-palette.ts` (user-pickable colours for video content).
- Name: "AngCut" (never ANGCUT, Ang Cut, Angyza Video). Wordmark: "Ang" in ink, "Cut" in the Sunset gradient.
- Sora font; lucide icons at stroke 1.75. Plain words: no hype ("revolutionary", "seamless", "unleash", ...).
- `npm run brand:sync` copies the kit from `../angyza-brand-kit-sunset` and renders `public/brand/og-default.png`.

## Analytics

`trackVideo()` in `src/lib/analytics.ts`: only `video_*` events, allowlisted params, at most 60 events a minute.
Never send file names, text, URLs or personal data. New events go in the `VideoEvent` union and in the hub's
`docs/analytics.md`.

## Before you finish

`npm run check` (typecheck, lint, brand, content, tests) and `npm run build` must pass.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
