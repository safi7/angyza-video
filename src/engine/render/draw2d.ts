/**
 * Text, captions, shapes, icons, emoji, stickers, progress bars and countdowns are drawn with Canvas 2D at the
 * output scale, then uploaded as textures. Sizes in the project are "pixels at a 1080 px tall canvas" (`unit`),
 * so a title looks the same at any resolution. Animated text is redrawn per frame; static text is cached.
 */
import { activeWord, wordsOf } from "../captions";
import { ease } from "../keyframes";
import type { CaptionClip, CaptionStyle, ElementClip, ShapeClip, StickerId, TextClip, TextStyle, Us } from "../types";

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

type Ctx = OffscreenCanvasRenderingContext2D;

function family(font: string) {
  return font.includes(" ") ? `"${font}"` : font;
}

function fontString(font: string, px: number, bold: boolean, italic: boolean) {
  return `${italic ? "italic " : ""}${bold ? "700" : "400"} ${px}px ${family(font)}, "Vazirmatn", "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
}

function setSpacing(ctx: Ctx, px: number) {
  if ("letterSpacing" in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = `${px}px`;
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

// Rich text ---------------------------------------------------------------------------------------

type RunStyle = { bold: boolean; italic: boolean; highlight: boolean; color: string | null };
type Run = { text: string; style: RunStyle };

/** Parse **bold**, *italic*, ==highlight== and [text]{colour} into styled runs. Plain text when `rich` is off. */
export function parseRich(line: string, base: TextStyle): Run[] {
  const plain: RunStyle = { bold: base.bold, italic: base.italic, highlight: false, color: null };
  if (!base.rich) return [{ text: line, style: plain }];
  const runs: Run[] = [];
  const cur: RunStyle = { ...plain };
  let buf = "";
  const flush = () => {
    if (buf) runs.push({ text: buf, style: { ...cur } });
    buf = "";
  };
  for (let i = 0; i < line.length; i++) {
    const rest = line.slice(i);
    if (rest.startsWith("**")) {
      flush();
      cur.bold = !cur.bold;
      i++;
      continue;
    }
    if (rest.startsWith("==")) {
      flush();
      cur.highlight = !cur.highlight;
      i++;
      continue;
    }
    if (rest[0] === "*") {
      flush();
      cur.italic = !cur.italic;
      continue;
    }
    const color = rest.match(/^\[([^\]]+)\]\{([#a-zA-Z0-9(),.%\s-]{1,40})\}/);
    if (color) {
      flush();
      runs.push({ text: color[1]!, style: { ...cur, color: color[2]!.trim() } });
      i += color[0].length - 1;
      continue;
    }
    buf += line[i];
  }
  flush();
  return runs.length ? runs : [{ text: "", style: plain }];
}

// Text animation -------------------------------------------------------------------------------------

type UnitAnim = { alpha: number; dy: number; scale: number; highlight: number };

/** How each unit (letter or word) looks at clip-local time. `count` units, `mode` letters or words. */
function unitAnim(clip: TextClip, local: Us, index: number, count: number): UnitAnim {
  const a = clip.textAnim;
  const out: UnitAnim = { alpha: 1, dy: 0, scale: 1, highlight: 0 };
  if (count <= 0) return out;
  const remaining = clip.duration - local;
  if (a.in !== "none" && a.inDuration > 0 && local < a.inDuration + 1) {
    const p = clamp01(local / a.inDuration);
    // Each unit starts a little after the one before and takes 30% of the animation.
    const q = clamp01((p - (index / count) * 0.7) / 0.3);
    switch (a.in) {
      case "typewriter":
        out.alpha = p * count >= index + 1 ? 1 : 0;
        break;
      case "words":
      case "letters":
        out.alpha = q;
        out.dy = (1 - ease("out", q)) * 0.35;
        break;
      case "bounce":
        out.alpha = clamp01(q * 3);
        out.scale = Math.max(0.01, ease("back", q));
        break;
      case "slide":
        out.alpha = q;
        out.dy = (1 - ease("out", q)) * 0.8;
        break;
      case "highlight":
        out.highlight = clamp01(p * count - index);
        break;
    }
  }
  if (a.out !== "none" && a.outDuration > 0 && remaining < a.outDuration) {
    const p = clamp01(remaining / a.outDuration);
    if (a.out === "typewriter") out.alpha *= p * count >= index + 1 ? 1 : 0;
    else {
      // Units leave in reading order: the first one goes first.
      const r = count - 1 - index;
      const q = clamp01((p - (r / count) * 0.7) / 0.3);
      out.alpha *= q;
      out.dy -= (1 - q) * 0.3;
    }
  }
  return out;
}

/** True while letters or words move (the texture must be redrawn every frame). */
export function textAnimating(clip: TextClip, local: Us) {
  const a = clip.textAnim;
  return (a.in !== "none" && local <= a.inDuration + 40_000) || (a.out !== "none" && clip.duration - local <= a.outDuration + 40_000);
}

function unitMode(clip: TextClip): "letters" | "words" | "runs" {
  const k = clip.textAnim.in !== "none" ? clip.textAnim.in : clip.textAnim.out;
  if (k === "typewriter" || k === "letters" || k === "bounce") return "letters";
  if (k === "words" || k === "highlight" || k === "slide") return "words";
  return "runs";
}

// Text layout -----------------------------------------------------------------------------------------

type Item = { text: string; style: RunStyle; x: number; w: number; unit: number };
type Line = { items: Item[]; width: number };

function layoutText(ctx: Ctx, clip: TextClip, px: number, spacing: number) {
  const s = clip.style;
  const mode = unitMode(clip);
  const lines: Line[] = [];
  let unit = 0;
  for (const raw of (clip.text || " ").split("\n")) {
    const runs = parseRich(raw, s);
    const pieces: Run[] = [];
    for (const r of runs) {
      if (mode === "runs") pieces.push(r);
      else if (mode === "words") {
        for (const w of r.text.split(/(\s+)/)) if (w) pieces.push({ text: w, style: r.style });
      }
      else for (const ch of Array.from(r.text)) pieces.push({ text: ch, style: r.style });
    }
    let x = 0;
    const items: Item[] = [];
    for (const piece of pieces) {
      ctx.font = fontString(s.font, px, piece.style.bold, piece.style.italic);
      setSpacing(ctx, spacing);
      const w = ctx.measureText(piece.text).width;
      const blank = /^\s+$/.test(piece.text);
      items.push({ text: piece.text, style: piece.style, x, w, unit: blank ? -1 : unit });
      if (!blank) unit++;
      x += w;
    }
    lines.push({ items, width: x });
  }
  return { lines, units: unit };
}

/** Draw a text clip at clip-local time `local`. `unit` = output pixels per project unit (outputHeight / 1080). */
export function drawText(clip: TextClip, unit: number, local: Us = 0): Drawn {
  const s = clip.style;
  const px = Math.max(1, s.size * unit);
  const measure = new OffscreenCanvas(1, 1).getContext("2d")!;
  const spacing = s.letterSpacing * px;
  const { lines, units } = layoutText(measure, clip, px, spacing);
  const lineH = px * s.lineHeight;
  const outline = s.outlineWidth * unit;
  const glow = s.glow && s.glow.amount > 0 ? px * 0.5 * s.glow.amount : 0;
  const textW = Math.max(1, ...lines.map((l) => l.width));
  const curve = Math.abs(s.curve) > 0.01 ? s.curve : 0;
  const padX = px * (s.box ? 0.35 : 0.1) + outline + (s.shadow ? px * 0.08 : 0) + glow;
  const padY = px * (s.box ? 0.2 : 0.1) + outline + (s.shadow ? px * 0.08 : 0) + glow + px * 0.25;
  // A curved line needs room for the arc's height.
  const arc = curve ? Math.abs(curve) * Math.PI : 0;
  const radius = curve ? textW / arc : 0;
  const sag = curve ? radius * (1 - Math.cos(arc / 2)) : 0;
  const w = Math.ceil(textW + padX * 2);
  const h = Math.ceil(lineH * lines.length + padY * 2 + sag);
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext("2d")!;
  ctx.textBaseline = "middle";
  if (s.box) {
    ctx.globalAlpha = s.boxOpacity;
    ctx.fillStyle = s.boxColor;
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, px * 0.2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  const fill = (x0: number, y0: number, x1: number, y1: number) => {
    if (!s.gradient) return s.color;
    const a = (s.gradient.angle * Math.PI) / 180;
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const r = Math.max(x1 - x0, y1 - y0) / 2;
    const g = ctx.createLinearGradient(cx - Math.cos(a) * r, cy - Math.sin(a) * r, cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    g.addColorStop(0, s.gradient.from);
    g.addColorStop(1, s.gradient.to);
    return g;
  };
  const gradientFill = fill(padX, padY, w - padX, h - padY);

  const paintItem = (item: Item, x: number, y: number, anim: UnitAnim) => {
    if (anim.alpha <= 0.001) return;
    ctx.save();
    ctx.globalAlpha = anim.alpha;
    ctx.translate(x + item.w / 2, y + anim.dy * px);
    if (anim.scale !== 1) ctx.scale(anim.scale, anim.scale);
    ctx.font = fontString(s.font, px, item.style.bold, item.style.italic);
    setSpacing(ctx, spacing);
    const left = -item.w / 2;
    if ((item.style.highlight || anim.highlight > 0) && item.unit >= 0) {
      ctx.save();
      ctx.globalAlpha = anim.alpha * (item.style.highlight ? 1 : anim.highlight);
      ctx.fillStyle = s.highlightColor;
      ctx.beginPath();
      ctx.roundRect(left - px * 0.08, -px * 0.55, (item.w + px * 0.16) * (item.style.highlight ? 1 : clamp01(anim.highlight * 1.5)), px * 1.1, px * 0.15);
      ctx.fill();
      ctx.restore();
    }
    if (glow) {
      ctx.shadowColor = s.glow!.color;
      ctx.shadowBlur = glow;
      ctx.fillStyle = s.glow!.color;
      ctx.fillText(item.text, left, 0);
      ctx.fillText(item.text, left, 0);
      ctx.shadowColor = "transparent";
    }
    if (s.shadow) {
      ctx.shadowColor = s.shadowColor;
      ctx.shadowBlur = px * 0.12;
      ctx.shadowOffsetY = px * 0.04;
    }
    if (outline > 0) {
      ctx.lineJoin = "round";
      ctx.lineWidth = outline * 2;
      ctx.strokeStyle = s.outlineColor;
      ctx.strokeText(item.text, left, 0);
      ctx.shadowColor = "transparent";
    }
    ctx.fillStyle = item.style.color ?? gradientFill;
    ctx.fillText(item.text, left, 0);
    ctx.restore();
  };

  const animated = clip.textAnim.in !== "none" || clip.textAnim.out !== "none";
  lines.forEach((line, li) => {
    const startX = s.align === "left" ? padX : s.align === "right" ? w - padX - line.width : (w - line.width) / 2;
    const baseY = padY + lineH * (li + 0.5);
    for (const item of line.items) {
      const anim = animated && item.unit >= 0 ? unitAnim(clip, local, item.unit, units) : { alpha: 1, dy: 0, scale: 1, highlight: 0 };
      if (!curve) {
        paintItem(item, startX + item.x, baseY, anim);
        continue;
      }
      // Along an arc: each piece sits on a circle, turned to follow it. curve > 0 arches up, < 0 bends down.
      const theta = (startX + item.x + item.w / 2 - w / 2) / radius;
      const drop = radius * (1 - Math.cos(theta));
      ctx.save();
      ctx.translate(w / 2 + Math.sin(theta) * radius, curve > 0 ? baseY + drop : baseY + sag - drop);
      ctx.rotate(curve > 0 ? theta : -theta);
      paintItem(item, -item.w / 2, 0, anim);
      ctx.restore();
    }
  });
  return { canvas, width: w / unit, height: h / unit };
}

// Captions ---------------------------------------------------------------------------------------------

const EMOJI_WORDS: [RegExp, string][] = [
  [/^(love|loved|heart)$/i, "❤️"],
  [/^(fire|hot|lit)$/i, "🔥"],
  [/^(money|cash|price|sale)$/i, "💰"],
  [/^(funny|laugh|lol)$/i, "😂"],
  [/^(wow|amazing|crazy)$/i, "🤯"],
  [/^(idea|tip|tips)$/i, "💡"],
  [/^(yes|done|right)$/i, "✅"],
  [/^(fast|quick|now)$/i, "⚡"],
  [/^(new)$/i, "✨"],
];

function emojiFor(word: string) {
  const clean = word.replace(/[^\p{L}\p{N}]/gu, "");
  return EMOJI_WORDS.find(([re]) => re.test(clean))?.[1] ?? null;
}

/**
 * Draw one caption line with its track style. `maxW` = widest line in output pixels.
 * Word highlight follows the word timings (or an even spread).
 */
export function drawCaption(clip: CaptionClip, style: CaptionStyle, unit: number, local: Us, maxW: number): Drawn {
  const px = Math.max(1, style.size * unit);
  const words = wordsOf(clip);
  const current = activeWord(words, local);
  const measure = new OffscreenCanvas(1, 1).getContext("2d")!;
  const font = (scale = 1) => fontString(style.font, px * scale, style.bold, false);
  measure.font = font();
  const text = (w: string) => (style.uppercase ? w.toLocaleUpperCase() : w);
  const space = measure.measureText(" ").width;
  // Wrap words into lines.
  const lines: { idx: number; w: number }[][] = [[]];
  let lineW = 0;
  words.forEach((wd, i) => {
    const ww = measure.measureText(text(wd.text)).width;
    if (lineW > 0 && lineW + space + ww > maxW) {
      lines.push([]);
      lineW = 0;
    }
    lines[lines.length - 1]!.push({ idx: i, w: ww });
    lineW += (lineW > 0 ? space : 0) + ww;
  });
  const lineH = px * 1.25;
  const widths = lines.map((l) => l.reduce((a, b) => a + b.w, 0) + space * Math.max(0, l.length - 1));
  const emoji = style.preset === "emoji" ? words.map((w) => emojiFor(w.text)).find(Boolean) : null;
  const outline = style.preset === "outline" || style.preset === "karaoke" || style.preset === "pop" ? px * 0.09 : 0;
  const pad = px * 0.35 + outline;
  const w = Math.ceil(Math.max(1, ...widths) + pad * 2 + (emoji ? px * 1.2 : 0));
  const h = Math.ceil(lineH * lines.length + pad * 2);
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext("2d")!;
  ctx.textBaseline = "middle";
  lines.forEach((line, li) => {
    const lw = widths[li]!;
    let x = (w - lw - (emoji && li === lines.length - 1 ? px * 1.2 : 0)) / 2;
    const y = pad + lineH * (li + 0.5);
    if (style.preset === "box") {
      ctx.globalAlpha = 0.75;
      ctx.fillStyle = style.boxColor;
      ctx.beginPath();
      ctx.roundRect(x - px * 0.3, y - lineH / 2, lw + px * 0.6, lineH, px * 0.18);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    for (const { idx, w: ww } of line) {
      const word = text(words[idx]!.text);
      const spoken = idx <= current;
      const isCurrent = idx === current;
      let scale = 1;
      let color = style.color;
      if (style.preset === "karaoke" && spoken) color = style.highlightColor;
      if ((style.preset === "pop" || style.preset === "emoji") && isCurrent) {
        color = style.highlightColor;
        scale = style.preset === "pop" ? 1.12 : 1;
      }
      ctx.save();
      ctx.translate(x + ww / 2, y);
      ctx.scale(scale, scale);
      ctx.font = font();
      if (style.preset === "classic" || style.preset === "emoji") {
        ctx.shadowColor = style.outlineColor;
        ctx.shadowBlur = px * 0.14;
        ctx.shadowOffsetY = px * 0.04;
      }
      if (outline) {
        ctx.lineJoin = "round";
        ctx.lineWidth = outline * 2;
        ctx.strokeStyle = style.outlineColor;
        ctx.strokeText(word, -ww / 2, 0);
      }
      ctx.fillStyle = color;
      ctx.fillText(word, -ww / 2, 0);
      ctx.restore();
      x += ww + space;
    }
    if (emoji && li === lines.length - 1) {
      ctx.font = `${Math.round(px)}px "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
      ctx.fillText(emoji, x + px * 0.1, y);
    }
  });
  return { canvas, width: w / unit, height: h / unit };
}

