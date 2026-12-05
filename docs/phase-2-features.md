# AngCut Phase 2: what ships

Everything in [phase-1-features.md](phase-1-features.md) plus the list below. Page copy, docs, tutorials and the hub
tool page may only claim what is on these two lists. Anything else in [PRD.md](PRD.md) is "coming later".

Same promises as Phase 1: free, no watermark, no export limits, no account. Video, audio, images, fonts, LUTs and
recordings never leave the device; they are processed in the browser and kept in its private storage (OPFS).

## Editor
- **Keyframes** on position, scale, rotation, opacity, crop, mask, volume, pan, colour adjustments, filter and effect
  amounts, chroma key similarity, text size, letter spacing and curve, shape and element size, adjustment areas.
  Easing: linear, ease in, ease out, ease in and out, hold, back, bounce, elastic, custom cubic bezier. Diamonds on the
  selected clip in the timeline (drag to move), previous / next keyframe (`Alt+←` / `Alt+→`).
- **Animation presets**: in (fade, slide up / down / left / right, zoom in / out, pop, bounce, spin, drop), out (the same
  set without bounce), motion over the clip (slow zoom in / out, pan left / right, pulse, wiggle, spin, float, heartbeat).
- **Transitions (46)**: the Phase 1 six plus zoom in / out, spin, whip pan, blur, glitch, RGB split, iris, circle close,
  clock wipe, heart, doorway, cube, page curl, ripple, swirl, mosaic, luma wipe, film burn, light leak, flash, squeeze,
  stretch, morph, diamond, barn door, blinds, checkerboard, pixelize, cross zoom, wind, dreamy, burn, dots, warp,
  bounce, through grey, window slices, angular, pinwheel. "Apply to every cut" with one type or a random one per cut.
- **Effects (15)**: blur, sharpen, vignette, film grain, glow, pixelate, mirror, kaleidoscope, glitch, RGB split, VHS,
  old film, shake, zoom punch-in, light leak. Each with an amount (keyframable).
- **Filters (31)** with a strength slider; **LUT import** (`.cube`, 3D, up to 65 points) with a strength slider.
- **Adjustment layers**: colour, filter and effects for everything below, for the whole frame or an area (rectangle or
  ellipse, feathered, movable and keyframable). This is how "blur or pixelate part of a video" works.
- **Masks**: rectangle, ellipse, linear, band, heart, star; feather, invert; every value keyframable.
- **Blend modes (13)**: normal, multiply, screen, overlay, soft light, hard light, add, difference, exclusion, darken,
  lighten, colour dodge, colour burn.
- **Green screen** (chroma key): green, blue or any colour; similarity, edge softness, colour spill.
- **Layouts**: picture-in-picture in 4 corners; split screen side by side, top and bottom, 3 columns, 3 rows, one on top
  with two below, grid of 4.
- **Background**: colour, blurred video, gradient (two colours and angle) or a photo (optionally blurred).
- **Speed**: constant 0.1x to 16x, speed ramps (montage, hero, bullet, flash in, flash out, or a custom curve), keep
  voice pitch, **reverse** (a reversed copy is made in the browser), **freeze frame** (hold a frame for a set time),
  **loop** a clip 2, 3, 4 or 6 times.
- **Timeline**: ripple, roll, slip and slide edit modes (`B`, `R`, `Y`, `U`; `V` to select), close gaps, select
  everything after the playhead (`Shift+A`), markers with labels and colours (`M`, `[` / `]`, snapping to markers),
  group and ungroup (`Ctrl+G` / `Ctrl+Shift+G`), track solo and lock, replace a clip's file and keep its edits.
- **Text**: gradient fill, glow, curved text, mixed styles in one box (bold, italic, highlight, colour per word), text
  animations (typewriter, word by word, letter by letter, highlight, bounce, slide; out: typewriter, word by word,
  letter by letter), title templates and lower thirds, upload your own font (TTF, OTF, WOFF, WOFF2).
