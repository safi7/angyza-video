/**
 * WebGL2 compositor. Draws the layer list from evaluate.ts onto a canvas at any output size.
 * The same class renders the preview and the export, so what you see is what you get.
 *
 * Frame flow: everything composites into two canvas-sized targets (ping-pong), so blend modes and adjustment layers
 * can read what is below them. Normal layers blend straight onto the current target. Clip effects run first in the
 * clip's own space (display orientation). The finished frame is copied to the canvas.
 */
import { gradeIsNeutral, gradeTable } from "../grade";
import type { VideoSample } from "mediabunny";
import type { ClipLayer, Layer } from "../evaluate";
import { FILTERS, captionStyle } from "../presets";
import { stabAt } from "../stabilize";
import { getMedia, mainTrack, newMediaClip } from "../timeline";
import { BLEND_MODES, type Adjust, type AdjustmentClip, type Clip, type Direction, type Effect, type FilterId, type Grade, type MediaClip, type Project, type TransitionId } from "../types";
import { cssColor, drawCaption, drawElement, drawShape, drawText, elementPhase, textAnimating, type Drawn } from "./draw2d";
import {
  ADJUST_FS,
  BLEND_FS,
  BLUR_FS,
  COPY_FS,
  EFFECT_FS,
  FULL_VS,
  GLOW_FS,
  GRADIENT_FS,
  LAYER_FS,
  LAYER_VS,
  NORMALIZE_FS,
  transitionShader,
} from "./shaders";

export type LutData = { size: number; data: Uint8Array };

export type Lookup = {
  /** Current decoded frame for a media clip (null while loading or when missing). */
  video(clipId: string): VideoSample | null;
  image(mediaId: string): ImageBitmap | null;
  icon(name: string, color: string): HTMLImageElement | null;
  lut(id: string): LutData | null;
};

type Program = { prog: WebGLProgram; loc: Map<string, WebGLUniformLocation | null> };
type Tex = { tex: WebGLTexture; w: number; h: number; key: string };
type Target = { fb: WebGLFramebuffer; tex: WebGLTexture; w: number; h: number };
type Source = { w: number; h: number; rot: number; processed: boolean };

const DIR: Record<Direction, [number, number]> = { left: [-1, 0], right: [1, 0], up: [0, 1], down: [0, -1] };
/** Effects that run as texture passes (shake and zoom punch move the clip and live in evaluate.ts). */
const PASS_FX: Partial<Record<Effect["type"], number>> = {
  sharpen: 0,
  vignette: 1,
  grain: 2,
  pixelate: 3,
  mirror: 4,
  kaleidoscope: 5,
  glitch: 6,
  "rgb-split": 7,
  vhs: 8,
  "old-film": 9,
  "light-leak": 10,
};
const MAX_FX_SIZE = 2048;

/** Effects that need texture passes, in order. */
function activeFx(effects: Effect[]) {
  return effects.filter((e) => e.amount > 0.001 && (PASS_FX[e.type] !== undefined || e.type === "blur" || e.type === "glow"));
}

export class Renderer {
  readonly gl: WebGL2RenderingContext;
  private layerProg: Program;
  private copyProg: Program;
  private blurProg: Program;
  private normProg: Program;
  private fxProg: Program;
  private glowProg: Program;
  private blendProg: Program;
  private adjustProg: Program;
  private gradProg: Program;
  private transProgs = new Map<TransitionId, Program>();
  private quad: WebGLBuffer;
  private vao: WebGLVertexArrayObject;
  private textures = new Map<string, Tex>();
  private luts = new Map<string, WebGLTexture>();
  private grades = new Map<string, WebGLTexture>();
  private emptyLut: WebGLTexture;
  private drawn = new Map<string, { key: string; d: Drawn }>();
  private targets = new Map<string, Target>();
  private used = new Set<string>();
  private usedTargets = new Set<string>();
  private time = 0;
  width = 0;
  height = 0;
  lost = false;
  /** Size of each clip drawn in the last frame, in project pixels (after scale, before rotation). */
  readonly boxes = new Map<string, { w: number; h: number }>();

