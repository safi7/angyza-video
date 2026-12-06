# PRD: AngCut (video.angyza.com)

Status: draft for review · Owner: Angyza · Date: 2026-12-05
Companion file: [PLAN.md](PLAN.md) (phases, deliverables, acceptance criteria).

---

## 1. Summary

AngCut is a free online video editor and video maker at **video.angyza.com**. People open it in the
browser, drop in their clips, photos and audio, edit on a multi-track timeline and export an MP4, WebM, GIF or
audio file. Every feature is free, with no watermark, no export limits and no account needed to edit.

Video files never leave the person's device. Decoding, editing, effects, captions and export run in the browser
(WebCodecs, WebGL2, Web Audio, Web Workers, in-browser ML models). The server only serves pages, stores small
project files (timeline JSON, no media) for signed-in users, lists items from the Video Library, and nothing else.
That keeps it fast, private and free to run on the free Vercel and Supabase tiers.

It is the fourth Angyza site, next to angyza.com (hub and account), ai.angyza.com (Angyza AI) and
qabala.angyza.com (Qabala). It uses the Sunset brand kit, the shared Angyza account, the shared consent banner and
the shared GTM/GA4 container.

Later, Angyza AI (or AngCut itself) will generate videos with AI. Those land in the **Video Library**, and the
editor shows the latest ones in a panel so the person can drop them on the timeline. At launch the Library is empty.

## 2. Goals and non-goals

### Goals
1. A complete editor: everything a creator expects from a desktop or app editor, basic and advanced, in the browser.
2. 100% free. No paid tier, no watermark, no export caps, no feature behind sign-in except cloud features that need
   an account to exist (project sync, Video Library).
3. Fast: the editor shell is interactive in under 2 s on a mid-range laptop; 1080p preview plays at the project
   frame rate; 1080p export runs at real time or faster on hardware that supports WebCodecs encoding.
