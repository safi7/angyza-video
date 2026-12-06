/**
 * Animated GIFs become videos on import: each frame is decoded with WebCodecs' ImageDecoder and encoded as VP9 in
 * WebM with alpha (see-through parts of the GIF stay see-through), with the GIF's own frame timings. A GIF with one
 * frame stays a still image. Played once; loop the clip on the timeline to repeat it. Browser only.
 */
import { BufferTarget, CanvasSource, Output, QUALITY_HIGH, WebMOutputFormat, canEncodeVideo } from "mediabunny";

export const isGif = (file: File) => /image\/gif/i.test(file.type) || /\.gif$/i.test(file.name);

const even = (n: number) => Math.max(2, Math.round(n / 2) * 2);
/** Browsers show a GIF frame delay under 20 ms as 100 ms; do the same. */
const frameSeconds = (us: number | null | undefined) => (!us || us < 20_000 ? 0.1 : us / 1_000_000);

/** The GIF as a WebM video, or null when it has a single frame (or the browser can't decode / encode it). */
export async function gifToVideo(file: File, onProgress?: (f: number) => void): Promise<File | null> {
  if (typeof ImageDecoder === "undefined" || !(await ImageDecoder.isTypeSupported("image/gif"))) return null;
  const decoder = new ImageDecoder({ data: file.stream(), type: "image/gif" });
  try {
    await decoder.tracks.ready;
    await decoder.completed;
    const track = decoder.tracks.selectedTrack;
    const count = track?.frameCount ?? 0;
    if (!track || count < 2) return null;
    const first = (await decoder.decode({ frameIndex: 0 })).image;
    // Even size (the encoder needs it); very large GIFs are kept at most 1920 px wide or tall.
    const k = Math.min(1, 1920 / Math.max(first.displayWidth, first.displayHeight));
    const width = even(first.displayWidth * k);
    const height = even(first.displayHeight * k);
    first.close();
    if (!(await canEncodeVideo("vp9", { width, height }))) return null;
    const target = new BufferTarget();
    const output = new Output({ format: new WebMOutputFormat(), target });
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext("2d")!;
    const source = new CanvasSource(canvas, { codec: "vp9", bitrate: QUALITY_HIGH, alpha: "keep", keyFrameInterval: 1 });
    output.addVideoTrack(source);
    await output.start();
    let t = 0;
    for (let i = 0; i < count; i++) {
      const { image } = await decoder.decode({ frameIndex: i });
      const d = frameSeconds(image.duration);
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(image, 0, 0, width, height);
      image.close();
      await source.add(t, d);
      t += d;
      onProgress?.((i + 1) / count);
    }
    source.close();
    await output.finalize();
    const name = file.name.replace(/\.gif$/i, "") + ".webm";
    return new File([target.buffer!], name, { type: "video/webm" });
  } catch {
    return null;
  } finally {
    decoder.close();
  }
}