  constructor(readonly canvas: HTMLCanvasElement | OffscreenCanvas, opts: { preserve?: boolean; alpha?: boolean } = {}) {
    const gl = canvas.getContext("webgl2", {
      alpha: Boolean(opts.alpha),
      antialias: true,
      premultipliedAlpha: true,
      preserveDrawingBuffer: Boolean(opts.preserve),
      powerPreference: "high-performance",
    }) as WebGL2RenderingContext | null;
    if (!gl) throw new Error("webgl2");
    this.gl = gl;
    if ("addEventListener" in canvas) {
      canvas.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
        this.lost = true;
      });
    }
    this.layerProg = this.program(LAYER_VS, LAYER_FS);
    this.copyProg = this.program(FULL_VS, COPY_FS);
    this.blurProg = this.program(FULL_VS, BLUR_FS);
    this.normProg = this.program(FULL_VS, NORMALIZE_FS);
    this.fxProg = this.program(FULL_VS, EFFECT_FS);
    this.glowProg = this.program(FULL_VS, GLOW_FS);
    this.blendProg = this.program(FULL_VS, BLEND_FS);
    this.adjustProg = this.program(FULL_VS, ADJUST_FS);
    this.gradProg = this.program(FULL_VS, GRADIENT_FS);
    this.quad = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]), gl.STATIC_DRAW);
    this.vao = gl.createVertexArray()!;
    gl.bindVertexArray(this.vao);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    // A 1x1x1 LUT so the sampler3D is always valid.
    this.emptyLut = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_3D, this.emptyLut);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, 1, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
  }

  private program(vs: string, fs: string): Program {
    const gl = this.gl;
    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(prog, 0, "aCorner");
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? "link");
    return { prog, loc: new Map() };
  }

  private transProgram(id: TransitionId): Program {
    let p = this.transProgs.get(id);
    if (!p) {
      try {
        p = this.program(FULL_VS, transitionShader(id));
      } catch (e) {
        console.error(`transition ${id}`, e);
        p = this.transProgs.get("dissolve") ?? this.program(FULL_VS, transitionShader("dissolve"));
      }
      this.transProgs.set(id, p);
    }
    return p;
  }

  private u(p: Program, name: string) {
    let l = p.loc.get(name);
    if (l === undefined) {
      l = this.gl.getUniformLocation(p.prog, name);
      p.loc.set(name, l);
    }
    return l;
  }

  resize(w: number, h: number) {
    if (this.width === w && this.height === h) return;
    this.width = w;
    this.height = h;
    this.canvas.width = w;
    this.canvas.height = h;
    for (const t of this.targets.values()) this.deleteTarget(t);
    this.targets.clear();
  }

  private target(name: string, w: number, h: number): Target {
    const gl = this.gl;
    this.usedTargets.add(name);
    const existing = this.targets.get(name);
    if (existing && existing.w === w && existing.h === h) return existing;
    if (existing) this.deleteTarget(existing);
    // Creating a target binds its texture; put back what was bound, since callers may have bound their source first
    // (a region blur reads the composite this way, and a paused preview renders only once).
    const prevTex = gl.getParameter(gl.TEXTURE_BINDING_2D) as WebGLTexture | null;
    const prevFb = gl.getParameter(gl.FRAMEBUFFER_BINDING) as WebGLFramebuffer | null;
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.bindTexture(gl.TEXTURE_2D, prevTex);
    gl.bindFramebuffer(gl.FRAMEBUFFER, prevFb);
    const t = { fb, tex, w, h };
    this.targets.set(name, t);
    return t;
  }

  private deleteTarget(t: Target) {
    this.gl.deleteFramebuffer(t.fb);
    this.gl.deleteTexture(t.tex);
  }

  private bindTarget(t: Target | null) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null);
    gl.viewport(0, 0, t ? t.w : this.width, t ? t.h : this.height);
  }

  private clear(r = 0, g = 0, b = 0, a = 0) {
    this.gl.clearColor(r, g, b, a);
    this.gl.clear(this.gl.COLOR_BUFFER_BIT);
  }

  private blending(on: boolean) {
    const gl = this.gl;
    if (on) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    } else gl.disable(gl.BLEND);
  }

  /** Full-screen pass with `prog` already in use. */
  private pass() {
    this.gl.drawArrays(this.gl.TRIANGLES, 0, 6);
  }

  private bindTex(unit: number, tex: WebGLTexture) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.activeTexture(gl.TEXTURE0);
  }

  /** Upload a source into a named texture. `key` unchanged → skip the upload. */
  private texture(name: string, key: string, source: TexImageSource, w: number, h: number): Tex {
    const gl = this.gl;
    this.used.add(name);
    gl.activeTexture(gl.TEXTURE0);
    let t = this.textures.get(name);
    if (t && t.key === key) {
      gl.bindTexture(gl.TEXTURE_2D, t.tex);
      return t;
    }
    if (!t) {
      const tex = gl.createTexture()!;
      t = { tex, w, h, key: "" };
      this.textures.set(name, t);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    } else gl.bindTexture(gl.TEXTURE_2D, t.tex);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    } catch {
      // Some browsers can't upload a VideoFrame directly: go through a 2D canvas.
      const c = new OffscreenCanvas(w, h);
      c.getContext("2d")!.drawImage(source as CanvasImageSource, 0, 0, w, h);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    }
    t.key = key;
    t.w = w;
    t.h = h;
    return t;
  }

  private lutTexture(id: string, lookup: Lookup): WebGLTexture | null {
    const hit = this.luts.get(id);
    if (hit) return hit;
    const data = lookup.lut(id);
    if (!data) return null;
    const gl = this.gl;
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_3D, tex);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, p, gl.CLAMP_TO_EDGE);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, data.size, data.size, data.size, 0, gl.RGBA, gl.UNSIGNED_BYTE, data.data);
    this.luts.set(id, tex);
    return tex;
  }

  /** Output pixels per project pixel. */
  private scaleOf(p: Project) {
    return this.width / p.settings.width;
  }

  private drawnFor(p: Project, layer: ClipLayer, lookup: Lookup): Drawn | null {
    const clip = layer.clip;
    const k = this.scaleOf(p);
    const unit = (k * p.settings.height) / 1080;
    const W = p.settings.width;
    const H = p.settings.height;
    const frame = Math.round((layer.local / 1_000_000) * p.settings.fps);
    let key = "";
    if (clip.type === "text") key = JSON.stringify([clip.text, clip.style, clip.textAnim, unit, textAnimating(clip, layer.local) ? frame : -1]);
    else if (clip.type === "shape") key = JSON.stringify([clip.shape, clip.width, clip.height, clip.fill, clip.stroke, clip.strokeWidth, unit, W, H]);
    else if (clip.type === "element") key = JSON.stringify([clip.element, clip.size, k, W, H, clip.duration, elementPhase(clip, layer.local, p.settings.fps)]);
    else if (clip.type === "caption") {
      const style = layer.track.captionStyle ?? captionStyle();
      key = JSON.stringify([clip.text, clip.words, clip.duration, style, unit, W, style.preset === "classic" || style.preset === "box" || style.preset === "outline" ? -1 : frame]);
    }
    const hit = this.drawn.get(clip.id);
    if (hit && hit.key === key) return hit.d;
    let d: Drawn | null = null;
    if (clip.type === "text") d = drawText(clip, unit, layer.local);
    else if (clip.type === "shape") d = drawShape(clip, W, H, k, unit);
    else if (clip.type === "element") {
      const icon = clip.element.kind === "icon" ? lookup.icon(clip.element.name, clip.element.color) : null;
      d = drawElement(clip, W, H, k, icon, layer.local);
    } else if (clip.type === "caption") {
      const style = layer.track.captionStyle ?? captionStyle();
      d = drawCaption(clip, style, unit, layer.local, style.maxWidth * W * k);
    }
    if (!d) return null;
    // Sizes in project pixels.
    d = { ...d, width: d.canvas.width / k, height: d.canvas.height / k };
    this.drawn.set(clip.id, { key, d });
    return d;
  }

  /**
   * Draw everything at one moment. `time` (seconds) drives animated effects. `transparent`: no background, the
   * empty parts stay see-through (transparent WebM export).
   */
  render(p: Project, layers: Layer[], lookup: Lookup, time = 0, opts: { transparent?: boolean } = {}) {
    const gl = this.gl;
    // Nothing to draw into before the first resize (the preview box is still being measured).
    if (this.lost || !this.width || !this.height) return;
    this.time = time;
    this.used.clear();
    this.usedTargets.clear();
    this.boxes.clear();
    gl.bindVertexArray(this.vao);
    const cur = this.compose(p, layers, lookup, "", Boolean(opts.transparent));

    // Finished frame → canvas.
    this.bindTarget(null);
    this.blending(false);
    gl.useProgram(this.copyProg.prog);
    this.bindTex(0, cur.tex);
    gl.uniform1i(this.u(this.copyProg, "uTex"), 0);
    gl.uniform1f(this.u(this.copyProg, "uOpacity"), 1);
    this.pass();

    // Free textures of clips no longer on screen, and effect buffers no longer used.
    for (const [name, t] of this.textures) {
      if (!this.used.has(name) && !name.startsWith("img:")) {
        gl.deleteTexture(t.tex);
        this.textures.delete(name);
      }
    }
    for (const [name, t] of this.targets) {
      if (!this.usedTargets.has(name) && (name.startsWith("fx") || name.startsWith("seq:"))) {
        this.deleteTarget(t);
        this.targets.delete(name);
      }
    }
  }

  private blendPass(base: Target, layer: Target, out: Target, mode: number) {
    const gl = this.gl;
    this.bindTarget(out);
    this.blending(false);
    gl.useProgram(this.blendProg.prog);
    this.bindTex(0, base.tex);
    this.bindTex(1, layer.tex);
    gl.uniform1i(this.u(this.blendProg, "uA"), 0);
    gl.uniform1i(this.u(this.blendProg, "uB"), 1);
    gl.uniform1i(this.u(this.blendProg, "uMode"), Math.max(0, mode));
    this.pass();
  }

  /** Stabilization for the clip being drawn (set in bindSource, read by setStab). */
  private stab: { tx: number; ty: number; rot: number; zoom: number; aspect: number } | null = null;

  private setStab(prog: Program, srcRot: number, off = false) {
    const gl = this.gl;
    const s = off ? null : this.stab;
    gl.uniform1i(this.u(prog, "uRotSrc"), srcRot);
    gl.uniform4f(this.u(prog, "uStab"), s?.tx ?? 0, s?.ty ?? 0, s?.rot ?? 0, s?.zoom ?? 0);
    gl.uniform1f(this.u(prog, "uStabAspect"), s?.aspect ?? 1);
  }

  /** Source for a clip: texture bound to unit 0, plus its size and rotation. Effects make a processed copy. */
  private bindSource(p: Project, layer: ClipLayer, lookup: Lookup): Source | null {
    const clip = layer.clip;
    this.stab = null;
    let raw: Source;
    let texW: number;
    let texH: number;
    if (clip.type === "media") {
      const media = getMedia(p, clip.mediaId);
      if (!media) return null;
      if (media.kind === "sequence") {
        if (!layer.inner) return null;
        this.compoundSource(layer, lookup);
        raw = { w: this.width, h: this.height, rot: 0, processed: false };
        texW = this.width;
        texH = this.height;
      } else if (media.kind === "image") {
        const bmp = lookup.image(media.id);
        if (!bmp) return null;
        this.texture(`img:${media.id}`, "1", bmp, bmp.width, bmp.height);
        raw = { w: bmp.width, h: bmp.height, rot: 0, processed: false };
        texW = bmp.width;
        texH = bmp.height;
      } else {
        const sample = lookup.video(clip.id);
        if (!sample) return null;
        const src = sample.toCanvasImageSource();
        const w = "displayWidth" in src ? src.displayWidth : src.width;
        const h = "displayHeight" in src ? src.displayHeight : src.height;
        this.texture(`v:${clip.id}`, `${sample.timestamp}`, src, w, h);
        raw = { w, h, rot: Math.round((sample.rotation ?? 0) / 90) % 4, processed: false };
        texW = w;
        texH = h;
        // Look up by the decoded frame's own time (the analysis used the same timestamps), not the playhead's.
        const st = clip.stabilize && clip.stabilize.mediaId === clip.mediaId ? stabAt(clip.stabilize, sample.timestamp * 1_000_000) : null;
        if (st) this.stab = { ...st, aspect: raw.rot % 2 ? h / w : w / h };
      }
    } else {
      const d = this.drawnFor(p, layer, lookup);
      if (!d) return null;
      this.texture(`d:${clip.id}`, `${this.drawn.get(clip.id)?.key}`, d.canvas, d.canvas.width, d.canvas.height);
      raw = { w: d.width, h: d.height, rot: 0, processed: false };
      texW = d.canvas.width;
      texH = d.canvas.height;
    }
    const fx = activeFx(clip.effects);
    if (!fx.length) return raw;
    return this.runClipEffects(clip, raw, texW, texH, fx, layer.local / 1_000_000);
  }

  /** Blur `a` in place (b is scratch). */
  private blurInPlace(a: Target, b: Target, amount: number) {
    const gl = this.gl;
    const passes = 1 + Math.round(amount * 5);
    const step = 1 + amount * 4;
    // Wide steps skip pixels and leave streaks on sharp detail: smooth at small steps first, then widen.
    const steps = [...(step > 2 ? [1, (1 + step) / 2] : []), ...Array.from({ length: passes }, () => step)];
    gl.useProgram(this.blurProg.prog);
    gl.uniform1i(this.u(this.blurProg, "uTex"), 0);
    for (const st of steps) {
      this.bindTarget(b);
      this.bindTex(0, a.tex);
      gl.uniform2f(this.u(this.blurProg, "uStep"), st / a.w, 0);
      this.pass();
      this.bindTarget(a);
      this.bindTex(0, b.tex);
      gl.uniform2f(this.u(this.blurProg, "uStep"), 0, st / a.h);
      this.pass();
    }
  }

  private copyInto(from: Target, to: Target) {
    const gl = this.gl;
    this.bindTarget(to);
    gl.useProgram(this.copyProg.prog);
    this.bindTex(0, from.tex);
    gl.uniform1i(this.u(this.copyProg, "uTex"), 0);
    gl.uniform1f(this.u(this.copyProg, "uOpacity"), 1);
    this.pass();
  }

  /**
   * Normalise the texture on unit 0 (crop, flip, quarter turns) into a buffer and run the effect passes.
   * Leaves the result bound to unit 0 and returns it with its size in the caller's units.
   */
  private runClipEffects(clip: Clip, raw: Source, texW: number, texH: number, fx: Effect[], seconds: number): Source & { target: Target } {
    const gl = this.gl;
    const media = clip.type === "media" ? clip : null;
    const rot = (raw.rot + (media ? Math.round(media.rotate90 / 90) : 0)) % 4;
    const crop = media?.crop ?? { left: 0, top: 0, right: 0, bottom: 0 };
    const keepW = Math.max(0.01, 1 - crop.left - crop.right);
    const keepH = Math.max(0.01, 1 - crop.top - crop.bottom);
    const dw = (rot % 2 ? raw.h : raw.w) * keepW;
    const dh = (rot % 2 ? raw.w : raw.h) * keepH;
    const pxW = (rot % 2 ? texH : texW) * keepW;
    const pxH = (rot % 2 ? texW : texH) * keepH;
    const cap = Math.min(1, MAX_FX_SIZE / Math.max(pxW, pxH));
    const tw = Math.max(2, Math.round(pxW * cap));
    const th = Math.max(2, Math.round(pxH * cap));
    const size = `${tw}x${th}`;
    const pool = [0, 1, 2, 3].map((i) => this.target(`fx${i}:${size}`, tw, th));
    const freeOf = (...busy: Target[]) => pool.find((t) => !busy.includes(t))!;
    this.blending(false);
    let cur = pool[0]!;
    this.bindTarget(cur);
    gl.useProgram(this.normProg.prog);
    gl.uniform1i(this.u(this.normProg, "uTex"), 0);
    gl.uniform4f(this.u(this.normProg, "uCrop"), crop.left, crop.top, crop.right, crop.bottom);
    gl.uniform2f(this.u(this.normProg, "uFlip"), media?.flipH ? 1 : 0, media?.flipV ? 1 : 0);
    gl.uniform1i(this.u(this.normProg, "uRot"), rot);
    this.setStab(this.normProg, raw.rot);
    this.pass();
    for (const e of fx) {
      if (e.type === "blur") {
        this.blurInPlace(cur, freeOf(cur), e.amount);
        continue;
      }
      if (e.type === "glow") {
        const blurred = freeOf(cur);
        this.copyInto(cur, blurred);
        this.blurInPlace(blurred, freeOf(cur, blurred), e.amount);
        const out = freeOf(cur, blurred);
        this.bindTarget(out);
        gl.useProgram(this.glowProg.prog);
        this.bindTex(0, cur.tex);
        this.bindTex(1, blurred.tex);
        gl.uniform1i(this.u(this.glowProg, "uTex"), 0);
        gl.uniform1i(this.u(this.glowProg, "uBlur"), 1);
        gl.uniform1f(this.u(this.glowProg, "uAmt"), e.amount);
        this.pass();
        cur = out;
        continue;
      }
      const out = freeOf(cur);
      this.bindTarget(out);
      gl.useProgram(this.fxProg.prog);
      this.bindTex(0, cur.tex);
      gl.uniform1i(this.u(this.fxProg, "uTex"), 0);
      gl.uniform1i(this.u(this.fxProg, "uType"), PASS_FX[e.type]!);
      gl.uniform1f(this.u(this.fxProg, "uAmt"), e.amount);
      gl.uniform1f(this.u(this.fxProg, "uTime"), seconds);
      gl.uniform2f(this.u(this.fxProg, "uRes"), tw, th);
      this.pass();
      cur = out;
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, cur.tex);
    return { w: dw, h: dh, rot: 0, processed: true, target: cur };
  }

  private drawClip(p: Project, layer: ClipLayer, lookup: Lookup, target: Target, override?: { fill: boolean }) {
    const gl = this.gl;
    const clip = layer.clip;
    gl.activeTexture(gl.TEXTURE0);
    const src = this.bindSource(p, layer, lookup);
    if (!src) return;
    this.bindTarget(target);
    this.blending(true);
    const W = p.settings.width;
    const H = p.settings.height;
    const s = layer.state;
    let rot = src.rot;
    let crop = { left: 0, top: 0, right: 0, bottom: 0 };
    let flipH = false;
    let flipV = false;
    let w = src.w;
    let h = src.h;
    const media = clip.type === "media" ? clip : null;
    if (media) {
      if (!src.processed) {
        rot = (rot + Math.round(media.rotate90 / 90)) % 4;
        if (rot % 2 === 1) [w, h] = [h, w];
        crop = media.crop;
        flipH = media.flipH;
        flipV = media.flipV;
      }
      const cw = src.processed ? w : w * Math.max(0.01, 1 - crop.left - crop.right);
      const ch = src.processed ? h : h * Math.max(0.01, 1 - crop.top - crop.bottom);
      const fit = override?.fill ? "fill" : media.fit;
      let sx: number;
      let sy: number;
      if (fit === "stretch") {
        sx = W / cw;
        sy = H / ch;
      } else {
        const k = fit === "fill" ? Math.max(W / cw, H / ch) : Math.min(W / cw, H / ch);
        sx = k;
        sy = k;
      }
      w = cw * sx;
      h = ch * sy;
    }
    const scale = override ? 1 : s.scale;
    const pw = w * scale;
    const ph = h * scale;
    if (!override) this.boxes.set(clip.id, { w: pw, h: ph });
    let cx = override ? W / 2 : s.x * W;
    let cy = override ? H / 2 : s.y * H;
    if (clip.type === "caption" && !override) {
      const style = layer.track.captionStyle ?? captionStyle();
      cy = (style.y + (s.y - 0.5)) * H;
      cx = s.x * W;
    }
    const angle = override ? 0 : (s.rotation * Math.PI) / 180;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    // Model: corner (0..1) → project px → output px.
    const k = target.w / W;
    const m = new Float32Array([
      pw * cos * k, pw * sin * k, 0,
      -ph * sin * k, ph * cos * k, 0,
      (cx - (pw * cos - ph * sin) / 2) * k, (cy - (pw * sin + ph * cos) / 2) * k, 1,
    ]);
    const prog = this.layerProg;
    gl.useProgram(prog.prog);
    gl.uniformMatrix3fv(this.u(prog, "uModel"), false, m);
    gl.uniform2f(this.u(prog, "uCanvas"), target.w, target.h);
    gl.uniform4f(this.u(prog, "uCrop"), crop.left, crop.top, crop.right, crop.bottom);
    gl.uniform2f(this.u(prog, "uFlip"), flipH ? 1 : 0, flipV ? 1 : 0);
    gl.uniform1i(this.u(prog, "uRot"), rot);
    // A processed source already went through the correction in runClipEffects.
    this.setStab(prog, src.rot, src.processed);
    gl.uniform1i(this.u(prog, "uTex"), 0);
    gl.uniform1f(this.u(prog, "uOpacity"), override ? 1 : Math.max(0, Math.min(1, s.opacity)));
    gl.uniform2f(this.u(prog, "uClipPx"), pw * k, ph * k);
    // Mask (clip space).
    const mask = override ? null : clip.mask;
    gl.uniform1i(this.u(prog, "uMaskOn"), mask ? 1 : 0);
    if (mask) {
      gl.uniform1i(this.u(prog, "uMaskShape"), ["rect", "ellipse", "linear", "mirror", "heart", "star"].indexOf(mask.shape));
      gl.uniform1i(this.u(prog, "uMaskInvert"), mask.invert ? 1 : 0);
      gl.uniform4f(this.u(prog, "uMask"), mask.x, mask.y, mask.w, mask.h);
      gl.uniform1f(this.u(prog, "uMaskRot"), mask.rotation);
      gl.uniform1f(this.u(prog, "uMaskFeather"), mask.feather);
    }
    // Chroma key.
    const chroma = media && !override ? media.chroma : null;
    gl.uniform1i(this.u(prog, "uChromaOn"), chroma ? 1 : 0);
    if (chroma) {
      const [r, g, b] = cssColor(chroma.color);
      gl.uniform3f(this.u(prog, "uKey"), r, g, b);
      gl.uniform1f(this.u(prog, "uSim"), chroma.similarity);
      gl.uniform1f(this.u(prog, "uSmooth"), chroma.smoothness);
      gl.uniform1f(this.u(prog, "uSpill"), chroma.spill);
    }
    // LUT on unit 2.
    const lut = media && !override && media.lut ? this.lutTexture(media.lut.id, lookup) : null;
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_3D, lut ?? this.emptyLut);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(this.u(prog, "uLut"), 2);
    gl.uniform1i(this.u(prog, "uLutOn"), lut ? 1 : 0);
    gl.uniform1f(this.u(prog, "uLutAmt"), media?.lut?.amount ?? 0);
    this.setAdjust(prog, media && !override ? media : null);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  /** Curves + wheels table for a grade (cached by its settings) on texture unit 3. */
  private gradeTexture(g: Grade): WebGLTexture {
    const key = JSON.stringify(g);
    const hit = this.grades.get(key);
    if (hit) return hit;
    const gl = this.gl;
    if (this.grades.size > 32) {
      for (const t of this.grades.values()) gl.deleteTexture(t);
      this.grades.clear();
    }
    const tex = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, gradeTable(g));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.activeTexture(gl.TEXTURE0);
    this.grades.set(key, tex);
    return tex;
  }

  private setAdjust(prog: Program, clip: { adjust: Adjust; filter: FilterId; filterAmount: number; grade?: Grade | null } | null) {
    const gl = this.gl;
    if (!clip) {
      gl.uniform1i(this.u(prog, "uAdjustOn"), 0);
      return;
    }
    const f = FILTERS[clip.filter] ?? FILTERS.none;
    const amt = clip.filter === "none" ? 0 : clip.filterAmount;
    const a = clip.adjust;
    const v = (key: keyof Adjust) => a[key] + (f.adjust[key] ?? 0) * amt;
    const graded = !gradeIsNeutral(clip.grade);
    const on = graded || clip.filter !== "none" || Object.values(a).some((x) => Math.abs(x) > 1e-4);
    gl.uniform1i(this.u(prog, "uAdjustOn"), on ? 1 : 0);
    if (!on) return;
    gl.uniform1i(this.u(prog, "uGradeOn"), graded ? 1 : 0);
    if (graded) {
      this.bindTex(3, this.gradeTexture(clip.grade!));
      gl.uniform1i(this.u(prog, "uGrade"), 3);
    }
    gl.uniform1f(this.u(prog, "uBrightness"), v("brightness"));
    gl.uniform1f(this.u(prog, "uContrast"), v("contrast"));
    gl.uniform1f(this.u(prog, "uSaturation"), v("saturation"));
    gl.uniform1f(this.u(prog, "uExposure"), v("exposure"));
    gl.uniform1f(this.u(prog, "uTemperature"), v("temperature"));
    gl.uniform1f(this.u(prog, "uTint"), v("tint"));
    gl.uniform1f(this.u(prog, "uHue"), v("hue"));
    gl.uniform1f(this.u(prog, "uVignette"), Math.min(1, v("vignette")));
    gl.uniform1f(this.u(prog, "uMono"), (f.mono ?? 0) * amt);
    gl.uniform1f(this.u(prog, "uSepia"), (f.sepia ?? 0) * amt);
  }

  /** Adjustment layer / region blur: process `cur` into `out`. */
  private applyAdjustment(p: Project, layer: ClipLayer & { clip: AdjustmentClip }, cur: Target, out: Target, lookup: Lookup) {
    void lookup;
    const gl = this.gl;
    const clip = layer.clip;
    const s = layer.state;
    const W = p.settings.width;
    const H = p.settings.height;
    const region = clip.region;
    const full = region.shape === "full";
    const rw = full ? W : region.w * W * s.scale;
    const rh = full ? H : region.h * H * s.scale;
    this.boxes.set(clip.id, { w: rw, h: rh });
    let src: Target = cur;
    const fx = activeFx(clip.effects);
    if (fx.length) {
      // Effects on the composite itself (no crop or rotation: the normalise step is a straight copy).
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, cur.tex);
      src = this.runClipEffects(clip, { w: this.width, h: this.height, rot: 0, processed: false }, this.width, this.height, fx, layer.local / 1_000_000).target;
    }
    this.bindTarget(out);
    this.blending(false);
    const prog = this.adjustProg;
    gl.useProgram(prog.prog);
    this.bindTex(0, cur.tex);
    this.bindTex(1, src.tex);
    gl.uniform1i(this.u(prog, "uOrig"), 0);
    gl.uniform1i(this.u(prog, "uSrc"), 1);
    gl.uniform1f(this.u(prog, "uOpacity"), Math.max(0, Math.min(1, s.opacity)));
    const k = this.width / W;
    gl.uniform1i(this.u(prog, "uRegion"), full ? 0 : region.shape === "rect" ? 1 : 2);
    gl.uniform4f(this.u(prog, "uRect"), s.x * W * k, s.y * H * k, (rw * k) / 2, (rh * k) / 2);
    gl.uniform1f(this.u(prog, "uRegionRot"), s.rotation);
    gl.uniform1f(this.u(prog, "uRegionFeather"), region.feather);
    gl.uniform2f(this.u(prog, "uCanvasPx"), this.width, this.height);
    this.setAdjust(prog, clip);
    this.pass();
  }

  /** Composite layers bottom to top into a target. `prefix` keeps a compound clip's buffers apart from the outer ones. */
  private compose(p: Project, layers: Layer[], lookup: Lookup, prefix: string, transparent: boolean): Target {
    const gl = this.gl;
    let cur = this.target(`${prefix}comp0`, this.width, this.height);
    let other = this.target(`${prefix}comp1`, this.width, this.height);
    this.bindTarget(cur);
    if (transparent) this.clear(0, 0, 0, 0);
    else {
      const bg = p.settings.background;
      const bgColor = bg.kind === "color" ? cssColor(bg.color) : ([0, 0, 0, 1] as const);
      this.clear(bgColor[0], bgColor[1], bgColor[2], 1);
      this.drawBackground(p, layers, lookup, cur);
    }

    for (const layer of layers) {
      if (layer.kind === "clip") {
        const clip = layer.clip;
        if (clip.type === "adjustment") {
          this.applyAdjustment(p, layer as ClipLayer & { clip: AdjustmentClip }, cur, other, lookup);
          [cur, other] = [other, cur];
          continue;
        }
        if (clip.blend === "normal") {
          this.drawClip(p, layer, lookup, cur);
          continue;
        }
        const tmp = this.target(`${prefix}layer`, this.width, this.height);
        this.bindTarget(tmp);
        this.clear();
        this.drawClip(p, layer, lookup, tmp);
        this.blendPass(cur, tmp, other, BLEND_MODES.indexOf(clip.blend));
        [cur, other] = [other, cur];
        continue;
      }
      const a = this.target(`${prefix}A`, this.width, this.height);
      const b = this.target(`${prefix}B`, this.width, this.height);
      for (const [t, l] of [
        [a, layer.a],
        [b, layer.b],
      ] as const) {
        this.bindTarget(t);
        this.clear();
        if (l.clip.type !== "adjustment") this.drawClip(p, l, lookup, t);
      }
      this.bindTarget(cur);
      this.blending(true);
      const prog = this.transProgram(layer.transition.type);
      gl.useProgram(prog.prog);
      this.bindTex(0, a.tex);
      this.bindTex(1, b.tex);
      gl.uniform1i(this.u(prog, "uA"), 0);
      gl.uniform1i(this.u(prog, "uB"), 1);
      gl.uniform1f(this.u(prog, "uP"), layer.progress);
      gl.uniform2fv(this.u(prog, "uDir"), DIR[layer.transition.direction] ?? DIR.left);
      gl.uniform1f(this.u(prog, "uRatio"), this.width / this.height);
      this.pass();
    }
    return cur;
  }

  /**
   * A compound clip's picture: its inner layers composited on a see-through buffer, then turned the right way up
   * into a buffer that reads like a decoded frame (top at v = 0). Leaves it bound to unit 0.
   */
  private compoundSource(layer: ClipLayer, lookup: Lookup): Target {
    const gl = this.gl;
    const inner = layer.inner!;
    const id = layer.clip.id;
    const comp = this.compose(inner.project, inner.layers, lookup, `seq:${id}:`, true);
    const out = this.target(`seq:${id}:out`, this.width, this.height);
    this.bindTarget(out);
    this.blending(false);
    gl.useProgram(this.normProg.prog);
    this.bindTex(0, comp.tex);
    gl.uniform1i(this.u(this.normProg, "uTex"), 0);
    gl.uniform4f(this.u(this.normProg, "uCrop"), 0, 0, 0, 0);
    gl.uniform2f(this.u(this.normProg, "uFlip"), 0, 1);
    gl.uniform1i(this.u(this.normProg, "uRot"), 0);
    this.setStab(this.normProg, 0, true);
    this.pass();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, out.tex);
    return out;
  }

  private drawBackground(p: Project, layers: Layer[], lookup: Lookup, cur: Target) {
    const gl = this.gl;
    const bg = p.settings.background;
    if (bg.kind === "gradient") {
      this.bindTarget(cur);
      this.blending(false);
      gl.useProgram(this.gradProg.prog);
      const a = cssColor(bg.from);
      const b = cssColor(bg.to);
      gl.uniform3f(this.u(this.gradProg, "uFrom"), a[0], a[1], a[2]);
      gl.uniform3f(this.u(this.gradProg, "uTo"), b[0], b[1], b[2]);
      gl.uniform1f(this.u(this.gradProg, "uAngle"), bg.angle);
      this.pass();
      return;
    }
    if (bg.kind === "image") {
      const media = getMedia(p, bg.mediaId);
      if (!media || media.kind !== "image") return;
      const clip = { ...newMediaClip(media, "", 0), id: `bg:${media.id}`, fit: "fill" as const };
      const layer: ClipLayer = { kind: "clip", clip, track: mainTrack(p), local: 0, sourceTime: 0, state: { x: 0.5, y: 0.5, scale: 1, rotation: 0, opacity: 1 } };
      if (bg.blur > 0.01) this.drawBlurred(p, layer, lookup, bg.blur, cur);
      else this.drawClip(p, layer, lookup, cur, { fill: true });
      return;
    }
    if (bg.kind !== "blur") return;
    const main = mainTrack(p).id;
    for (const l of layers) {
      const c = l.kind === "clip" ? l : l.progress < 0.5 ? l.a : l.b;
      if (c.clip.trackId === main && c.clip.type === "media") {
        this.drawBlurred(p, c, lookup, bg.amount, cur);
        return;
      }
    }
  }

  /** Blurred, zoomed copy of a clip behind everything (vertical videos from landscape clips, image backgrounds). */
  private drawBlurred(p: Project, layer: ClipLayer, lookup: Lookup, amount: number, cur: Target) {
    const gl = this.gl;
    const div = 8;
    const w = Math.max(8, Math.round(this.width / div));
    const h = Math.max(8, Math.round(this.height / div));
    const t1 = this.target("blur1", w, h);
    const t2 = this.target("blur2", w, h);
    this.bindTarget(t1);
    this.clear(0, 0, 0, 1);
    this.drawClip(p, { ...layer, clip: { ...layer.clip, effects: [], mask: null } as MediaClip }, lookup, t1, { fill: true });
    this.blending(false);
    const passes = Math.max(1, Math.round(2 + amount * 4));
    gl.useProgram(this.blurProg.prog);
    gl.uniform1i(this.u(this.blurProg, "uTex"), 0);
    for (let i = 0; i < passes; i++) {
      this.bindTarget(t2);
      this.bindTex(0, t1.tex);
      gl.uniform2f(this.u(this.blurProg, "uStep"), 1 / w, 0);
      this.pass();
      this.bindTarget(t1);
      this.bindTex(0, t2.tex);
      gl.uniform2f(this.u(this.blurProg, "uStep"), 0, 1 / h);
      this.pass();
    }
    this.bindTarget(cur);
    this.blending(true);
    gl.useProgram(this.copyProg.prog);
    this.bindTex(0, t1.tex);
    gl.uniform1i(this.u(this.copyProg, "uTex"), 0);
    gl.uniform1f(this.u(this.copyProg, "uOpacity"), 0.85);
    this.pass();
  }

  /** Forget a cached LUT texture (after the LUT file changed). */
  forgetLut(id: string) {
    const t = this.luts.get(id);
    if (t) this.gl.deleteTexture(t);
    this.luts.delete(id);
  }

  dispose() {
    const gl = this.gl;
    for (const t of this.textures.values()) gl.deleteTexture(t.tex);
    for (const t of this.targets.values()) this.deleteTarget(t);
    for (const t of this.luts.values()) gl.deleteTexture(t);
    for (const t of this.grades.values()) gl.deleteTexture(t);
    this.grades.clear();
    this.textures.clear();
    this.targets.clear();
    this.drawn.clear();
    this.luts.clear();
    // Only throw away the context of a canvas nobody reuses (export). The preview's on-page canvas gets a new
    // renderer when React mounts the preview again (always twice in development): a lost context there would
    // leave the preview blank for good.
    const onPage = typeof HTMLCanvasElement !== "undefined" && gl.canvas instanceof HTMLCanvasElement;
    if (!onPage) gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
