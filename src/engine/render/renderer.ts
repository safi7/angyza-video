/**
 * WebGL2 compositor. Draws the layer list from evaluate.ts onto a canvas at any output size.
 * The same class renders the preview and the export, so what you see is what you get.
 */
import type { VideoSample } from "mediabunny";
import type { ClipLayer, Layer } from "../evaluate";
import { FILTERS } from "../presets";
import { getMedia, mainTrack } from "../timeline";
import type { Clip, Direction, MediaClip, Project } from "../types";
import { cssColor, drawElement, drawShape, drawText, type Drawn } from "./draw2d";
import { BLUR_FS, COPY_FS, FULL_VS, LAYER_FS, LAYER_VS, TRANSITION_FS } from "./shaders";

export type Lookup = {
  /** Current decoded frame for a media clip (null while loading or when missing). */
  video(clipId: string): VideoSample | null;
  image(mediaId: string): ImageBitmap | null;
  icon(name: string, color: string): HTMLImageElement | null;
};

type Program = { prog: WebGLProgram; loc: Map<string, WebGLUniformLocation | null> };
type Tex = { tex: WebGLTexture; w: number; h: number; key: string };
type Target = { fb: WebGLFramebuffer; tex: WebGLTexture; w: number; h: number };

const TRANSITION_TYPE = { dissolve: 0, "dip-black": 1, "dip-white": 2, wipe: 3, slide: 4, push: 5 } as const;
const DIR: Record<Direction, [number, number]> = { left: [-1, 0], right: [1, 0], up: [0, 1], down: [0, -1] };

export class Renderer {
  readonly gl: WebGL2RenderingContext;
  private layerProg: Program;
  private copyProg: Program;
  private blurProg: Program;
  private transProg: Program;
  private quad: WebGLBuffer;
  private vao: WebGLVertexArrayObject;
  private textures = new Map<string, Tex>();
  private drawn = new Map<string, { key: string; d: Drawn }>();
  private targets = new Map<string, Target>();
  private used = new Set<string>();
  width = 0;
  height = 0;
  lost = false;
  /** Size of each clip drawn in the last frame, in project pixels (after scale, before rotation). */
  readonly boxes = new Map<string, { w: number; h: number }>();

