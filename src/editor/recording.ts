"use client";

/**
 * Screen, webcam and microphone recording in the browser. Streams are encoded live with WebCodecs (Mediabunny) into
 * a proper MP4 or WebM file in the browser's private storage, then imported like any other file. Nothing is sent
 * anywhere. Voice over records at the playhead while the video plays without sound.
 */
import {
  BufferTarget,
  MediaStreamAudioTrackSource,
  MediaStreamVideoTrackSource,
  Mp4OutputFormat,
  Output,
  QUALITY_HIGH,
  StreamTarget,
  WebMOutputFormat,
  canEncodeAudio,
  canEncodeVideo,
  type StreamTargetChunk,
} from "mediabunny";
import { deleteFile, getFile } from "@/engine/media/store";
import { makeBubble, projectDuration, uid } from "@/engine/timeline";
import type { Project, Us } from "@/engine/types";
import { durationBucket, trackVideo } from "@/lib/analytics";
import { getPlayer } from "./player-ref";
import { importFiles } from "./session";
import { useEditor } from "./store";

export type RecordKind = "screen" | "webcam" | "screen-webcam" | "mic" | "voiceover";
export type RecordOptions = { systemAudio: boolean; mic: boolean };
export type RecordError = "denied" | "unsupported" | "failed";

/** One file being recorded: Mediabunny + WebCodecs, or the browser's MediaRecorder (Safari, see `preferMediaRecorder`). */
type Track = { start: () => Promise<void>; finish: () => Promise<File | null>; key: string | null };

type Session = {
  kind: RecordKind;
  streams: MediaStream[];
  tracks: Track[];
  audioCtx: AudioContext | null;
  analyser: AnalyserNode | null;
  startedAt: number;
  timelineStart: Us;
};

let session: Session | null = null;

export function isRecordingSupported() {
  return typeof navigator !== "undefined" && Boolean(navigator.mediaDevices) && "VideoEncoder" in window;
}

export function canRecordScreen() {
  return isRecordingSupported() && typeof navigator.mediaDevices.getDisplayMedia === "function";
}

async function container(hasVideo: boolean) {
  const mp4Video = !hasVideo || (await canEncodeVideo("avc").catch(() => false));
  const mp4Audio = await canEncodeAudio("aac").catch(() => false);
  if (mp4Video && mp4Audio) return { mp4: true, video: "avc" as const, audio: "aac" as const };
  const webmVideo = !hasVideo || (await canEncodeVideo("vp9").catch(() => false));
  const opus = await canEncodeAudio("opus").catch(() => false);
  if (webmVideo && opus) return { mp4: false, video: "vp9" as const, audio: "opus" as const };
  if (mp4Video) return { mp4: true, video: "avc" as const, audio: mp4Audio ? ("aac" as const) : null };
  return null;
}

async function opfsTarget(key: string) {
  try {
    const root = await navigator.storage.getDirectory();
    const dir = await root.getDirectoryHandle("angcut-media", { create: true });
    const handle = await dir.getFileHandle(key, { create: true });
    const writable = await handle.createWritable();
    return new StreamTarget(writable as unknown as WritableStream<StreamTargetChunk>, { chunked: true });
  } catch {
    return null;
  }
}

/**
 * Safari has no MediaStreamTrackProcessor on the page, and live video encoding through Mediabunny's fallback is not
 * reliable there; its MediaRecorder writes good MP4, so video recordings use that. Firefox (no processor, no MP4
 * MediaRecorder) and Chrome keep the WebCodecs path.
 */
function preferMediaRecorder(hasVideo: boolean) {
  return hasVideo && typeof MediaStreamTrackProcessor === "undefined" && typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported("video/mp4");
}

function recorderTrack(name: string, video: MediaStreamVideoTrack, audio: MediaStreamAudioTrack | null): Track {
  const stream = new MediaStream(audio ? [video, audio] : [video]);
  const mime = audio && MediaRecorder.isTypeSupported("video/mp4;codecs=avc1,mp4a.40.2") ? "video/mp4;codecs=avc1,mp4a.40.2" : "video/mp4";
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8_000_000, audioBitsPerSecond: 160_000 });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  return {
    key: null,
    start: async () => rec.start(1000),
    finish: () =>
      new Promise<File | null>((resolve) => {
        const done = () => resolve(chunks.length ? new File(chunks, `${name}.mp4`, { type: "video/mp4" }) : null);
        if (rec.state === "inactive") return done();
        rec.onstop = done;
        rec.onerror = () => resolve(null);
        rec.stop();
      }),
  };
}

