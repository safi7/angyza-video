/**
 * .cube colour lookup tables (3D LUTs from Adobe / DaVinci / most LUT packs). Parsed into RGBA8 data for a WebGL
 * 3D texture: red changes fastest, then green, then blue, which matches texture(lut, rgb). Pure, unit-tested.
 */
export type ParsedLut = { size: number; data: Uint8Array; title: string };

export class LutError extends Error {
  readonly reason: "format" | "size";
  constructor(reason: "format" | "size") {
    super(reason);
    this.reason = reason;
  }
}

/** Largest size we accept (65³ is the biggest common one). */
export const MAX_LUT_SIZE = 65;

export function parseCube(text: string): ParsedLut {
  let size = 0;
  let title = "";
  let min = [0, 0, 0];
  let max = [1, 1, 1];
  const values: number[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const upper = line.toUpperCase();
    if (upper.startsWith("TITLE")) {
      title = line.slice(5).trim().replace(/^"|"$/g, "").slice(0, 80);
      continue;
    }
    if (upper.startsWith("LUT_1D_SIZE")) throw new LutError("format");
    if (upper.startsWith("LUT_3D_SIZE")) {
      size = Number(line.split(/\s+/)[1]);
      if (!Number.isInteger(size) || size < 2 || size > MAX_LUT_SIZE) throw new LutError("size");
      continue;
    }
    if (upper.startsWith("DOMAIN_MIN")) {
      min = line.split(/\s+/).slice(1, 4).map(Number);
      continue;
    }
    if (upper.startsWith("DOMAIN_MAX")) {
      max = line.split(/\s+/).slice(1, 4).map(Number);
      continue;
    }
    if (/^[A-Z_]/.test(upper)) continue;
    const parts = line.split(/\s+/).map(Number);
    if (parts.length < 3 || parts.slice(0, 3).some((n) => !Number.isFinite(n))) throw new LutError("format");
    values.push(parts[0]!, parts[1]!, parts[2]!);
  }
  if (!size || values.length !== size * size * size * 3) throw new LutError("format");
  const data = new Uint8Array(size * size * size * 4);
  for (let i = 0, j = 0; i < values.length; i += 3, j += 4) {
    for (let c = 0; c < 3; c++) {
      const span = (max[c] ?? 1) - (min[c] ?? 0) || 1;
      const v = ((values[i + c] ?? 0) - (min[c] ?? 0)) / span;
      data[j + c] = Math.round(Math.min(1, Math.max(0, v)) * 255);
    }
    data[j + 3] = 255;
  }
  return { size, data, title };
}
