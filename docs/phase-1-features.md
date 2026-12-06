# AngCut Phase 1: what ships

The exact feature list for the Phase 1 beta. Page copy, docs, tutorials and the hub tool page may only claim what
is on this list. Anything else in [PRD.md](PRD.md) is "coming later" and is not mentioned as available.

- **Name**: AngCut (never ANGCUT, Angcut, Ang Cut, AngCut AI). Site: video.angyza.com. Hub slug: `angcut`.
- **Price**: free. No watermark. No export limits. No account needed to edit.
- **Privacy**: video, audio and image files never leave the device. They are read and processed in the browser.
  To reopen a project after a reload, AngCut keeps a copy of the imported files in the browser's private site
  storage (Origin Private File System) on that device. Deleting a project deletes those copies. Nothing is uploaded.
- **Languages**: the editor and the public pages are in English, Pashto and Dari.
- **Browsers**: recent Chrome, Edge, Safari 17+ and Firefox 130+ on a computer. Phones and tablets can open it, but
  the phone layout comes later; a computer is recommended.

## Editor
- **Import**: drag and drop or pick files. Video: MP4, MOV, WebM, MKV (when the browser can decode the codec).
  Audio: MP3, WAV, M4A, AAC, OGG, FLAC. Images: PNG, JPG, WebP, GIF (still image), SVG, HEIC.
  (Phase 3: animated GIFs now import as video clips; see phase-3-features.md.)
- **Media panel**: thumbnails, duration, search, add to timeline with a click or by dragging.
- **Projects**: saved in the browser automatically. Projects page with recent projects, rename, duplicate, delete.
- **Undo and redo** (up to 200 steps).
- **Timeline**: several video, image, text and audio tracks. Move, trim from either edge, split at the playhead,
  delete, ripple delete (closes the gap), duplicate, copy and paste, select many clips, snapping (on/off),
  timeline zoom, frame-by-frame stepping, mute and hide a track, detach audio from a video clip.
- **Canvas size**: presets 16:9 (YouTube), 9:16 (TikTok, Reels, Shorts), 1:1, 4:5 (Instagram feed), 4:3, 3:4,
  2:3 (Pinterest), 21:9, 1.91:1 (Facebook, LinkedIn); custom width and height; resolution 480p, 720p, 1080p,
  1440p, 4K; frame rate 24, 25, 30, 50, 60. Background for empty areas: a colour or a blurred copy of the video.
- **Clip tools**: position, scale, rotation, opacity (with handles on the preview and number fields), fit / fill /
  stretch, crop, rotate 90°, flip horizontal and vertical, speed 0.1x to 16x (sound pitch changes with speed).
- **Colour**: brightness, contrast, saturation, exposure, temperature, tint, hue, vignette and 10 filter presets with
  an intensity slider.
- **Transitions** (6): cross dissolve, fade through black, fade through white, wipe, slide, push. Duration setting.
- **Animations**: fade in, fade out, zoom in, zoom out (Ken Burns for photos), slide in.
- **Text**: 16 free fonts, size, bold, italic, colour, alignment, letter spacing, line height, outline, shadow,
  background box. Text presets: title, subtitle, caption, lower label.
- **Elements**: icons, emoji, shapes (rectangle, rounded rectangle, circle, line).
- **Audio**: several audio tracks, volume 0-400%, fade in and fade out, mute, waveforms on clips.
- **Keyboard shortcuts** with a shortcuts sheet (press `?`).

## Export
- **Video**: MP4 (H.264 + AAC) and WebM (VP9 + Opus). Resolution, frame rate, quality (smaller file, balanced,
  high), file size estimate, progress and cancel. Export the whole project or an in/out range.
- **Compress**: pick a target file size (for example 25 MB) and AngCut sets the bitrate.
- **GIF**: width and frame rate options.
- **Audio only**: MP3, WAV, M4A (AAC), OGG (Opus). This is how "extract audio" and "video to MP3" work.
- **Still frame**: PNG or JPG of the current frame.
- Convert between formats by importing a file and exporting it in another format (MOV, WebM, MKV to MP4; MP4 to WebM).

## Task pages (each opens the editor with the right tool ready)
| Page | Tool id | What opens |
| --- | --- | --- |
| `/` | edit | Full editor |
| `/video-maker` | edit | Full editor (photos, clips, text and music into a video) |
| `/trim-video` | trim | Trim guide card |
| `/cut-video` | cut | Split and delete guide card |
| `/merge-videos` | merge | Import many files; they go one after another |
| `/crop-video` | crop | Crop tool |
| `/resize-video` | resize | Canvas size presets |
| `/rotate-video` | rotate | Rotate and flip |
| `/video-to-gif` | to-gif | Export set to GIF |
| `/video-to-mp3` | to-mp3 | Export set to audio (MP3) |
| `/mute-video` | mute | Mutes the clip audio |
| `/compress-video` | compress | Export with target file size |
| `/video-converter` | convert | Export format picker |
| `/add-text-to-video` | add-text | Text panel |
| `/add-music-to-video` | add-music | Audio import and volume |
| `/video-speed-changer` | speed | Speed control |

## Coming later (do not claim yet)
Keyframes, more transitions, effects, masks, green screen, reverse, freeze frame, speed ramps, captions and
subtitles, auto captions, voice over, screen and webcam recording, templates, background removal, silence removal,
noise reduction, cloud projects, Video Library, phone layout, offline app, music library.
