/**
 * Curves and colour wheels, baked into one 256-entry table per channel (red, green, blue). Both are per-channel
 * functions of the channel value, so the renderer applies them with one texture lookup. Pure.
 */
import type { CurvePoints, Grade, Wheel } from "./types.ts";

export const IDENTITY_CURVE: CurvePoints = [
  [0, 0],
  [1, 1],
];
export const NEUTRAL_WHEEL: Wheel = { x: 0, y: 0, l: 0 };

export const emptyGrade = (): Grade => ({ curves: null, wheels: null });

const isIdentity = (c: CurvePoints) => c.length === 2 && c[0]![0] === 0 && c[0]![1] === 0 && c[1]![0] === 1 && c[1]![1] === 1;
const isNeutral = (w: Wheel) => Math.abs(w.x) < 1e-3 && Math.abs(w.y) < 1e-3 && Math.abs(w.l) < 1e-3;

/** True when the grade changes nothing (so the renderer can skip it). */
export function gradeIsNeutral(g: Grade | null | undefined): boolean {
  if (!g) return true;
  const curves = !g.curves || (isIdentity(g.curves.master) && isIdentity(g.curves.r) && isIdentity(g.curves.g) && isIdentity(g.curves.b));
  const wheels = !g.wheels || (isNeutral(g.wheels.lift) && isNeutral(g.wheels.gamma) && isNeutral(g.wheels.gain));
  return curves && wheels;
}

/** Smooth curve through the points (monotone cubic, so it never overshoots between points). */
export function curveAt(points: CurvePoints, x: number): number {
  const p = [...points].sort((a, b) => a[0] - b[0]);
  if (p.length === 0) return x;
  if (x <= p[0]![0]) return p[0]![1];
  if (x >= p[p.length - 1]![0]) return p[p.length - 1]![1];
  const n = p.length;
  const d: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((p[i + 1]![1] - p[i]![1]) / Math.max(1e-6, p[i + 1]![0] - p[i]![0]));
  const m: number[] = [d[0]!];
  for (let i = 1; i < n - 1; i++) m.push(d[i - 1]! * d[i]! <= 0 ? 0 : (d[i - 1]! + d[i]!) / 2);
  m.push(d[n - 2]!);
  for (let i = 0; i < n - 1; i++) {
    if (Math.abs(d[i]!) < 1e-9) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i]! / d[i]!;
    const b = m[i + 1]! / d[i]!;
    const h = a * a + b * b;
    if (h > 9) {
      const t = 3 / Math.sqrt(h);
      m[i] = t * a * d[i]!;
      m[i + 1] = t * b * d[i]!;
    }
  }
  let i = 0;
  while (i < n - 2 && x > p[i + 1]![0]) i++;
  const [x0, y0] = p[i]!;
  const [x1, y1] = p[i + 1]!;
  const h = x1 - x0;
  const t = (x - x0) / h;
  const t2 = t * t;
  const t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * m[i]! + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * m[i + 1]!;
}

/** Colour push of a wheel as red, green, blue offsets that add up to zero (the brightness stays). */
export function wheelColor(w: Wheel): [number, number, number] {
  const amt = Math.min(1, Math.hypot(w.x, w.y));
  const a = Math.atan2(w.y, w.x);
  return [Math.cos(a) * amt, Math.cos(a - (2 * Math.PI) / 3) * amt, Math.cos(a + (2 * Math.PI) / 3) * amt];
}

/** One channel through lift / gamma / gain. */
function lgg(x: number, c: number, w: NonNullable<Grade["wheels"]>): number {
  const lift = wheelColor(w.lift)[c]! * 0.2 + w.lift.l * 0.25;
  const gain = 1 + wheelColor(w.gain)[c]! * 0.3 + w.gain.l * 0.5;
  const exponent = 2 ** -(wheelColor(w.gamma)[c]! * 0.5 + w.gamma.l * 1.2);
  const y = Math.max(0, (x + lift * (1 - x)) * gain);
  return Math.min(1, y) ** exponent * (y > 1 ? y : 1);
}

/** 256 x 1 RGBA table: entry i = the output of input i / 255 for each channel. */
export function gradeTable(g: Grade): Uint8Array {
  const out = new Uint8Array(256 * 4);
  const curves = g.curves;
  for (let i = 0; i < 256; i++) {
    const x = i / 255;
    for (let c = 0; c < 3; c++) {
      let v = g.wheels ? lgg(x, c, g.wheels) : x;
      if (curves) {
        v = curveAt(curves.master, Math.min(1, Math.max(0, v)));
        v = curveAt(c === 0 ? curves.r : c === 1 ? curves.g : curves.b, Math.min(1, Math.max(0, v)));
      }
      out[i * 4 + c] = Math.round(Math.min(1, Math.max(0, v)) * 255);
    }
    out[i * 4 + 3] = 255;
  }
  return out;
}