4. Private: media is never uploaded. This is a headline feature on every page.
5. Organic growth through SEO: one strong landing page per task ("trim video", "video to GIF", "add subtitles to
   video", ...), each opening the editor in the matching mode, plus docs and tutorials on angyza.com.
6. Measurable: every meaningful click and action sends an analytics event through the existing GTM container.

### Non-goals (for this plan)
- AI video generation (comes later; this plan only prepares the Video Library and the hand-off).
- Storing or hosting video files on our servers. No uploads, no render farm, no server-side rendering of videos.
- Real-time multi-user collaboration.
- A stock video or music marketplace (licensing cost and risk). A small set of CC0 or self-made assets is fine.
- Native mobile apps. The web app works on phones and tablets (phone layout in Phase 3), and installs as a PWA.

## 3. Audiences

| Audience | What they need |
| --- | --- |
| Social media creators and managers | Vertical 9:16 edits, captions, text, music, trending transitions, fast export to TikTok, Reels and Shorts sizes |
| Small business owners | Product videos, slideshows from photos, logo on video, simple promos without learning a pro tool |
| Teachers, students and talkers | Screen and webcam recording, voice over, trimming silences, subtitles |
| People with one quick job | Trim, cut, compress, convert, rotate, mute, extract audio, make a GIF: open, do it, download |
| Angyza AI users | Edit AI-generated videos and images, add captions written in Angyza AI |

## 4. Product name, brand and placement

| Item | Decision (proposed) |
| --- | --- |
| Name | **AngCut**. Never "ANGCUT", "Angcut", "Ang Cut", "AngCut" in a title |
| Domain | `video.angyza.com` (CNAME to Vercel, set up by you) |
| Repo | `angyza-video` (this repo, `github.com/safi7/angyza-video`) |
| Tool slug in the hub | `angcut` |
| Page titles | `Page name \| AngCut` (layout adds the suffix) |
| Hub category | New category **"Video"** in the hub `toolSchema` (current enum: AI content, Documents, Utilities) |
| Hub theme | `day` (cream Sunset surfaces, same as Angyza AI). The editor itself is a dark workspace built from `--ink` and `.sunset-night` tokens, which is normal for video tools and makes footage colours easier to judge |
| Wordmark | "Angyza" in ink or white, "Video" in the Sunset gradient, same rule as "AI" in Angyza AI |
| Tagline | "Edit videos in your browser. Free, private, no watermark." |
| SEO keywords we target | free online video editor, video maker, video editor no watermark, plus one task keyword per landing page (section 10) |

Brand rules come from `../angyza/docs/brand.md` (copied word for word into `docs/brand.md`, as in the other repos):
tokens only, no hex values outside `globals.css` and `src/config/brand.ts`, Sora font, `lucide-react` icons at
stroke 1.75, banned hype words, `npm run check:brand`.

One exception, same as Cutout in Angyza AI: colours a user picks for their own video (text colour, background
fill, shape colour) live in `src/config/video-palette.ts`, the only other file allowed to hold hex values.

## 5. Feature catalogue

Everything below is in scope. [PLAN.md](PLAN.md) says which phase ships each item. "P1" to "P4" below mark that.

### 5.1 Projects and workspace
| Feature | Phase |
| --- | --- |
| New project with aspect ratio picker (section 5.2), or "Start from a file" (project takes the clip's size) | P1 |
| Autosave to the browser (IndexedDB for the project, OPFS for cached media handles and proxies) | P1 |
| Recent projects list, rename, duplicate, delete | P1 |
| Undo / redo with full history (at least 200 steps), history survives reload | P1 |
| Keyboard shortcuts for everything common, with a shortcuts sheet (`?`) | P1 |
| Export and import a project file (`.avproj`, JSON) to move a project between devices | P2 |
| Missing-media relink (match by file name, size and duration; the person picks the file again) | P2 |
| Cloud project sync for signed-in users (timeline JSON only, never media) | P3 |
| Templates: intro, outro, title card, lower third, quote, product promo, slideshow, podcast clip | P2 (basic), P3 (more) |
| Install as an app (PWA) and work offline after the first visit | P3 |
| Phone layout (single track focus, bottom sheets); tablet layout | P3 |

### 5.2 Canvas and aspect ratio
| Feature | Phase |
| --- | --- |
| Presets: 16:9 YouTube, 9:16 TikTok / Reels / Shorts, 1:1 square, 4:5 Instagram feed, 4:3, 3:4, 2:3 Pinterest, 21:9 cinematic, 1.91:1 Facebook / LinkedIn link | P1 |
| Platform shortcuts that set ratio, resolution, fps and max length hint (TikTok, Instagram Reels, Instagram feed, YouTube, YouTube Shorts, Facebook, LinkedIn, X, Pinterest, WhatsApp status, Snapchat) | P1 |
| Custom width x height (even numbers, 16 to 4096 px), lock ratio | P1 |
| Resolution: 480p, 720p, 1080p, 1440p, 4K (UHD); frame rate 24, 25, 30, 50, 60 | P1 |
| Change ratio at any time; clips re-fit by rule (fit, fill, stretch, keep) | P1 |
| Background for empty areas: colour, blurred copy of the clip, image, gradient | P1 (colour, blur), P2 (image, gradient) |
| Safe-area overlays for TikTok, Reels and Shorts UI, rule of thirds grid, title-safe guides | P2 |
| Smart reframe: auto-crop a landscape video to 9:16 by following the main subject (in-browser model) | P3 |

### 5.3 Import and media
| Feature | Phase |
| --- | --- |
| Drag and drop or pick files: MP4, MOV, WebM, M4V, MKV (where the browser can decode it), MP3, WAV, M4A, AAC, OGG, OPUS, FLAC, PNG, JPG, WebP, GIF, SVG, HEIC (converted) | P1 |
| Media bin with thumbnails, duration, resolution; search and sort; "used / unused" filter | P1 |
| Filmstrip thumbnails and audio waveforms, computed in workers and cached | P1 |
| Proxy files for 1440p/4K and heavy codecs (edit on a light copy, export from the original) | P3 |
| Record screen (with or without system audio), webcam, screen + webcam bubble, microphone | P2 |
| Voice over: record straight onto the timeline at the playhead with countdown and live level meter | P2 |
| Video Library panel: latest AI-generated videos from the shared Library (empty state now) | P3 |
| Elements: icons (lucide, ISC), emoji (Noto Emoji, OFL), shapes, arrows, frames, stickers (self-made), progress bar, countdown | P1 (icons, emoji, shapes), P2 (the rest) |
| Fonts: 40+ open-licence fonts (OFL) self-hosted and subset, plus upload your own font file | P1 (fonts), P2 (upload) |
| A small free music and sound-effect set (CC0 or made for us) | P4, if we find a clean source; see open questions |

### 5.4 Timeline and editing
| Feature | Phase |
| --- | --- |
| Multi-track timeline: video/overlay tracks, text tracks, audio tracks; add, remove, reorder tracks | P1 |
| Magnetic main track (no gaps) with free overlay tracks above it | P1 |
| Move, trim from either edge, split at playhead (`S`), delete, ripple delete, duplicate, copy / paste | P1 |
| Snapping to playhead, clip edges, markers and beats; toggle with `N` | P1 |
| Zoom the timeline, fit to window, frame-by-frame stepping (`←` / `→`), J-K-L shuttle | P1 |
| Multi-select (shift / box select), move many clips together | P1 |
| Track mute, solo, hide, lock | P1 (mute, hide), P2 (solo, lock) |
| Close all gaps, select everything after the playhead | P2 |
| Advanced trims: ripple, roll, slip, slide | P2 |
| Markers with labels and colours; jump between markers | P2 |
| Group / ungroup clips; nest a selection into a compound clip | P2 (group), P3 (compound) |
| Detach audio from video | P1 |
| Replace a clip while keeping its edits | P2 |
| Scene detection: split a long clip at every cut automatically | P3 |
| Silence removal: find quiet parts of speech and cut them out (adjustable threshold and padding) | P3 |

### 5.5 Clip tools
| Feature | Phase |
| --- | --- |
| Transform: position, scale, rotation, opacity, with on-canvas handles and numeric inputs | P1 |
| Crop (free and by ratio), rotate 90/180/270, flip horizontal / vertical | P1 |
| Fit / fill / stretch the clip to the canvas | P1 |
| Speed: 0.1x to 16x, constant | P1 |
| Speed ramp: speed curves with presets (montage, hero, bullet, flash in/out) and custom curve | P2 |
| Keep pitch when changing speed (time-stretch) | P2 |
| Reverse a clip (built as a reversed proxy in a worker, cached in OPFS) | P2 |
| Freeze frame (insert a still of the current frame for N seconds) | P2 |
| Save the current frame as PNG or JPG | P1 |
| Loop a clip N times or to fill a length | P2 |
| Picture-in-picture and split-screen layouts (2, 3, 4 panes, side by side, top/bottom) | P2 |
| Blend modes (multiply, screen, overlay, soft light, add, difference, ...) | P2 |
| Masks: rectangle, ellipse, linear, mirror, heart, star; feather, invert; keyframable | P2 |
| Chroma key (green / blue screen) with spill and edge controls | P2 |
| Background removal without a green screen (person segmentation, in-browser model) | P3 |
| Blur or pixelate a region; face blur with automatic face tracking | P2 (region), P3 (face tracking) |
| Stabilization (basic, motion estimation in a worker) | P4 (stretch goal, ships only if quality is good) |

### 5.6 Keyframes and animation
| Feature | Phase |
| --- | --- |
| Keyframes on every numeric property: position, scale, rotation, opacity, crop, mask, volume, pan, blur and effect amounts, text size and colour | P2 |
| Easing: linear, ease in, ease out, ease in-out, hold, back, bounce, elastic, custom cubic bezier | P2 |
| Keyframe lane under each clip; add, move, copy, delete keyframes; go to next / previous keyframe | P2 |
| Curve (graph) editor for the selected property | P3 |
| Animation presets for clips, images and elements: in, out and loop (fade, slide, zoom, pop, bounce, spin, wiggle, Ken Burns pan-and-zoom for photos) | P1 (fade, Ken Burns), P2 (full set) |
| Motion tracking: pin text or a sticker to a moving object | P4 (stretch goal) |

### 5.7 Transitions
Rendered as WebGL shaders between two clips on the same track, with duration and easing. Library based on
gl-transitions (MIT) plus our own.

| Set | Phase |
| --- | --- |
| Cross dissolve, fade through black, fade through white, wipe (4 directions), slide, push | P1 |
| 40+ more: zoom in/out, spin, whip pan, blur, glitch, RGB split, iris / circle, clock wipe, heart, doorway, cube, page curl, ripple, swirl, mosaic, luma wipes, film burn, light leak, flash, squeeze, stretch, morph-dissolve | P2 |
| "Apply to all" and "random tasteful" options | P2 |

### 5.8 Effects, colour and filters
| Feature | Phase |
| --- | --- |
| Adjust: exposure, brightness, contrast, saturation, vibrance, temperature, tint, highlights, shadows, hue, gamma | P1 |
| 25+ filter presets (looks), with an intensity slider | P1 (10), P2 (25+) |
| LUT import (`.cube`), intensity | P2 |
| Effects: gaussian blur, sharpen, vignette, film grain, glow, pixelate, mirror, kaleidoscope, glitch, RGB split, VHS, old film, shake, zoom punch-in, light leak overlay | P2 |
| Colour wheels (lift, gamma, gain) and curves | P3 |
| Apply an effect to an adjustment layer above many clips | P2 |

### 5.9 Text, titles and captions
| Feature | Phase |
| --- | --- |
| Text with font, size, weight, colour, alignment, letter spacing, line height, stroke, shadow, background box | P1 |
| Gradient fill, glow, curved text, rich text (mixed styles in one box) | P2 |
| Text animations: in / out / loop (typewriter, fade, pop, slide, bounce, word by word, letter by letter, highlight) | P2 |
| Title templates and lower thirds | P2 |
| Captions: add by hand, split and merge lines, import SRT / VTT, export SRT / VTT | P2 |
| Caption styles: classic, box, outline, word highlight (karaoke), emoji accents; one style for all lines | P2 |
| Auto captions: speech to text in the browser (Whisper via Transformers.js), 90+ languages incl. Pashto, Dari and English, word timings | P3 |
| Translate captions (in-browser model, or Angyza AI Write for signed-in users) | P4 |
| Burn captions into the video, or export them as a separate file, or both | P2 |

### 5.10 Audio
| Feature | Phase |
| --- | --- |
| Unlimited audio tracks, volume (0 to 400%), fade in / out, mute, pan | P1 (no pan), P2 (pan) |
| Waveforms on clips, audio meters in the preview | P1 |
| Extract audio from video: MP3, WAV, M4A (AAC), OGG / Opus | P1 |
| Volume keyframes (draw ducking by hand) | P2 |
| Normalize loudness (EBU R128 target per platform), peak limiter | P2 |
| EQ presets (voice clarity, bass boost, telephone, radio), compressor | P2 |
| Audio effects: echo, reverb, pitch shift, voice changer (deep, high, robot) | P2 |
| Auto ducking: lower music under speech | P3 |
| Noise reduction for voice (RNNoise, BSD, in a worker) | P3 |
| Beat detection: beat markers on music, "cut to the beat" | P3 |
| Text to speech voice over (in-browser model, e.g. Kokoro, Apache 2.0) | P4 (stretch goal, depends on quality and model size) |

### 5.11 Export
| Feature | Phase |
| --- | --- |
| MP4 (H.264 + AAC), WebM (VP9 + Opus) | P1 |
| GIF (with palette, fps and size options) and GIF to MP4 | P1 |
| Audio only: MP3, WAV, M4A, OGG | P1 |
| PNG / JPG of the current frame | P1 |
| Export a range (in / out points) or the whole project | P1 |
| Quality presets (small, balanced, high), bitrate, resolution, fps; size estimate before export | P1 |
| Platform presets (same list as 5.2) | P1 |
| HEVC (H.265) and AV1 where the browser supports encoding them | P2 |
| Compress video (target file size, e.g. "under 25 MB for WhatsApp / Discord") | P1 |
| Convert video (MOV to MP4, WebM to MP4, MP4 to WebM, MKV to MP4) | P1 |
| Transparent export (WebM with alpha) for overlays | P3 |
| Image sequence (ZIP of PNG frames) | P3 |
| Background export: keep editing while it exports; cancel; notification when done | P2 |
| No watermark, ever. No length or count limits beyond what the device can handle | P1 |

### 5.12 Quick tools (task mode)
Each SEO landing page opens the editor in a focused **task mode**: a simple panel for one job, with "Open in full
editor" to keep going. Same engine, no separate code path. `?tool=<id>` selects the mode.

`trim`, `cut`, `merge`, `crop`, `resize`, `rotate`, `flip`, `reverse`, `speed`, `loop`, `to-gif`, `gif-to-mp4`,
`extract-audio`, `mute`, `add-music`, `compress`, `convert`, `add-text`, `add-subtitles`, `auto-subtitles`,
`add-logo`, `filters`, `blur`, `green-screen`, `split-screen`, `pip`, `slideshow`, `screen-recorder`,
`webcam-recorder`, `voice-over`, `frame-grabber`, `aspect-ratio`, `remove-silence`, `remove-background`,
`audio-cutter`, `volume-booster`, `transitions`.

## 6. Architecture

### 6.1 Principle: the browser does the work
| Layer | Where it runs | Why |
| --- | --- | --- |
| Pages, SEO, docs links, sign in hand-off | Next.js on Vercel (static where possible) | Fast, indexable, free |
| Decode, preview, effects, export | Browser: WebCodecs, WebGL2, Web Audio, Workers, OPFS | No upload, no server cost, private |
| ML features (captions, segmentation, faces, noise) | Browser: Transformers.js / MediaPipe / WASM, models from a pinned CDN, cached | Free, private, no GPU servers |
| Projects (signed in), Video Library list | Supabase Postgres via Next.js route handlers | Small JSON only |
| Analytics | GTM + GA4 through `dataLayer`, Vercel Analytics and Speed Insights | Same as every Angyza site |

### 6.2 Stack
| Area | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack), React 19, TypeScript strict. Same versions as `angyza` and `angeyzai` |
| Styling | Tailwind CSS v4 with the Sunset tokens in `@theme` |
| State | Zustand store for the project (one serialisable document), Immer patches for undo / redo, selectors per panel to avoid re-renders |
| Container read / write | **Mediabunny** (MPL-2.0, pure TypeScript): demux MP4, MOV, WebM, MKV, MP3, WAV, OGG; mux MP4 and WebM; drives WebCodecs |
| Codecs | **WebCodecs** (`VideoDecoder`, `VideoEncoder`, `AudioDecoder`, `AudioEncoder`), hardware accelerated |
| Fallback codecs | `ffmpeg.wasm` single-threaded core, loaded on demand only for inputs WebCodecs cannot decode (some MOV / MKV / AVI) and for MP3 encode if needed. Loaded from a pinned CDN URL, never bundled. LGPL build only |
| Compositor | Our own WebGL2 renderer (`src/engine/render`): one shader graph per frame for transforms, masks, effects, blend modes, transitions, text and elements. Same code renders preview and export, so the export matches the preview frame for frame |
| Text rendering | Canvas 2D into textures (fonts loaded with the FontFace API), cached per text state |
| Audio | Web Audio for preview; `OfflineAudioContext` mix for export; AudioWorklets for effects |
| GIF | `gifenc` (MIT) in a worker |
| Storage on device | IndexedDB (projects, history), OPFS (proxies, reversed clips, waveforms, thumbnails), File System Access file handles where supported for relink |
| Accounts | Supabase Auth via `@supabase/ssr`, shared cookie `sb-angyza-auth` on `.angyza.com` (copied from the hub) |
| Validation | zod for every API body and for the project file format (versioned, with migrations) |
| Tests | `node --test` for the timeline model, time maths and project migrations; Playwright for editor smoke tests and export of a known clip |

Rejected: Remotion (company licence needed for teams above 3 people, and it renders on servers); server-side
FFmpeg (costs money, needs uploads); full multi-threaded ffmpeg.wasm as the main engine (needs cross-origin
isolation, slow, 30 MB). We do **not** turn on cross-origin isolation (COOP/COEP), because it breaks GTM and the
shared consent banner; nothing in the main engine needs `SharedArrayBuffer`.

### 6.3 Engine design
- **Time**: all times in microseconds (integers) in the model; frames derived from the project fps. No floats in
  stored times, so splits and trims never drift.
- **Project document** (versioned JSON, `schemaVersion`):
  `settings` (width, height, fps, background, sampleRate), `media[]` (id, kind, name, size, duration, width,
  height, fingerprint, no file bytes), `tracks[]` (id, kind, muted, hidden, locked), `clips[]` (id, trackId,
  mediaId or generator, start, in, out, speed or speedCurve, transform, crop, effects[], keyframes{}, audio{},
  text{}, captions{}), `transitions[]`, `markers[]`, `captions[]`.
- **Preview**: a frame scheduler asks each visible clip for its frame at time t. Decoders run in a worker pool,
  keep a small ring buffer of `VideoFrame`s around the playhead, and seek to the nearest keyframe. Frames go to
  the main thread as transferable objects and into WebGL textures without copies where the browser allows.
- **Scrubbing**: low-res thumbnails while dragging, exact frame on release.
- **Export**: runs in a dedicated worker with `OffscreenCanvas`, steps frame by frame, renders with the same
  compositor, encodes with `VideoEncoder`, mixes audio with `OfflineAudioContext`, muxes with Mediabunny and
  streams to a file (File System Access) or a Blob. Progress, ETA and cancel.
- **Memory**: never load whole files; read `File` slices on demand. Close every `VideoFrame`. Cap decoder queues.
  Warn and suggest proxies when the device is low on memory (`navigator.deviceMemory`).
- **Fallbacks**: if `VideoEncoder` cannot encode the chosen codec / size, offer the nearest supported one; if
  WebCodecs is missing entirely, show a clear "use a recent Chrome, Edge, Safari or Firefox" message.

### 6.4 Browser support
| Browser | Support |
| --- | --- |
| Chrome / Edge 114+ (desktop and Android) | Full |
| Safari 17+ (macOS, iPadOS, iOS) | Full where WebCodecs allows; audio encode may use the WASM fallback |
| Firefox 130+ | Full where WebCodecs allows; H.264 encode depends on the OS |
| Older browsers | Landing pages work; the editor explains what is missing |

### 6.5 Routes on video.angyza.com
| Route | Rendering | Indexed |
| --- | --- | --- |
| `/` landing: free online video editor | Static | Yes |
| `/<task-slug>` one landing page per quick tool (section 10) | Static | Yes |
| `/templates` and `/templates/<slug>` | Static | Yes (P2) |
| `/editor` the editor (`?tool=`, `?ratio=`, `?project=`, `?library=`) | Client app shell | No (`noindex`, blocked in robots) |
| `/projects` project list | Client | No |
| `/privacy`, `/terms` link to the hub pages (redirects) | - | - |
| `/api/projects`, `/api/projects/[id]` | Route handlers | No |
| `/api/library` | Route handler | No |
| `/api/cron/keepalive` | Cron, optional (the angeyzai cron already pings Supabase) | No |
| `sitemap.xml`, `robots.txt`, `manifest.webmanifest`, `llms.txt`, OG images per page | Generated | - |

The editor needs no account. Sign in (through angyza.com, `?next=` the full URL) is offered only for cloud project
sync and the Video Library.

## 7. Data and database

The Supabase free project is shared by every tool. Migrations live in the **angeyzai** repo (hub PRD 6.10), so the
new tables ship as a new migration file there. Every table with user data references `auth.users` with
`on delete cascade` so account deletion on angyza.com removes it. RLS on all tables.

```sql
-- video_projects: timeline JSON only. Never media bytes.
create table public.video_projects (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users (id) on delete cascade,
  title         text not null default 'Untitled video' check (char_length(title) <= 120),
  schema_version integer not null,
  data          jsonb not null check (pg_column_size(data) <= 262144),   -- 256 KB cap
  width         integer not null,
  height        integer not null,
  fps           integer not null,
  duration_us   bigint not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index video_projects_user_updated_idx on public.video_projects (user_id, updated_at desc);

-- video_library: items made by Angyza AI video generation (later). Empty at launch.
create table public.video_library (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users (id) on delete cascade,
  source        text not null check (source in ('ai')),
  status        text not null default 'ready' check (status in ('pending', 'ready', 'failed', 'expired')),
  title         text check (char_length(title) <= 200),
  prompt        text check (char_length(prompt) <= 4000),
  video_url     text,          -- provider URL, short-lived; we do not host the file
  poster_url    text,
  width integer, height integer, duration_us bigint,
  expires_at    timestamptz,
  created_at    timestamptz not null default now()
);
create index video_library_user_created_idx on public.video_library (user_id, created_at desc);
```

Policies: read / insert / update / delete own rows on `video_projects`; read own and delete own on
`video_library` (inserts come from the server with the service key when generation exists).
Limits (free tier friendly): 50 cloud projects per user, 256 KB per project, saves rate-limited with the existing
`hit_rate_limit` function (30 per minute per user). Old projects are never pruned silently; the limit is shown.

Local projects (no account) live only in the browser and are not limited by us.

## 8. Analytics

Same setup as every Angyza site: shared GTM container (`NEXT_PUBLIC_GTM_ID`), GA4 property "Angyza", Consent Mode
v2 defaults before GTM, banner and choice shared on `.angyza.com`, Vercel Web Analytics and Speed Insights,
production only. Copy `src/components/analytics/*` and `src/lib/consent.ts` from the hub.

Events go through one typed helper, `trackVideo(name, params)` in `src/lib/analytics.ts`, built like
`trackPassport()` in angeyzai: an allowlist of parameter names, strings capped at 40 characters and rejected if they
contain `.` or `/`. **Never** send file names, captions, text content, URLs or anything personal.
High-frequency actions (trim, move, keyframe drags) are counted and sent once per action, debounced, and capped at
60 events per minute per tab.

GTM: one Custom Event trigger with regex `^video_` and one GA4 event tag that forwards `{{Event}}` and the allowed
parameters, so new events need no GTM change. Add the parameter names as data-layer variables once.

| Event | When | Parameters |
| --- | --- | --- |
| `video_page_cta` | A landing page CTA is clicked | `page`, `placement` |
| `video_editor_opened` | Editor ready | `entry` (landing, task_page, hub, ai_library, direct, project), `tool`, `authenticated` |
| `video_project_created` | New project | `ratio`, `resolution`, `fps`, `source` (blank, file, template, library) |
| `video_project_opened` | Existing project opened | `storage` (local, cloud) |
| `video_project_saved` | Cloud save, first per session plus every 10th | `storage` |
| `video_project_file` | Project file exported / imported | `action` |
| `video_media_imported` | Files added | `kind` (video, audio, image, gif), `count`, `duration_bucket`, `format` (mp4, mov, ...), `first` |
| `video_media_import_failed` | A file is rejected | `kind`, `reason` |
| `video_recording` | Screen / webcam / mic recording started or finished | `source`, `action`, `duration_bucket` |
| `video_edit` | Any timeline edit | `action` (split, trim, delete, ripple_delete, duplicate, move, detach_audio, ...) |
| `video_tool_used` | A clip tool is applied | `tool` (crop, rotate, flip, speed, speed_ramp, reverse, freeze, mask, chroma_key, ...) |
| `video_transition_added` | | `transition` |
| `video_effect_added` | Effect, filter or LUT | `effect` |
| `video_text_added` | Text, title or lower third | `preset` |
| `video_element_added` | Icon, emoji, shape, sticker | `kind` |
| `video_keyframe_added` | | `property` |
| `video_aspect_changed` | | `ratio`, `platform` |
| `video_captions` | Captions created | `method` (manual, import, auto), `language`, `status` |
| `video_smart_tool` | Silence removal, scene detect, background removal, noise reduction, beat detect, reframe, face blur, stabilize, motion tracking, text to speech | `tool`, `status`, `duration_bucket` |
| `video_model_download` | An in-browser model downloads the first time | `model`, `status` |
| `video_panel_opened` | Left panel tab opened | `panel` |
| `video_template_used` | | `template` |
| `video_library_opened` / `video_library_item_added` | | `count_bucket` |
| `video_stock_added` | One of AngCut's own music tracks or sound effects added | `kind` (music, sfx), `preset` (item id) |
| `video_export_started` | | `format`, `resolution`, `fps`, `ratio`, `duration_bucket`, `engine` (webcodecs, wasm) |
| `video_export_completed` | Key event | same plus `speed_ratio_bucket`, `speed_ratio` (number), `size_bucket`, `device`, `first` |
| `video_editor_ready` | Project open and painted (time to interactive) | `metric` (ready), `metric_value` (ms), `device`, `storage` |
| `video_web_vital` | Core Web Vital on a public page | `metric`, `metric_value`, `rating`, `page` (type), `device` |
| `video_export_failed` / `video_export_cancelled` | | `format`, `reason` |
| `video_audio_extracted` | | `format` |
| `video_shortcuts_opened` | | none |
| `video_error` | Unexpected engine error | `code`, `area` |
| `tool_open` | Tool switcher click (shared hub event) | `tool`, `placement` |

Hub events stay as they are: `sign_up` and `login` get `source_tool=angcut` when the visitor came from here.
Mark `video_export_completed` as a GA4 key event. Document all of this in the hub `docs/analytics.md`.

## 9. Privacy, security and limits

- Media never leaves the device. Pages say so plainly, and the privacy policy on angyza.com gets a section for
  AngCut (what is stored: project JSON for signed-in users; what is not: video, audio, images, captions text
  unless it is in a saved project).
- Models for ML features download from a pinned CDN once and are cached; the first use shows the download size.
- CSP and security headers copied from the hub, with the pinned model / wasm CDN hosts added (`connect-src`,
  `script-src 'wasm-unsafe-eval'`, `worker-src blob:`, `media-src blob:`). Keep the report-only CSP in sync.
- API: zod validation, same-origin check (allow `*.angyza.com`), per-user rate limits, RLS, never trust IDs from
  the body, service key only in `server-only` modules.
- Limits: none set by us. Practical limits shown honestly in docs: long 4K projects need a desktop with enough
  memory; very large files may need proxies.

## 10. SEO

### 10.1 Rules (same as the hub and Angyza AI)
- Every indexable page uses `pageMetadata()`: unique title, 110-165 character description, canonical, OG image
  rendered with the Sunset day style, `hreflang` when translated.
- JSON-LD through `<JsonLd/>`: `SoftwareApplication` / `WebApplication` with `offers.price = 0`,
  `applicationCategory: MultimediaApplication`, `FAQPage`, `BreadcrumbList`, `Organization` pointing to
  `https://angyza.com/#organization`.
- Each task page has unique content: what it does, a real screenshot or short looping demo (WebM/MP4, lazy,
  poster image), 3 steps, tips, limits, 5+ FAQs, related tools. No near-duplicate pages.
- Lighthouse 90+ on every landing template, CLS under 0.1; the editor bundle never loads on landing pages until
  the CTA is clicked (prefetch on hover).
- `sitemap.xml` lists every landing page; `/editor` and `/projects` are `noindex` and disallowed.
- No competitor names in copy or keywords.

### 10.2 Keyword ownership
Task keywords are owned by video.angyza.com pages. Brand, overview and how-to keywords are owned by angyza.com
(`/tools/angcut`, docs, tutorials), registered in `content/tools/angcut.ts` `keywords`.

| Page | Main keyword | Phase |
| --- | --- | --- |
| `/` | free online video editor | P1 |
| `/video-maker` | free video maker | P1 |
| `/trim-video` | trim video online | P1 |
| `/cut-video` | cut video online | P1 |
| `/merge-videos` | merge videos online | P1 |
| `/crop-video` | crop video online | P1 |
| `/resize-video` | resize video for instagram / tiktok | P1 |
| `/rotate-video` | rotate video online (flip on the same page) | P1 |
| `/video-to-gif` | video to gif | P1 |
| `/video-to-mp3` | video to mp3 / extract audio from video | P1 |
| `/mute-video` | remove audio from video | P1 |
| `/compress-video` | compress video | P1 |
| `/video-converter` | video converter (MOV to MP4, WebM to MP4 sections) | P1 |
| `/add-text-to-video` | add text to video | P1 |
| `/add-music-to-video` | add music to video | P1 |
| `/video-speed-changer` | speed up video / slow down video | P1 |
| `/tiktok-video-editor`, `/instagram-reels-editor`, `/youtube-shorts-maker` | platform editors | P2 |
| `/reverse-video` | reverse video | P2 |
| `/loop-video` | loop video | P2 |
| `/add-subtitles-to-video` | add subtitles to video | P2 |
| `/add-logo-to-video` | add logo to video | P2 |
| `/video-filters` | video filters online | P2 |
| `/blur-video` | blur part of video | P2 |
| `/green-screen-video-editor` | green screen online | P2 |
| `/split-screen-video` | split screen video maker | P2 |
| `/picture-in-picture-video` | picture in picture video | P2 |
| `/slideshow-maker` | photo slideshow with music | P2 |
| `/screen-recorder` | free screen recorder online | P2 |
| `/webcam-recorder` | webcam recorder online | P2 |
| `/voice-over-video` | add voice over to video | P2 |
| `/video-transitions` | video transitions | P2 |
| `/keyframe-animation` | keyframe video editor | P2 |
| `/templates` | video templates | P2 |
| `/auto-subtitle-generator` | auto subtitle generator | P3 |
| `/remove-silence-from-video` | remove silence from video | P3 |
| `/video-background-remover` | remove background from video | P3 |
| `/blur-face-in-video` | blur face in video | P3 |
| `/auto-reframe-video` | convert horizontal video to vertical | P3 |
| `/video-noise-reduction` | remove background noise from video | P3 |
| `/audio-cutter`, `/video-volume-booster`, `/video-frame-grabber`, `/gif-to-mp4` | long-tail tools | P3 |
| Pashto and Dari versions of the top 10 pages (`/ps/...`, `/fa/...`) | | P4 |

## 11. Changes outside this repo

| Repo | Change | Phase |
| --- | --- | --- |
| angyza (hub) | `content/tools/angcut.ts` (every field, `status: "beta"` then `"live"`), one line in `content/tools/index.ts`, new `"Video"` category in `toolSchema`, `<ToolMark slug="angcut"/>` case, screenshot targets, `content/docs/angcut/*`, tutorials, `content/changelog/angcut.ts` and its index line, `docs/analytics.md` event table, privacy policy section, README tool table, PRD update, CSP if needed. `tools.json`, sitemap, search index, `llms.txt`, home and tools pages update from the registry | P1, then every phase |
| angeyzai | Migration for `video_projects` and `video_library`, `npm run db:test` coverage. Later: "Edit in AngCut" button on generated media | P3 |
| Supabase | Auth > Redirect URLs: add `https://video.angyza.com/**` and `http://localhost:3103/**` | P1 |
| Google OAuth | Nothing new (sign in happens on angyza.com) | - |
| GTM / GA4 | `^video_` trigger and tag, data-layer variables, custom dimensions, key event `video_export_completed` | P1 |
| Vercel | New project `angyza-video`, domain `video.angyza.com`, env vars, Web Analytics, Speed Insights | P1 |
| Cloudflare DNS | `video` CNAME to Vercel (you) | P1 |
| Search Console | Add `video.angyza.com` sitemap (domain property already covers it) | P1 |

## 12. Success metrics (3 months after public launch)

| Metric | Target |
| --- | --- |
| Editor opens that import at least 1 file | 60%+ |
| Imports that end with a completed export | 35%+ |
| Export failure rate | under 3% of `video_export_started` |
| Landing pages indexed | 100% of the sitemap |
| Core Web Vitals on landing pages | "Good" |
| Editor time to interactive (P75, desktop) | under 2.5 s |
| 1080p export speed (P50, desktop Chrome) | at least 1x real time |

## 13. Decisions (answered)

1. Name: **AngCut** (proposed) or something else ("AngCut Editor" in titles only)?
2. Hub category: add a new **"Video"** category, or reuse "Utilities"?
3. Languages: English at launch and Pashto / Dari UI + top pages in Phase 4 (proposed), or all three from the start?
4. Music and sound effects: skip, or ship a small CC0 set we vet ourselves (Phase 4)?
5. Do you want a public "Templates" gallery as SEO pages (proposed P2), or keep templates inside the editor only?
6. Local dev port: `3103` (proposed; hub 3200, Angyza AI 3101, CRM 3400).
7. Should signed-in users see Angyza AI images from their existing Library in the editor too (read-only, P3)?


Answers (owner, recorded as given): 
1. Angcut or AngCut 
2. new category for video
3. all 3
4. dont skip
5. i dont have, can appeatr public and inside editor
6. yes
7. yes
How the answers are applied:

1. Name **AngCut** (slug `angcut`, domain video.angyza.com, titles "Page name | AngCut").
2. New hub category **Video**.
3. English, Pashto and Dari from Phase 1: UI strings and every public page. Pashto and Dari copy needs a native review.
4. Music and sound effects stay in Phase 4 (small vetted CC0 set).
5. Templates are both public SEO pages (gallery) and a panel inside the editor.
6. Local port 3103.
7. Signed-in users see their Angyza AI images in the editor (read-only, Phase 3).
