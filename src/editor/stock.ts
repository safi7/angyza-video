"use client";

/**
 * AngCut's own music and sound effects (engine/audio/stock.ts): preview a few seconds, or render the whole item to a
 * WAV and add it at the playhead. Everything is made in this browser.
 */
import { renderStock, type StockId, STOCK } from "@/engine/audio/stock";
import { encodeWav } from "@/engine/audio/wav";
import { trackVideo } from "@/lib/analytics";
import { importFiles } from "./session";
import { useEditor } from "./store";

let player: { ctx: AudioContext; src: AudioBufferSourceNode; id: StockId } | null = null;
/** Bumped by every play or stop, so a preview that finishes rendering after Stop doesn't start. */
let turn = 0;
const listeners = new Set<(id: StockId | null) => void>();
const emit = (id: StockId | null) => listeners.forEach((f) => f(id));

/** Which item is previewing now (for the play / stop buttons). */
export function onPreviewChange(f: (id: StockId | null) => void) {
  listeners.add(f);
  return () => void listeners.delete(f);
}

export function stopPreview() {
  turn++;
  if (!player) return emit(null);
  try {
    player.src.stop();
  } catch {
    /* already stopped */
  }
  void player.ctx.close();
  player = null;
  emit(null);
}

/** Play the first 12 s of a track, or a whole sound effect. */
export async function previewStock(id: StockId) {
  stopPreview();
  const mine = ++turn;
  const item = STOCK.find((x) => x.id === id)!;
  emit(id);
  const buf = await renderStock(id, OfflineAudioContext, item.kind === "music" ? 12 : undefined);
  if (mine !== turn) return;
  const ctx = new AudioContext();
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const g = ctx.createGain();
  // Fade the preview out over its last second.
  if (item.kind === "music") {
    g.gain.setValueAtTime(1, ctx.currentTime + buf.duration - 1);
    g.gain.linearRampToValueAtTime(0, ctx.currentTime + buf.duration);
  }
  src.connect(g).connect(ctx.destination);
  src.onended = () => {
    if (player?.src === src) stopPreview();
  };
  player = { ctx, src, id };
  src.start();
}

/** Render the item and add it at the playhead as an audio clip. */
export async function addStock(id: StockId, name: string): Promise<boolean> {
  stopPreview();
  const item = STOCK.find((x) => x.id === id)!;
  useEditor.setState({ busy: { label: name, progress: 0.3 } });
  try {
    const buf = await renderStock(id, OfflineAudioContext);
    const file = new File([encodeWav([buf.getChannelData(0), buf.getChannelData(1)], buf.sampleRate)], `${name}.wav`, { type: "audio/wav" });
    const failed = await importFiles([file], { at: { start: useEditor.getState().time } });
    if (failed.length) return false;
    trackVideo("video_stock_added", { kind: item.kind, preset: id });
    return true;
  } catch (e) {
    console.warn("AngCut stock audio:", e);
    return false;
  } finally {
    useEditor.setState({ busy: null });
  }
}