- **Captions**: a captions track; add lines by hand, edit, split and merge lines; import SRT / VTT; export SRT / VTT;
  6 styles for all lines (classic, box, outline, word highlight, pop, emoji accents) with font, size, colours, position
  and capital letters; burn them into the video, save them as a file, or both. Word highlight spreads words over the
  line when there are no word timings.
- **Audio**: pan (keyframable), volume keyframes, normalize loudness (social / video -14, podcast -16, broadcast -23
  LUFS), peak limiter on the mix, sound presets (clear voice, bass boost, treble boost, telephone, radio), compressor,
  echo, reverb, pitch shift (±12 semitones), voice changer (deep, high, robot). The preview plays the same mix as the
  export.
- **Recording**: screen (a tab, window or the whole screen, with its sound where the browser allows), webcam,
  screen + webcam (webcam as a round bubble in the corner), microphone. **Voice over** at the playhead with a 3-second
  countdown and a live level meter; the video plays without sound while you speak. Recording needs a recent Chrome or
  Edge on a computer; other browsers may not offer screen recording.
- **Elements**: arrows (single, double), frames (square, rounded), triangle, star, speech bubble, 12 stickers with your
  own words, progress bar / line / ring, countdown.
- **Templates (8)**: intro, outro, title card, lower third, quote, product promo, slideshow, podcast clip. Added at the
  playhead as grouped clips; `?template=<id>` opens a new project with one.
- **Project files**: save the project as an `.avproj` file (timeline only, no media) and open it on another device;
  missing files are found again by name, size and length ("Find files" picks several at once).
- **Guides**: TikTok, Reels and Shorts safe areas, rule of thirds, title safe. Preview only; never exported.

## Export
- **Keep editing while it exports**: close the dialog and the export continues; progress and cancel in the top bar;
  a browser notification when it finishes (if allowed).
- **Codecs**: H.264, and HEVC (H.265) and AV1 where the browser can encode them; VP9 (and AV1) for WebM.
- **Captions**: burn in, a separate SRT or VTT file, or both.

## Task pages (Phase 2)
| Page | Tool id | What opens |
| --- | --- | --- |
| `/tiktok-video-editor` | tiktok | 9:16 TikTok canvas with safe areas |
| `/instagram-reels-editor` | reels | 9:16 Reels canvas with safe areas |
| `/youtube-shorts-maker` | shorts | 9:16 Shorts canvas with safe areas |
| `/reverse-video` | reverse | Clip selected, Reverse ready |
| `/loop-video` | loop | Clip selected, Repeat ready |
| `/add-subtitles-to-video` | add-subtitles | Captions panel |
| `/add-logo-to-video` | add-logo | Logo button: image placed top right for the whole video |
| `/video-filters` | filters | Filters panel, clip selected |
| `/blur-video` | blur | Effects panel (blur an area) |
| `/green-screen-video-editor` | green-screen | Clip selected, Green screen in the inspector |
| `/split-screen-video` | split-screen | Effects panel (layouts) |
| `/picture-in-picture-video` | pip | Effects panel (layouts) |
| `/slideshow-maker` | slideshow | Make slideshow button |
| `/screen-recorder` | screen-recorder | Record panel |
| `/webcam-recorder` | webcam-recorder | Record panel |
| `/voice-over-video` | voice-over | Record panel |
| `/video-transitions` | transitions | Transitions panel |
| `/keyframe-animation` | keyframes | Clip selected, keyframe guide |
| `/templates` and `/templates/<slug>` | templates | Templates panel, or a new project from the template |

## Still coming later (do not claim yet)
Auto captions (speech to text), caption translation, silence removal, scene detection, beat detection, background
removal without a green screen, face blur that follows faces, smart reframe, noise reduction, auto ducking, curve
(graph) editor, colour wheels and curves, compound clips, transparent and image-sequence export, proxies, cloud
projects, Video Library, phone layout, offline app, music library, stabilization, motion tracking, text to speech.
