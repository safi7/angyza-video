# AngCut Phase 3: what ships

Everything in [phase-1-features.md](phase-1-features.md) and [phase-2-features.md](phase-2-features.md) plus the list
below. Page copy, docs, tutorials and the hub tool page may only claim what is on these three lists. Anything else in
[PRD.md](PRD.md) is "coming later". The work log is [phase-3-progress.md](phase-3-progress.md).

Same promises as before: free, no watermark, no export limits, no account needed to edit. Video, audio, images, fonts,
LUTs and recordings never leave the device. The smart tools below run in the browser; the only things downloaded are
the models (once, then cached). Cloud projects (signed-in users only) store the timeline JSON, never media.

## Smart tools (Inspector > Smart tools, on a selected video or audio clip)
Each tool first marks what it found on the timeline, then applies it in one step that `Ctrl+Z` undoes.
- **Remove pauses**: Gentle / Normal / Tight. Finds the quiet parts between sentences (red on the timeline) and cuts
  them out; later clips on unlocked tracks, music, titles, captions and markers move left to stay in sync. The level
  adapts to the recording.
- **Beats**: finds the tempo (BPM) and the beats of music (green on the timeline). Add beat markers (every beat, every
  2nd or every 4th), or **Cut clips to the beat**: the clips on the main track get lengths so each cut lands on a beat.
  Speech and noise give "No steady beat found".
- **Scene changes**: finds where the picture cuts to a new shot (orange on the timeline). Big changes / Normal / Small
  changes. Split the clip at the found times.
- **Reduce background noise**: Off / Light / Strong. RNNoise removes hum, fans, traffic and room noise from speech. A
  cleaned copy of the sound is made once (in the browser) and used by preview, export and captions.
- **Lower under speech** (auto ducking, clips on audio tracks): A little / Medium / A lot (50 / 25 / 12 % volume). Writes
  volume keyframes that dip the music wherever someone speaks in the other clips. Remove deletes them.
- **Remove background** (video clips): keeps the people and makes the rest see-through, no green screen needed. Put the
  clip above a new background (photo, colour or video). Made for people seen from about the waist up. "Bring background
  back" restores it. Can't be combined with reverse.
- **Blur faces** (video clips): Blur or Pixelate. Finds the faces and covers each with a blur that follows it, one layer
  per face above the clip (move or delete each). A face seen side-on for long or very small can be missed: play it
  through and cover it with "Blur an area".
- **Reframe to 9:16** (video clips): makes a landscape canvas tall (9:16) and moves the clip so the main face stays in
  the middle. No face found: nothing changes.
- The vision tools (background, faces, reframe) download about 16 MB once (runtime and models, served from AngCut).
  Background removal takes about as long as the clip.

## Auto captions (Captions panel > Auto captions)
- Listens to the timeline's sound and writes caption lines with each word timed (Whisper, in the browser).
- **Spoken language**: Detect the language, English, Pashto, Dari / Persian, Arabic, Urdu, Hindi, Turkish, Spanish,
  French, German, Portuguese, Russian, Chinese, Japanese, Korean, Italian, Dutch, Indonesian, Uzbek, Tajik. Dari uses
  Whisper's Persian.
- **Speech model**: Fast (80 MB) or Accurate (252 MB; chosen automatically for Pashto and Dari). Downloaded once on
  first use, then works offline.
- Replaces the existing caption lines (undo brings them back). Lines follow the timeline after cuts and pause removal.
  Then edit, style, burn in or save as SRT / VTT as in Phase 2.
- Pashto and Dari: offered and work, but quality is not yet checked on real speech by a native speaker. Do not claim
  they are accurate; say "check the lines".

## Colour and animation
- **Curves** (All, Red, Green, Blue; click to add a point, drag, double-click to remove) and **Colour wheels**
  (Shadows, Midtones, Highlights: drag the dot to tint, slider for brightness) in Inspector > Curves and colour wheels
  on video clips, photos and adjustment layers.
