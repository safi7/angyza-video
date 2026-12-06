/**
 * In-browser models. Each is pinned to one revision on the Hugging Face hub (the "pinned CDN" in the PRD), so the
 * files never change under us, and the browser caches them after the first download. Sizes are the bytes the
 * browser downloads the first time, shown to the user before they say yes. Licences: docs/licenses.md.
 */

export type WhisperModelId = "fast" | "accurate";

export const WHISPER_MODELS: Record<WhisperModelId, { repo: string; revision: string; mb: number }> = {
  /** Whisper base, 8-bit. Good for clear speech in big languages. */
  fast: { repo: "onnx-community/whisper-base_timestamped", revision: "608c49e61301901684bc36cac8f74b95ff6b5a8e", mb: 80 },
  /** Whisper small, 8-bit. Slower; better for accents, noise and smaller languages like Pashto and Dari. */
  accurate: { repo: "onnx-community/whisper-small_timestamped", revision: "65caa70f294b46e1c33ff820aae6b16d048ab818", mb: 252 },
};

/**
 * Languages offered for captions (Whisper codes). Dari is written in Persian script and Whisper treats it as
 * Persian ("fa"). "auto" lets the model guess from the first 30 seconds.
 */
export const CAPTION_LANGUAGES = ["auto", "en", "ps", "fa", "ar", "ur", "hi", "tr", "es", "fr", "de", "pt", "ru", "zh", "ja", "ko", "it", "nl", "id", "uz", "tg"] as const;
export type CaptionLanguage = (typeof CAPTION_LANGUAGES)[number];

/**
 * MediaPipe runtime (WASM), served from this site: scripts/copy-vision.mjs copies it from the installed
 * @mediapipe/tasks-vision before dev and build. Paths are from the site root (the worker adds the origin).
 */
export const VISION_WASM = "/vendor/mediapipe/1.3.0";

/** MediaPipe models (Apache-2.0), committed in public/models/mediapipe (from the "/1/" version of each model). */
export const VISION_MODELS = {
  /** BlazeFace short range (float16, v1): faces within a few metres of the camera. 230 KB. */
  face: "/models/mediapipe/blaze_face_short_range.tflite",
  /** Selfie segmenter (float16, v1): which pixels are a person. 250 KB. */
  person: "/models/mediapipe/selfie_segmenter.tflite",
} as const;
/** First-use download for the vision tools (runtime + models), in MB, shown before it starts. */
export const VISION_DOWNLOAD_MB = 16;

/**
 * Text to speech: Kokoro-82M v1.0 (Apache-2.0), 8-bit ONNX, about 92 MB, plus one 0.5 MB file per voice. English only.
 * Pronunciations come from the CMU Pronouncing Dictionary (BSD-style licence, 3.6 MB), pinned to one commit.
 */
export const TTS_MODEL = { repo: "onnx-community/Kokoro-82M-v1.0-ONNX", revision: "1939ad2a8e416c0acfeecc08a694d14ef25f2231", mb: 96 } as const;
export const TTS_DICT_URL = "https://cdn.jsdelivr.net/gh/cmusphinx/cmudict@74790861f652b15e4ac49015a90074ad62a27690/cmudict.dict";

/** Voices offered (American and British English, two of each). Names are the model's voice files. */
export const TTS_VOICES = [
  { id: "af_heart", accent: "us", gender: "f" },
  { id: "am_michael", accent: "us", gender: "m" },
  { id: "bf_emma", accent: "gb", gender: "f" },
  { id: "bm_george", accent: "gb", gender: "m" },
] as const;
export type TtsVoiceId = (typeof TTS_VOICES)[number]["id"];