  constructor(readonly canvas: HTMLCanvasElement | OffscreenCanvas, opts: { preserve?: boolean } = {}) {
    const gl = canvas.getContext("webgl2", {
      alpha: false,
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
    this.transProg = this.program(FULL_VS, TRANSITION_FS);
    this.quad = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]), gl.STATIC_DRAW);
    this.vao = gl.createVertexArray()!;
    gl.bindVertexArray(this.vao);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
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
    const existing = this.targets.get(name);
    if (existing && existing.w === w && existing.h === h) return existing;
    if (existing) this.deleteTarget(existing);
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
    const t = { fb, tex, w, h };
    this.targets.set(name, t);
    return t;
  }

  private deleteTarget(t: Target) {
    this.gl.deleteFramebuffer(t.fb);
    this.gl.deleteTexture(t.tex);
  }

  /** Upload a source into a named texture. `key` unchanged → skip the upload. */
  private texture(name: string, key: string, source: TexImageSource, w: number, h: number): Tex {
    const gl = this.gl;
    this.used.add(name);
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

  /** Output pixels per project pixel. */
  private scaleOf(p: Project) {
    return this.width / p.settings.width;
  }

  private drawnFor(p: Project, clip: Clip, lookup: Lookup): Drawn | null {
    const k = this.scaleOf(p);
    const unit = (k * p.settings.height) / 1080;
    const W = p.settings.width;
    const H = p.settings.height;
    let key = "";
    if (clip.type === "text") key = JSON.stringify([clip.text, clip.style, unit]);
    else if (clip.type === "shape") key = JSON.stringify([clip.shape, clip.width, clip.height, clip.fill, clip.stroke, clip.strokeWidth, unit, W, H]);
    else if (clip.type === "element") key = JSON.stringify([clip.element, clip.size, k, H]);
    const hit = this.drawn.get(clip.id);
    if (hit && hit.key === key) return hit.d;
    let d: Drawn | null = null;
    if (clip.type === "text") d = drawText(clip, unit);
    else if (clip.type === "shape") d = drawShape(clip, W, H, k, unit);
    else if (clip.type === "element") {
      const icon = clip.element.kind === "icon" ? lookup.icon(clip.element.name, clip.element.color) : null;
      d = drawElement(clip, H, k, icon);
    }
    if (!d) return null;
    // Sizes in project pixels.
    d = { ...d, width: d.canvas.width / k, height: d.canvas.height / k };
    this.drawn.set(clip.id, { key, d });
    return d;
  }

  /** Draw everything at one moment. */
  render(p: Project, layers: Layer[], lookup: Lookup) {
    const gl = this.gl;
    if (this.lost) return;
    this.used.clear();
    this.boxes.clear();
    gl.bindVertexArray(this.vao);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.width, this.height);
    const bg = p.settings.background;
    const bgColor = bg.kind === "color" ? cssColor(bg.color) : ([0, 0, 0, 1] as const);
    gl.clearColor(bgColor[0], bgColor[1], bgColor[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    if (bg.kind === "blur") this.drawBlurBackground(p, layers, lookup, bg.amount);

    for (const layer of layers) {
      if (layer.kind === "clip") this.drawClip(p, layer, lookup, null);
      else {
        const a = this.target("A", this.width, this.height);
        const b = this.target("B", this.width, this.height);
        for (const [t, l] of [
          [a, layer.a],
          [b, layer.b],
        ] as const) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
          gl.viewport(0, 0, t.w, t.h);
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
          this.drawClip(p, l, lookup, t);
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, this.width, this.height);
        const prog = this.transProg;
        gl.useProgram(prog.prog);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, a.tex);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, b.tex);
        gl.uniform1i(this.u(prog, "uA"), 0);
        gl.uniform1i(this.u(prog, "uB"), 1);
        gl.uniform1f(this.u(prog, "uP"), layer.progress);
        gl.uniform1i(this.u(prog, "uType"), TRANSITION_TYPE[layer.transition.type]);
        gl.uniform2fv(this.u(prog, "uDir"), DIR[layer.transition.direction]);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        gl.activeTexture(gl.TEXTURE0);
      }
    }
    // Free textures of clips no longer on screen.
    for (const [name, t] of this.textures) {
      if (!this.used.has(name) && !name.startsWith("img:")) {
        gl.deleteTexture(t.tex);
        this.textures.delete(name);
      }
    }
  }

  /** Source for a clip: texture bound to unit 0, plus its natural size and rotation in quarter turns. */
  private bindSource(p: Project, clip: Clip, lookup: Lookup): { w: number; h: number; rot: number } | null {
    if (clip.type === "media") {
      const media = getMedia(p, clip.mediaId);
      if (!media) return null;
      if (media.kind === "image") {
        const bmp = lookup.image(media.id);
        if (!bmp) return null;
        this.texture(`img:${media.id}`, "1", bmp, bmp.width, bmp.height);
        return { w: bmp.width, h: bmp.height, rot: 0 };
      }
      const sample = lookup.video(clip.id);
      if (!sample) return null;
      const src = sample.toCanvasImageSource();
      const w = "displayWidth" in src ? src.displayWidth : src.width;
      const h = "displayHeight" in src ? src.displayHeight : src.height;
      this.texture(`v:${clip.id}`, `${sample.timestamp}`, src, w, h);
      return { w, h, rot: Math.round((sample.rotation ?? 0) / 90) % 4 };
    }
    const d = this.drawnFor(p, clip, lookup);
    if (!d) return null;
    this.texture(`d:${clip.id}`, `${this.drawn.get(clip.id)?.key}`, d.canvas, d.canvas.width, d.canvas.height);
    return { w: d.width, h: d.height, rot: 0 };
  }

  private drawClip(p: Project, layer: ClipLayer, lookup: Lookup, target: Target | null, override?: { fill: boolean }) {
    const gl = this.gl;
    const clip = layer.clip;
    gl.activeTexture(gl.TEXTURE0);
    const src = this.bindSource(p, clip, lookup);
    if (!src) return;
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
      rot = (rot + Math.round(media.rotate90 / 90)) % 4;
      if (rot % 2 === 1) [w, h] = [h, w];
      crop = media.crop;
      flipH = media.flipH;
      flipV = media.flipV;
      const cw = w * Math.max(0.01, 1 - crop.left - crop.right);
      const ch = h * Math.max(0.01, 1 - crop.top - crop.bottom);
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
    const cx = override ? W / 2 : s.x * W;
    const cy = override ? H / 2 : s.y * H;
    const angle = override ? 0 : (s.rotation * Math.PI) / 180;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    // Model: corner (0..1) → project px → output px.
    const k = (target ? target.w : this.width) / W;
    const m = new Float32Array([
      pw * cos * k, pw * sin * k, 0,
      -ph * sin * k, ph * cos * k, 0,
      (cx - (pw * cos - ph * sin) / 2) * k, (cy - (pw * sin + ph * cos) / 2) * k, 1,
    ]);
    const prog = this.layerProg;
    gl.useProgram(prog.prog);
    gl.uniformMatrix3fv(this.u(prog, "uModel"), false, m);
    gl.uniform2f(this.u(prog, "uCanvas"), target ? target.w : this.width, target ? target.h : this.height);
    gl.uniform4f(this.u(prog, "uCrop"), crop.left, crop.top, crop.right, crop.bottom);
    gl.uniform2f(this.u(prog, "uFlip"), flipH ? 1 : 0, flipV ? 1 : 0);
    gl.uniform1i(this.u(prog, "uRot"), rot);
    gl.uniform1i(this.u(prog, "uTex"), 0);
    gl.uniform1f(this.u(prog, "uOpacity"), override ? 1 : Math.max(0, Math.min(1, s.opacity)));
    this.setAdjust(media && !override ? media : null);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  private setAdjust(clip: MediaClip | null) {
    const gl = this.gl;
    const prog = this.layerProg;
    if (!clip) {
      gl.uniform1i(this.u(prog, "uAdjustOn"), 0);
      return;
    }
    const f = FILTERS[clip.filter] ?? FILTERS.none;
    const amt = clip.filter === "none" ? 0 : clip.filterAmount;
    const a = clip.adjust;
    const v = (key: keyof typeof a) => a[key] + (f.adjust[key] ?? 0) * amt;
    const on = clip.filter !== "none" || Object.values(a).some((x) => Math.abs(x) > 1e-4);
    gl.uniform1i(this.u(prog, "uAdjustOn"), on ? 1 : 0);
    if (!on) return;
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

  /** Blurred, zoomed copy of the main-track clip behind everything (for vertical videos from landscape clips). */
  private drawBlurBackground(p: Project, layers: Layer[], lookup: Lookup, amount: number) {
    const gl = this.gl;
    const main = mainTrack(p).id;
    let layer: ClipLayer | null = null;
    for (const l of layers) {
      const c = l.kind === "clip" ? l : l.progress < 0.5 ? l.a : l.b;
      if (c.clip.trackId === main && c.clip.type === "media") {
        layer = c;
        break;
      }
    }
    if (!layer) return;
    const div = 8;
    const w = Math.max(8, Math.round(this.width / div));
    const h = Math.max(8, Math.round(this.height / div));
    const t1 = this.target("blur1", w, h);
    const t2 = this.target("blur2", w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t1.fb);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    this.drawClip(p, layer, lookup, t1, { fill: true });
    const passes = Math.max(1, Math.round(2 + amount * 4));
    gl.useProgram(this.blurProg.prog);
    gl.uniform1i(this.u(this.blurProg, "uTex"), 0);
    for (let i = 0; i < passes; i++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, t2.fb);
      gl.bindTexture(gl.TEXTURE_2D, t1.tex);
      gl.uniform2f(this.u(this.blurProg, "uStep"), 1 / w, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.bindFramebuffer(gl.FRAMEBUFFER, t1.fb);
      gl.bindTexture(gl.TEXTURE_2D, t2.tex);
      gl.uniform2f(this.u(this.blurProg, "uStep"), 0, 1 / h);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.width, this.height);
    gl.useProgram(this.copyProg.prog);
    gl.bindTexture(gl.TEXTURE_2D, t1.tex);
    gl.uniform1i(this.u(this.copyProg, "uTex"), 0);
    gl.uniform1f(this.u(this.copyProg, "uOpacity"), 0.85);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  dispose() {
    const gl = this.gl;
    for (const t of this.textures.values()) gl.deleteTexture(t.tex);
    for (const t of this.targets.values()) this.deleteTarget(t);
    this.textures.clear();
    this.targets.clear();
    this.drawn.clear();
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
