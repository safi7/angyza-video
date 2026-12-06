# Third-party licences

AngCut ships these libraries and fonts to the browser. All allow free commercial use. Keep this list current when
dependencies change (`node -p "require('./node_modules/<pkg>/package.json').license"`).

## Code

| Package | Licence | Notes |
| --- | --- | --- |
| mediabunny | MPL-2.0 | Media demux, decode, encode, mux. Unmodified; MPL applies per file, so our own code stays ours. |
| @mediabunny/aac-encoder | MPL-2.0 | Contains a WASM build of FFmpeg's AAC encoder (FFmpeg: LGPL-2.1+). Loaded only when the browser has no AAC encoder. |
| @mediabunny/mp3-encoder | MPL-2.0 | Contains a WASM build of the [LAME MP3 Encoder](https://lame.sourceforge.io/) (LGPL). Loaded only for MP3 export. |
| gifenc | MIT | GIF export. |
| heic2any | MIT | HEIC photo import. |
| zustand, immer | MIT | Editor state and undo. |
| lucide, lucide-react | ISC | UI icons and the icon elements users add to videos. |
| next, react, next-intl, zod, @supabase/* | MIT | App framework. |
| @huggingface/transformers | Apache-2.0 | Runs speech models in the browser (auto captions). |
| onnxruntime-web | MIT | Model runtime used by Transformers.js. Its WASM files load from cdn.jsdelivr.net, pinned to the installed version. |
| @shiguredo/rnnoise-wasm | Apache-2.0 | Noise reduction (a WASM build of Xiph's RNNoise, BSD-3-Clause). Bundled in the worker chunk. |
| @mediapipe/tasks-vision | Apache-2.0 | Face detection and person segmentation (face blur, reframe, background removal). Its WASM runtime is served from this site (`public/vendor/mediapipe/<version>`, copied by `scripts/copy-vision.mjs`, not committed). |

## Models

Downloaded by the user's browser on first use (Whisper from a pinned revision on the Hugging Face hub; the MediaPipe
models from this site), then cached. Nothing the user records or imports is sent anywhere.

| Model | Licence | Used for |
| --- | --- | --- |
| OpenAI Whisper base, ONNX 8-bit (`onnx-community/whisper-base_timestamped` @ `608c49e`) | MIT | Auto captions, "Fast" (80 MB) |
| OpenAI Whisper small, ONNX 8-bit (`onnx-community/whisper-small_timestamped` @ `65caa70`) | MIT | Auto captions, "Accurate" (252 MB) |
| Kokoro-82M v1.0, ONNX 8-bit (`onnx-community/Kokoro-82M-v1.0-ONNX` @ `1939ad2`, model and `voices/*.bin`) | Apache-2.0 | Voice from text (92 MB, plus 0.5 MB a voice) |
| CMU Pronouncing Dictionary (`cmusphinx/cmudict` @ `7479086`, via jsDelivr) | BSD-style (CMU) | Voice from text: how English words are said (3.6 MB) |
| MediaPipe BlazeFace short range, float16 v1 (`public/models/mediapipe/blaze_face_short_range.tflite`, sha256 `b4578f35…`) | Apache-2.0 | Face blur, reframe to 9:16 (230 KB) |
| MediaPipe Selfie Segmenter, float16 v1 (`public/models/mediapipe/selfie_segmenter.tflite`, sha256 `191ac952…`) | Apache-2.0 | Background removal (250 KB) |

Music and sound effects in the Audio panel ("Free music and sounds") are synthesised in the browser by AngCut's own
code (`src/engine/audio/stock.ts`): oscillators, filtered noise and a generated reverb, with no samples or recordings
from anyone else. Users may use them in any video, including commercial and monetised ones, without credit.

The voice tool turns text into speech sounds with AngCut's own code (`src/engine/tts/g2p.ts`); it does not use
espeak-ng or any phonemizer under the GPL.

Pause, beat and scene detection (`src/engine/analysis.ts`) are AngCut's own code; the beat tracker follows the
published method of Ellis (2007). Transition and effect shaders, stickers, templates and the audio effects (EQ, compressor, echo, reverb, pitch,
loudness meter) are AngCut's own code. Some transition ideas follow gl-transitions (MIT); no gl-transitions source is
copied. User-imported LUTs and fonts stay on the user's device and are the user's responsibility.

The LGPL parts are separate WASM modules loaded at run time and not modified, which meets the LGPL's relinking terms.
If we ever patch them, publish the patched source.

## Fonts

| Font | Licence |
| --- | --- |
| Sora, Vazirmatn (UI) | OFL-1.1 |
| Inter, Lato, Montserrat, Poppins, Roboto, Open Sans, Oswald, Bebas Neue, Playfair Display, Merriweather, Anton, Pacifico, Lobster, Dancing Script, Vazirmatn (text in videos) | OFL-1.1 |
| Permanent Marker (text in videos) | Apache-2.0 |

Fonts are self-hosted from `public/fonts` (copied from @fontsource by `scripts/copy-fonts.mjs`). Text rendered into an
exported video is not a font redistribution, so users can use these fonts in their videos freely.