// Shapes -------------------------------------------------------------------------------------------------

function starPath(ctx: Ctx, cx: number, cy: number, outer: number, inner: number, points = 5) {
  ctx.moveTo(cx, cy - outer);
  for (let i = 1; i < points * 2; i++) {
    const r = i % 2 ? inner : outer;
    const a = (Math.PI * i) / points - Math.PI / 2;
    ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  ctx.closePath();
}

function heartPath(ctx: Ctx, x: number, y: number, w: number, h: number) {
  ctx.moveTo(x + w / 2, y + h * 0.95);
  ctx.bezierCurveTo(x - w * 0.1, y + h * 0.55, x + w * 0.05, y - h * 0.05, x + w / 2, y + h * 0.25);
  ctx.bezierCurveTo(x + w * 0.95, y - h * 0.05, x + w * 1.1, y + h * 0.55, x + w / 2, y + h * 0.95);
  ctx.closePath();
}

function arrowPath(ctx: Ctx, w: number, h: number, double: boolean) {
  const head = Math.min(w * 0.35, h * 1.1);
  const shaft = h * 0.36;
  const top = (h - shaft) / 2;
  ctx.moveTo(double ? head : 0, top);
  ctx.lineTo(w - head, top);
  ctx.lineTo(w - head, 0);
  ctx.lineTo(w, h / 2);
  ctx.lineTo(w - head, h);
  ctx.lineTo(w - head, top + shaft);
  ctx.lineTo(double ? head : 0, top + shaft);
  if (double) {
    ctx.lineTo(head, h);
    ctx.lineTo(0, h / 2);
    ctx.lineTo(head, 0);
  } else ctx.lineTo(0, top);
  ctx.closePath();
}

function speechPath(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const body = h * 0.8;
  ctx.roundRect(x, y, w, body, r);
  ctx.moveTo(x + w * 0.2, y + body - 1);
  ctx.lineTo(x + w * 0.16, y + h);
  ctx.lineTo(x + w * 0.38, y + body - 1);
  ctx.closePath();
}

/** `k` = output px per project px, `unit` = output px per 1080-unit. */
export function drawShape(clip: ShapeClip, projectW: number, projectH: number, k: number, unit: number): Drawn {
  const w = Math.max(2, Math.round(clip.width * projectW * k));
  const h = Math.max(2, Math.round(clip.height * projectH * k));
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext("2d")!;
  const frame = clip.shape === "frame" || clip.shape === "frame-rounded";
  const sw = Math.min(Math.min(w, h) / 2, (frame ? Math.max(1, clip.strokeWidth) : clip.strokeWidth) * unit);
  ctx.fillStyle = clip.fill;
  ctx.strokeStyle = frame ? clip.fill : clip.stroke;
  ctx.lineWidth = sw;
  ctx.lineJoin = "round";
  ctx.beginPath();
  const i = sw / 2;
  switch (clip.shape) {
    case "circle":
      ctx.ellipse(w / 2, h / 2, Math.max(1, w / 2 - i), Math.max(1, h / 2 - i), 0, 0, Math.PI * 2);
      break;
    case "rounded":
    case "frame-rounded":
      ctx.roundRect(i, i, w - sw, h - sw, Math.min(w, h) * 0.18);
      break;
    case "triangle":
      ctx.moveTo(w / 2, i);
      ctx.lineTo(w - i, h - i);
      ctx.lineTo(i, h - i);
      ctx.closePath();
      break;
    case "star":
      starPath(ctx, w / 2, h / 2 + h * 0.04, Math.min(w, h) / 2 - i, Math.min(w, h) / 4.6);
      break;
    case "arrow":
    case "double-arrow":
      arrowPath(ctx, w, h, clip.shape === "double-arrow");
      break;
    case "speech":
      speechPath(ctx, i, i, w - sw, h - sw, Math.min(w, h) * 0.15);
      break;
    default:
      ctx.rect(i, i, w - sw, h - sw);
  }
  if (frame) ctx.stroke();
  else {
    ctx.fill();
    if (sw > 0) ctx.stroke();
  }
  return { canvas, width: w, height: h };
}

// Icons ---------------------------------------------------------------------------------------------------

type IconNode = [string, Record<string, string | number>][];

/** The icon set (about 1,500 icons) loads the first time an icon is drawn, not with the editor. */
let iconSet: Promise<Record<string, IconNode>> | null = null;
const loadIconSet = () => (iconSet ??= import("lucide").then((m) => m.icons as unknown as Record<string, IconNode>));

async function iconSvg(name: string, color: string) {
  const node = (await loadIconSet())[name];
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
      const svg = await iconSvg(name, color);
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

// Stickers, progress, countdown ---------------------------------------------------------------------------

function drawSticker(ctx: Ctx, id: StickerId, color: string, label: string, size: number) {
  const s = size;
  ctx.fillStyle = color;
  ctx.strokeStyle = "white";
  ctx.lineWidth = s * 0.035;
  ctx.lineJoin = "round";
  ctx.beginPath();
  const pill = (w: number, h: number) => ctx.roundRect((s - w) / 2, (s - h) / 2, w, h, h / 2);
  switch (id) {
    case "burst":
    case "sale":
    case "wow":
      starPath(ctx, s / 2, s / 2, s * 0.48, s * 0.38, 14);
      break;
    case "badge":
      ctx.arc(s / 2, s / 2, s * 0.44, 0, Math.PI * 2);
      break;
    case "speech":
      speechPath(ctx, s * 0.06, s * 0.14, s * 0.88, s * 0.72, s * 0.14);
      break;
    case "thought":
      ctx.ellipse(s / 2, s * 0.44, s * 0.44, s * 0.3, 0, 0, Math.PI * 2);
      ctx.moveTo(s * 0.3, s * 0.84);
      ctx.arc(s * 0.27, s * 0.84, s * 0.06, 0, Math.PI * 2);
      ctx.moveTo(s * 0.2, s * 0.95);
      ctx.arc(s * 0.17, s * 0.95, s * 0.035, 0, Math.PI * 2);
      break;
    case "check":
      ctx.arc(s / 2, s / 2, s * 0.44, 0, Math.PI * 2);
      break;
    case "heart":
      heartPath(ctx, s * 0.06, s * 0.1, s * 0.88, s * 0.82);
      break;
    default:
      pill(s * 0.94, s * 0.42);
  }
  ctx.fill();
  ctx.stroke();
  if (id === "check") {
    ctx.beginPath();
    ctx.lineWidth = s * 0.09;
    ctx.lineCap = "round";
    ctx.moveTo(s * 0.3, s * 0.52);
    ctx.lineTo(s * 0.45, s * 0.66);
    ctx.lineTo(s * 0.72, s * 0.36);
    ctx.stroke();
    return;
  }
  if (id === "heart" || !label) return;
  const fit = id === "speech" || id === "thought" ? 0.7 : id === "badge" || id === "burst" || id === "sale" || id === "wow" ? 0.62 : 0.8;
  let px = s * 0.2;
  ctx.font = `800 ${px}px Poppins, Inter, "Vazirmatn", sans-serif`;
  const tw = ctx.measureText(label).width;
  if (tw > s * fit) px *= (s * fit) / tw;
  ctx.font = `800 ${px}px Poppins, Inter, "Vazirmatn", sans-serif`;
  ctx.fillStyle = "white";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const y = id === "speech" ? s * 0.48 : id === "thought" ? s * 0.44 : s / 2;
  if (id === "live") {
    ctx.beginPath();
    ctx.arc(s * 0.2, s / 2, s * 0.045, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillText(label, s * 0.55, y);
    return;
  }
  ctx.fillText(label, s / 2, y);
}

/** Icon must be preloaded with loadIcon; returns null until it is. `local` drives progress bars and countdowns. */
export function drawElement(clip: ElementClip, projectW: number, projectH: number, k: number, icon: HTMLImageElement | null, local: Us = 0): Drawn | null {
  const el = clip.element;
  if (el.kind === "progress") {
    const p = clamp01(local / Math.max(1, clip.duration));
    if (el.style === "ring") {
      const size = Math.max(8, Math.round(clip.size * projectH * k));
      const canvas = new OffscreenCanvas(size, size);
      const ctx = canvas.getContext("2d")!;
      const lw = size * 0.12;
      ctx.lineWidth = lw;
      ctx.lineCap = "round";
      ctx.strokeStyle = el.back;
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size / 2 - lw, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = el.color;
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size / 2 - lw, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p);
      ctx.stroke();
      return { canvas, width: size, height: size };
    }
    const w = Math.max(8, Math.round(projectW * k));
    const h = Math.max(2, Math.round(clip.size * projectH * k));
    const canvas = new OffscreenCanvas(w, h);
    const ctx = canvas.getContext("2d")!;
    if (el.style === "bar") {
      ctx.fillStyle = el.back;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.fillStyle = el.color;
    if (el.style === "line") {
      ctx.beginPath();
      ctx.roundRect(0, 0, Math.max(h, w * p), h, h / 2);
      ctx.fill();
    } else ctx.fillRect(0, 0, w * p, h);
    return { canvas, width: w, height: h };
  }
  const size = Math.max(4, Math.round(clip.size * projectH * k));
  const canvas = new OffscreenCanvas(size, size);
  const ctx = canvas.getContext("2d")!;
  if (el.kind === "emoji") {
    ctx.font = `${Math.round(size * 0.82)}px "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(el.char, size / 2, size / 2 + size * 0.04);
  } else if (el.kind === "sticker") drawSticker(ctx, el.id, el.color, el.text, size);
  else if (el.kind === "countdown") {
    const left = Math.max(1, Math.min(el.from, Math.ceil((clip.duration - local) / 1_000_000)));
    const frac = ((clip.duration - local) / 1_000_000) % 1;
    ctx.strokeStyle = el.color;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = size * 0.05;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * 0.44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * 0.44, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (frac || 1));
    ctx.stroke();
    ctx.fillStyle = el.color;
    ctx.font = `700 ${Math.round(size * 0.5)}px ${family(el.font)}, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(left), size / 2, size / 2 + size * 0.02);
  } else {
    if (!icon) return null;
    ctx.drawImage(icon, 0, 0, size, size);
  }
  return { canvas, width: size, height: size };
}

/** Cache key part that changes when an element looks different over time (progress bars, countdowns). */
export function elementPhase(clip: ElementClip, local: Us, fps: number) {
  if (clip.element.kind === "progress") return Math.round((local / 1_000_000) * fps);
  if (clip.element.kind === "countdown") return Math.round((local / 1_000_000) * Math.min(fps, 30));
  return 0;
}