- **Custom easing curve** for keyframes: drag the two handles of a bezier curve, with presets (Smooth, Snappy, Slow
  start, Overshoot).
- **Compound clips**: select clips > Make compound clip (`Alt+G`) packs them into one clip that moves, trims and takes
  colour, effects and animation as a whole; Break apart puts them back.

## Export
- **See-through background** (Export > Video > WebM): VP9 with alpha, for overlays in other editors. Chrome and Edge.
- **Image sequence** (Export > Frame > Image sequence): numbered PNG files in one ZIP at 12, 24, 25 or 30 frames a
  second, optionally see-through. Export > Frame > This frame still saves one PNG or JPG at the canvas size.

## Import
- **Animated GIFs** become video clips on import (WebCodecs ImageDecoder, stored as VP9 WebM with alpha). They keep
  the GIF's own frame timings (delays under 20 ms count as 100 ms, as in browsers), its size (at most 1920 px on the
  long side) and its see-through parts. The media list still shows the `.gif` name. The clip plays once; repeat it
  with Repeat (2x, 3x, 4x, 6x). A one-frame GIF, or a browser without ImageDecoder / VP9 encoding, gives a still image
  as before. Export as MP4, WebM, or WebM with See-through background to keep transparency. Converted in the browser.

## Working with big files
- **Smooth editing** (Inspector with nothing selected, on by default): videos above 1080p (or very high bitrate) play
  from a 720p light copy made in the background. Export always uses the original at full quality.

## Accounts, cloud and Angyza
- **Cloud projects** (optional, signed in with an Angyza account): the project's timeline is copied to the cloud a few
  seconds after each save; media stays on the device (open it on another device and find the files again). Up to 50
  cloud projects. Status in the top bar (Saved in this browser / Saving / Saved to cloud / Offline). When a newer
  version was saved on another device: Keep this version or Open the newer version. `/projects` lists cloud projects.
- **Video Library** (Library panel, signed in): videos and images you made with Angyza AI; click one to add it (it is
  copied into this browser).

## Devices
- **Phone and tablet layout** (verified in Chrome): under 768 px wide, a tab bar under the timeline opens each panel
  in a bottom sheet; "Edit" opens the clip settings when a clip is selected, "Settings" (project settings) when nothing
  is selected. Compact top bar; pinch to zoom the timeline. Trim / split, add text, add music and export work end to end
  on a 390 px wide screen. Tablets (768 to 1023 px) keep the left panel; clip settings open as a drawer from the sliders
  button in the top bar. Copy may say AngCut works on phones and tablets; for very precise timeline work a bigger screen
  is still easier.
- **Installable app and offline**: Project file menu > Install AngCut (when the browser offers it). After the first
  visit the editor opens offline; downloaded models keep working offline. Cloud saving and the Library need a
  connection.

## Task pages (Phase 3)
| Page | Tool id | What opens |
| --- | --- | --- |
| `/auto-subtitle-generator` | add-subtitles | Captions panel (Auto captions) |
| `/remove-silence-from-video` | edit | Full editor; Smart tools > Remove pauses on the selected clip |
| `/video-background-remover` | edit | Full editor; Smart tools > Remove background |
| `/blur-face-in-video` | blur | Effects panel, clip selected; Smart tools > Blur faces |
| `/auto-reframe-video` | edit | Full editor; Smart tools > Reframe to 9:16 |
| `/video-noise-reduction` | edit | Full editor; Smart tools > Reduce background noise |
| `/audio-cutter` | trim | Trim guide card; export as audio |
| `/video-volume-booster` | edit | Full editor; Audio > Volume up to 400 % |
| `/video-frame-grabber` | edit | Full editor; Export > Frame |
| `/gif-to-mp4` | convert | Export set to video; the dropped GIF becomes a video clip |

## Still coming later (do not claim yet)
Caption translation, music library, stabilization, motion tracking (other than face blur),
text to speech, sharing media through the cloud. (Phase 4 ships stabilization, motion tracking, text to speech and
a small music and sound set: see [phase-4-features.md](phase-4-features.md).)