/** One output file from a video track and / or an audio track. */
async function makeOutput(name: string, video: MediaStreamVideoTrack | null, audio: MediaStreamAudioTrack | null): Promise<Track> {
  if (video && preferMediaRecorder(true)) return recorderTrack(name, video, audio);
  const c = await container(Boolean(video));
  if (!c) throw new Error("unsupported");
  const key = uid("rec_");
  const stream = await opfsTarget(key);
  const buffer = stream ? null : new BufferTarget();
  const output = new Output({ format: c.mp4 ? new Mp4OutputFormat({ fastStart: false }) : new WebMOutputFormat(), target: stream ?? buffer! });
  if (video) output.addVideoTrack(new MediaStreamVideoTrackSource(video, { codec: c.video, bitrate: QUALITY_HIGH, keyFrameInterval: 2, sizeChangeBehavior: "contain" }));
  if (audio && c.audio) output.addAudioTrack(new MediaStreamAudioTrackSource(audio, { codec: c.audio, bitrate: 160_000 }));
  const ext = video ? (c.mp4 ? "mp4" : "webm") : c.mp4 ? "m4a" : "webm";
  const mime = video ? (c.mp4 ? "video/mp4" : "video/webm") : c.mp4 ? "audio/mp4" : "audio/webm";
  return {
    key: stream ? key : null,
    start: () => output.start(),
    finish: async () => {
      await output.finalize();
      if (buffer?.buffer) return new File([buffer.buffer], `${name}.${ext}`, { type: mime });
      const f = stream ? await getFile(key, `${name}.${ext}`, mime) : null;
      return f ? new File([f], f.name, { type: mime }) : null;
    },
  };
}

/** Mix several audio tracks into one (screen sound + microphone). */
function mixAudio(ctx: AudioContext, tracks: MediaStreamTrack[]) {
  if (tracks.length <= 1) return (tracks[0] as MediaStreamAudioTrack | undefined) ?? null;
  const dest = ctx.createMediaStreamDestination();
  for (const t of tracks) ctx.createMediaStreamSource(new MediaStream([t])).connect(dest);
  return dest.stream.getAudioTracks()[0] as MediaStreamAudioTrack;
}

