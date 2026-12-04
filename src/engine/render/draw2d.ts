/**
 * Text, shapes, icons and emoji are drawn with Canvas 2D at the output scale, then uploaded as textures.
 * Sizes in the project are "pixels at a 1080 px tall canvas" (`unit`), so a title looks the same at any resolution.
 */
import { icons as lucideIcons } from "lucide";
import type { ElementClip, ShapeClip, TextClip } from "../types";

export type Drawn = { canvas: OffscreenCanvas; width: number; height: number };

/** Map a CSS colour to [r, g, b, a] 0..1 using the browser's parser. */
const colorCache = new Map<string, [number, number, number, number]>();
let colorCtx: OffscreenCanvasRenderingContext2D | null = null;
export function cssColor(css: string): [number, number, number, number] {
  const hit = colorCache.get(css);
  if (hit) return hit;
  colorCtx ??= new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true })!;
  colorCtx.clearRect(0, 0, 1, 1);
  colorCtx.fillStyle = "black";
  colorCtx.fillStyle = css;
  colorCtx.fillRect(0, 0, 1, 1);
  const d = colorCtx.getImageData(0, 0, 1, 1).data;
  const v: [number, number, number, number] = [d[0]! / 255, d[1]! / 255, d[2]! / 255, d[3]! / 255];
  colorCache.set(css, v);
  return v;
}

function fontString(clip: TextClip, px: number) {
  const s = clip.style;
  const family = s.font.includes(" ") ? `"${s.font}"` : s.font;
  return `${s.italic ? "italic " : ""}${s.bold ? "700" : "400"} ${px}px ${family}, "Vazirmatn", "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
}

/** Draw a text clip. `unit` = output pixels per project unit (outputHeight / 1080). */
export function drawText(clip: TextClip, unit: number): Drawn {
  const s = clip.style;
  const px = Math.max(1, s.size * unit);
  const lines = (clip.text || " ").split("\n");
  const measure = new OffscreenCanvas(1, 1).getContext("2d")!;
  measure.font = fontString(clip, px);
  const spacing = s.letterSpacing * px;
  if ("letterSpacing" in measure) (measure as unknown as { letterSpacing: string }).letterSpacing = `${spacing}px`;
  const widths = lines.map((l) => measure.measureText(l).width);
  const lineH = px * s.lineHeight;
  const outline = s.outlineWidth * unit;
  const padX = px * (s.box ? 0.35 : 0.1) + outline + (s.shadow ? px * 0.08 : 0);
  const padY = px * (s.box ? 0.2 : 0.1) + outline + (s.shadow ? px * 0.08 : 0);
  const textW = Math.max(1, ...widths);
  const w = Math.ceil(textW + padX * 2);
  const h = Math.ceil(lineH * lines.length + padY * 2);
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext("2d")!;
  ctx.font = fontString(clip, px);
  if ("letterSpacing" in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = `${spacing}px`;
  ctx.textBaseline = "middle";
  if (s.box) {
    ctx.globalAlpha = s.boxOpacity;
    ctx.fillStyle = s.boxColor;
    const r = px * 0.2;
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, r);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  lines.forEach((line, i) => {
    const lw = widths[i]!;
    const x = s.align === "left" ? padX : s.align === "right" ? w - padX - lw : (w - lw) / 2;
    const y = padY + lineH * (i + 0.5);
    if (s.shadow) {
      ctx.shadowColor = s.shadowColor;
      ctx.shadowBlur = px * 0.12;
      ctx.shadowOffsetY = px * 0.04;
    }
    if (outline > 0) {
      ctx.lineJoin = "round";
      ctx.lineWidth = outline * 2;
      ctx.strokeStyle = s.outlineColor;
      ctx.strokeText(line, x, y);
      ctx.shadowColor = "transparent";
    }
    ctx.fillStyle = s.color;
    ctx.fillText(line, x, y);
    ctx.shadowColor = "transparent";
  });
  return { canvas, width: w / unit, height: h / unit };
}

/** `k` = output px per project px, `unit` = output px per 1080-unit. */
export function drawShape(clip: ShapeClip, projectW: number, projectH: number, k: number, unit: number): Drawn {
  const w = Math.max(2, Math.round(clip.width * projectW * k));
  const h = Math.max(2, Math.round(clip.height * projectH * k));
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext("2d")!;
  const sw = clip.strokeWidth * unit;
  ctx.fillStyle = clip.fill;
  ctx.strokeStyle = clip.stroke;
  ctx.lineWidth = sw;
  ctx.beginPath();
  if (clip.shape === "circle") ctx.ellipse(w / 2, h / 2, Math.max(1, w / 2 - sw / 2), Math.max(1, h / 2 - sw / 2), 0, 0, Math.PI * 2);
  else if (clip.shape === "rounded") ctx.roundRect(sw / 2, sw / 2, w - sw, h - sw, Math.min(w, h) * 0.18);
  else ctx.rect(sw / 2, sw / 2, w - sw, h - sw);
  ctx.fill();
  if (sw > 0) ctx.stroke();
  return { canvas, width: w, height: h };
}

type IconNode = [string, Record<string, string | number>][];

function iconSvg(name: string, color: string) {
  const node = (lucideIcons as Record<string, IconNode>)[name];
  if (!node) return null;
  const inner = node
    .map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${String(v).replace(/"/g, "")}"`).join(" ")}/>`)
    .join("");
  const safe = color.replace(/[^#a-zA-Z0-9(),.\s%-]/g, "");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${safe}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
}

const iconImages = new Map<string, Promise<HTMLImageElement | null>>();
export function loadIcon(name: string, color: string) {
  const key = `${name}|${color}`;
  let p = iconImages.get(key);
  if (!p) {
    p = (async () => {
      const svg = iconSvg(name, color);
      if (!svg) return null;
      const img = new Image();
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
      await img.decode();
      return img;
    })().catch(() => null);
    iconImages.set(key, p);
  }
  return p;
}

/** Icon must be preloaded with loadIcon; returns null until it is. */
export function drawElement(clip: ElementClip, projectH: number, k: number, icon: HTMLImageElement | null): Drawn | null {
  const size = Math.max(4, Math.round(clip.size * projectH * k));
  const canvas = new OffscreenCanvas(size, size);
  const ctx = canvas.getContext("2d")!;
  if (clip.element.kind === "emoji") {
    ctx.font = `${Math.round(size * 0.82)}px "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(clip.element.char, size / 2, size / 2 + size * 0.04);
  } else {
    if (!icon) return null;
    ctx.drawImage(icon, 0, 0, size, size);
  }
  return { canvas, width: size, height: size };
}
