/**
 * Read a file the user dropped: what it is, how long, how big. Video and audio go through Mediabunny
 * (WebCodecs); images through createImageBitmap (HEIC converted first).
 */
import { ALL_FORMATS, BlobSource, Input } from "mediabunny";
import { uid } from "../timeline";
import { gifToVideo, isGif } from "./gif";
import type { MediaItem } from "../types";

export class ImportError extends Error {
  constructor(public reason: "unsupported" | "codec" | "empty" | "read") {
    super(reason);
  }
}

const IMAGE_EXT = /\.(png|jpe?g|webp|gif|svg|avif|bmp|heic|heif)$/i;
const AUDIO_EXT = /\.(mp3|wav|m4a|aac|ogg|oga|opus|flac)$/i;

export function formatOf(name: string) {
  return (name.match(/\.([a-z0-9]{2,5})$/i)?.[1] ?? "other").toLowerCase();
}

export function isHeic(file: File) {
  return /image\/hei[cf]/i.test(file.type) || /\.(heic|heif)$/i.test(file.name);
}

/** HEIC to JPEG (only browsers that can't show HEIC need this). */
export async function normaliseImage(file: File): Promise<File> {
  if (!isHeic(file)) return file;
  const { default: heic2any } = await import("heic2any");
  const out = await heic2any({ blob: file, toType: "image/jpeg", quality: 0.92 });
  const blob = Array.isArray(out) ? out[0]! : out;
  return new File([blob], file.name.replace(/\.(heic|heif)$/i, ".jpg"), { type: "image/jpeg" });
}

export async function loadBitmap(file: File): Promise<ImageBitmap> {
  if (/svg/i.test(file.type) || /\.svg$/i.test(file.name)) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.decoding = "async";
      img.src = url;
      await img.decode();
      const w = img.naturalWidth || 1024;
      const h = img.naturalHeight || 1024;
      const scale = Math.max(1, 2048 / Math.max(w, h));
      const c = new OffscreenCanvas(Math.round(w * scale), Math.round(h * scale));
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      return await createImageBitmap(c);
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  return createImageBitmap(file, { imageOrientation: "from-image" });
}

export async function probeFile(original: File): Promise<{ item: MediaItem; file: File }> {
  if (original.size === 0) throw new ImportError("empty");
  // Animated GIFs are kept as a video (with their see-through parts); still GIFs stay images.
  const gifVideo = isGif(original) ? await gifToVideo(original) : null;
  const file = gifVideo ?? original;
  const displayName = original.name;
  const looksImage = file.type.startsWith("image/") || IMAGE_EXT.test(file.name);
  if (looksImage) {
    let img: File;
    try {
      img = await normaliseImage(file);
    } catch {
      throw new ImportError("codec");
    }
    let bmp: ImageBitmap;
    try {
      bmp = await loadBitmap(img);
    } catch {
      throw new ImportError("codec");
    }
    const item: MediaItem = {
      id: uid("m_"),
      kind: "image",
      name: file.name,
      mime: img.type,
      size: img.size,
      duration: 0,
      width: bmp.width,
      height: bmp.height,
      rotation: 0,
      hasVideo: true,
      hasAudio: false,
      storeKey: "",
      addedAt: Date.now(),
    };
    item.storeKey = item.id;
    bmp.close();
    return { item, file: img };
  }

  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    if (!(await input.canRead().catch(() => false))) throw new ImportError("unsupported");
    const video = await input.getPrimaryVideoTrack();
    const audio = await input.getPrimaryAudioTrack();
    const videoOk = video ? await video.canDecode() : false;
    const audioOk = audio ? await audio.canDecode() : false;
    if (!videoOk && !audioOk) throw new ImportError(video || audio ? "codec" : "unsupported");
    const seconds = await input.computeDuration();
    if (!seconds || !Number.isFinite(seconds)) throw new ImportError("read");
    const isAudio = !videoOk || (!video && AUDIO_EXT.test(file.name));
    let width = 0;
    let height = 0;
    let rotation = 0;
    if (video && videoOk) {
      rotation = await video.getRotation();
      const w = await video.getSquarePixelWidth();
      const h = await video.getSquarePixelHeight();
      width = rotation % 180 === 0 ? w : h;
      height = rotation % 180 === 0 ? h : w;
    }
    const item: MediaItem = {
      id: uid("m_"),
      kind: isAudio ? "audio" : "video",
      name: displayName,
      mime: file.type,
      size: file.size,
      duration: Math.round(seconds * 1_000_000),
      width,
      height,
      rotation,
      hasVideo: !isAudio,
      hasAudio: audioOk,
      storeKey: "",
      addedAt: Date.now(),
    };
    item.storeKey = item.id;
    return { item, file };
  } catch (e) {
    if (e instanceof ImportError) throw e;
    throw new ImportError("read");
  } finally {
    input.dispose();
  }
}
