# AngCut Phase 4: what ships

Everything in [phase-1-features.md](phase-1-features.md), [phase-2-features.md](phase-2-features.md) and
[phase-3-features.md](phase-3-features.md) plus the list below. Page copy, docs, tutorials and the hub tool page may
only claim what is on these four lists. The work log is [phase-4-progress.md](phase-4-progress.md).

Same promises as before: free, no watermark, no export limits, no account needed to edit. Video, audio, images and
the text people type never leave the device. The only things downloaded are models and data files (once, then
cached).

## Steady and follow (Inspector > Smart tools, on a selected video clip)
- **Stabilize**: Light / Medium / Strong. Smooths out shaky handheld video by zooming in a little and moving the
  picture against the shake (Strong smooths more and zooms in more). Works best on one continuous shot; with cuts in
  the clip each shot is smoothed on its own. Slow pans and walks are kept. Analysis takes a few seconds per minute of
  video; changing the strength afterwards is instant. "Turn off" removes it. A stabilized clip shows a "Steady" badge
  on the timeline. Can't be combined with reverse or background removal.
- **Follow motion**: put the playhead (the pink line) on the clip, choose **Blur**, **Text** or **Sticker**, press
  **Draw a box to follow** and drag a box around something that moves (a face, a car, a sign). The blur, text or
  sticker follows it from the playhead to the end of the clip as keyframes you can edit. If it's lost (a cut, or it
  leaves the picture), AngCut says how long it followed it; draw a new box there to go on. Copy may say "follow a
  moving object", not "tracks anything perfectly".

## Audio panel
- **Free music and sounds**: 6 music tracks (Sunny Steps, upbeat; Late Night, lo-fi; Calm Waters, calm; Big Moment,
  cinematic; Clean Slate, bright; Street Pulse, hip-hop; about 1 minute each) and 12 sound effects (Whoosh, Swish, Pop,
  Click, Ding, Chime, Riser, Impact, Glitch, Camera shutter, Typing, Success). Press play to hear it, + to add it at
  the playhead. Made by AngCut, free to use in any video, including for work and monetised channels, with no credit
  needed. Copy may say "a small set of free music and sound effects", not "a music library".
- **Voice from text**: type up to 3,000 characters of **English**, pick a voice (Heart and Michael, American; Emma and
  George, British), set the speed (0.7x to 1.4x) and press **Make voice**. The speech is made in the browser and
  added at the playhead as an audio clip. The first time, the voice model downloads once (96 MB); then it works
  offline. English only: do not claim Pashto or Dari voices.

## Keyboard timeline
- **Tab** into the timeline, then **← → ↑ ↓** to move between clips (the focused clip is selected).
- **,** and **.** move the selected clip 1 frame (**Shift**: 1 second); **Q** / **W** trim its start or end to the
  playhead; **Enter** moves the playhead to it; **Delete** removes it. All are in the shortcuts list (`?`).
- Screen readers hear each clip's name, start and end.

## Faster and more browsers
- The editor loads faster: panels, export and smart tools load when first used.
- **Recording in Safari**: screen, webcam, microphone and voice-over recording now work in Safari 17+ too (as well as
  Chrome, Edge and Firefox).
- When a browser can't keep copies of files (some private windows), AngCut says so once: the project works until the
  tab closes.

## Task pages (en / ps / fa, each opens the editor ready for the job)
| Page | Opens | Main keyword |
| --- | --- | --- |
| `/stabilize-video` | Smart tools, scrolled to Stabilize, first clip selected | stabilize video |
| `/text-to-speech-video` | Audio panel with Voice from text on top | text to speech video |
| `/motion-tracking-video` | Smart tools, scrolled to Follow motion, first clip selected | motion tracking video |
| `/free-music-for-videos` | Audio panel, Free music and sounds on Music | free music for videos |
| `/sound-effects-for-video` | Audio panel, Free music and sounds on Sound effects | sound effects for video |

These pages carry a longer "guide" (2-4 sections of plain how-to text) under the features, and their JSON-LD lists
the features as `featureList`. Any task page can have a guide (`guide` in `TaskCopy`, checked by `check:content`).

## Still coming later (do not claim yet)
Caption translation, voices in Pashto and Dari, a large music library, sharing media through the cloud.