function stamp() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}.${p(d.getMinutes())}`;
}

/**
 * Ask for the devices and start recording. Resolves once recording runs (after the countdown for voice over).
 * Throws "denied" when the person said no, "unsupported" when the browser can't.
 */
export async function startRecording(kind: RecordKind, opts: RecordOptions, labels: Record<"screen" | "webcam" | "mic" | "voiceover", string>, countdown = 0) {
  if (session) return;
  if (!isRecordingSupported()) throw new Error("unsupported");
  const streams: MediaStream[] = [];
  const stopAll = () => streams.forEach((s) => s.getTracks().forEach((t) => t.stop()));
  let audioCtx: AudioContext | null = null;
  try {
    const wantsScreen = kind === "screen" || kind === "screen-webcam";
    const wantsCam = kind === "webcam" || kind === "screen-webcam";
    const wantsMic = kind === "mic" || kind === "voiceover" || opts.mic || kind === "webcam";
    let screen: MediaStream | null = null;
    let cam: MediaStream | null = null;
    let mic: MediaStream | null = null;
    if (wantsScreen) {
      if (!canRecordScreen()) throw new Error("unsupported");
      screen = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: opts.systemAudio });
      streams.push(screen);
    }
    if (wantsCam) {
      cam = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      streams.push(cam);
    }
    if (wantsMic) {
      mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      streams.push(mic);
    }
    audioCtx = new AudioContext();
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 1024;
    if (mic) audioCtx.createMediaStreamSource(mic).connect(analyser);
    else if (screen?.getAudioTracks().length) audioCtx.createMediaStreamSource(new MediaStream(screen.getAudioTracks())).connect(analyser);

    const tracks: Track[] = [];
    const name = (label: string, ext = "") => `${label} ${stamp()}${ext}`;
    if (kind === "mic" || kind === "voiceover") {
      tracks.push(await makeOutput(name(kind === "mic" ? labels.mic : labels.voiceover), null, mic!.getAudioTracks()[0] as MediaStreamAudioTrack));
    } else if (kind === "webcam") {
      tracks.push(await makeOutput(name(labels.webcam), cam!.getVideoTracks()[0] as MediaStreamVideoTrack, (mic?.getAudioTracks()[0] as MediaStreamAudioTrack) ?? null));
    } else {
      const audio = mixAudio(audioCtx, [...(screen?.getAudioTracks() ?? []), ...(mic?.getAudioTracks() ?? [])]);
      tracks.push(await makeOutput(name(labels.screen), screen!.getVideoTracks()[0] as MediaStreamVideoTrack, audio));
      if (cam) tracks.push(await makeOutput(name(labels.webcam), cam.getVideoTracks()[0] as MediaStreamVideoTrack, null));
    }

    // Countdown (voice over), so the first word isn't cut.
    for (let n = countdown; n > 0; n--) {
      useEditor.setState({ recording: { kind, startedAt: 0, countdown: n } });
      await new Promise((r) => setTimeout(r, 1000));
    }
    const timelineStart = useEditor.getState().time;
    for (const t of tracks) await t.start();
    session = { kind, streams, tracks, audioCtx, analyser, startedAt: performance.now(), timelineStart };
    useEditor.setState({ recording: { kind, startedAt: Date.now(), countdown: 0 } });
    if (kind === "voiceover") {
      const player = getPlayer();
      if (player) {
        player.muted = true;
        void player.playThrough(timelineStart + 3_600_000_000);
      }
    }
    // The person can stop sharing from the browser's own bar.
    screen?.getVideoTracks()[0]?.addEventListener("ended", () => void stopRecording());
    trackVideo("video_recording", { source: kind, action: "start" });
  } catch (e) {
    stopAll();
    await audioCtx?.close().catch(() => undefined);
    useEditor.setState({ recording: null });
    const name = e instanceof Error ? e.name : "";
    const msg = e instanceof Error ? e.message : "";
    const reason: RecordError = name === "NotAllowedError" || name === "SecurityError" ? "denied" : msg === "unsupported" || name === "NotFoundError" ? "unsupported" : "failed";
    trackVideo("video_recording", { source: kind, action: "error", reason });
    throw new Error(reason);
  }
}

/** Live input level 0..1 (microphone or screen sound). */
export function inputLevel() {
  const a = session?.analyser;
  if (!a) return 0;
  const buf = new Float32Array(a.fftSize);
  a.getFloatTimeDomainData(buf);
  let m = 0;
  for (let i = 0; i < buf.length; i++) m = Math.max(m, Math.abs(buf[i]!));
  return m;
}

export function recordingSeconds() {
  return session ? (performance.now() - session.startedAt) / 1000 : 0;
}

/** Stop, save the files and put them on the timeline. */
export async function stopRecording(): Promise<boolean> {
  const s = session;
  if (!s) return false;
  session = null;
  const seconds = (performance.now() - s.startedAt) / 1000;
  if (s.kind === "voiceover") {
    const player = getPlayer();
    player?.pause();
    if (player) player.muted = false;
  }
  // Finish the files before the devices stop, so a MediaRecorder doesn't end on its own first.
  const files: File[] = [];
  for (const t of s.tracks) {
    const f = await t.finish().catch(() => null);
    if (f) files.push(f);
  }
  s.streams.forEach((st) => st.getTracks().forEach((t) => t.stop()));
  await s.audioCtx?.close().catch(() => undefined);
  useEditor.setState({ recording: null });
  trackVideo("video_recording", { source: s.kind, action: "stop", duration_bucket: durationBucket(seconds * 1_000_000) });
  if (!files.length) return false;

  const before = new Set(useEditor.getState().project?.media.map((m) => m.id));
  if (s.kind === "voiceover") await importFiles(files, { at: { start: s.timelineStart } });
  else if (s.kind === "screen-webcam" && files.length === 2) {
    const p = useEditor.getState().project as Project;
    const start = projectDuration(p);
    await importFiles([files[0]!], { at: { start } });
    await importFiles([files[1]!], { at: { start } });
    const after = useEditor.getState().project!;
    const cam = after.media.find((m) => !before.has(m.id) && m.name === files[1]!.name);
    const camClip = cam && after.clips.find((c) => c.type === "media" && c.mediaId === cam.id);
    if (camClip) useEditor.getState().update((d) => void makeBubble(d as Project, camClip.id));
  } else await importFiles(files);
  // The imported copies live under new keys; drop the recording buffers.
  for (const t of s.tracks) if (t.key) await deleteFile(t.key);
  return true;
}

export function isRecording() {
  return Boolean(session);
}
