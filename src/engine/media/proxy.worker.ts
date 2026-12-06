/**
 * Makes a light copy of a big video for smooth editing (a "proxy"): 720p H.264 (VP9 in WebM when H.264 can't
 * encode), a key frame every half second so jumping around is quick, no sound (sound still plays from the original).
 * Same length and timing as the original. Export always uses the original. Nothing leaves the device.
 */
import { ALL_FORMATS, BlobSource, BufferTarget, Conversion, Input, Mp4OutputFormat, Output, QUALITY_MEDIUM, WebMOutputFormat, canEncodeVideo } from "mediabunny";

export type ProxyRequest = { type: "run"; file: File; short: number } | { type: "cancel" };
export type ProxyMessage =
  | { type: "progress"; value: number }
  | { type: "done"; bytes: ArrayBuffer; mime: string; ext: string; width: number; height: number }
  | { type: "error"; reason: "no-video" | "codec" | "read" | "canceled"; detail?: string };

let current: Conversion | null = null;
const post = (m: ProxyMessage, transfer: Transferable[] = []) => (self as unknown as { postMessage(m: ProxyMessage, t: Transferable[]): void }).postMessage(m, transfer);

async function run(file: File, short: number) {
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track || !(await track.canDecode())) return post({ type: "error", reason: "no-video" });
    const dw = await track.getDisplayWidth();
    const dh = await track.getDisplayHeight();
    const k = Math.min(1, short / Math.min(dw, dh));
    const even = (n: number) => Math.max(2, 2 * Math.round(n / 2));
    const width = even(dw * k);
    const height = even(dh * k);
    const avc = await canEncodeVideo("avc", { width, height });
    const vp9 = !avc && (await canEncodeVideo("vp9", { width, height }));
    if (!avc && !vp9) return post({ type: "error", reason: "codec" });
    const target = new BufferTarget();
    const output = new Output({ format: avc ? new Mp4OutputFormat({ fastStart: "in-memory" }) : new WebMOutputFormat(), target });
    const conversion = await Conversion.init({
      input,
      output,
      video: { width, height, fit: "fill", codec: avc ? "avc" : "vp9", bitrate: QUALITY_MEDIUM, keyFrameInterval: 0.5 },
      audio: { discard: true },
    });
    if (!conversion.isValid) return post({ type: "error", reason: "codec", detail: JSON.stringify(conversion.discardedTracks.map((d) => d.reason)) });
    current = conversion;
    let last = 0;
    conversion.onProgress = (p) => {
      if (p - last > 0.01) {
        last = p;
        post({ type: "progress", value: p });
      }
    };
    await conversion.execute();
    current = null;
    const bytes = target.buffer!;
    post({ type: "done", bytes, mime: avc ? "video/mp4" : "video/webm", ext: avc ? "mp4" : "webm", width, height }, [bytes]);
  } catch (err) {
    const canceled = String(err).includes("Cancel");
    post({ type: "error", reason: canceled ? "canceled" : "read", detail: String(err).slice(0, 200) });
  } finally {
    current = null;
    input.dispose();
  }
}

self.addEventListener("message", (e: MessageEvent<ProxyRequest>) => {
  if (e.data.type === "cancel") {
    void current?.cancel();
    return;
  }
  void run(e.data.file, e.data.short);
});
