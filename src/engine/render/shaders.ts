/**
 * GLSL for the compositor. Layers blend premultiplied alpha. Texture convention: uploaded images and processed
 * clip textures have their top row at v = 0; canvas-sized targets (comp, A / B) have their top at v = 1 (GL).
 * Transitions and effects are AngCut's own shaders; several follow ideas from gl-transitions (MIT).
 */
import type { TransitionId } from "../types";

// Shared chunks -----------------------------------------------------------------------------------

const ADJUST_CHUNK = `
uniform int uAdjustOn;
uniform int uGradeOn;
uniform sampler2D uGrade;
uniform float uBrightness, uContrast, uSaturation, uExposure, uTemperature, uTint, uHue, uVignette, uMono, uSepia;

vec3 hueRotate(vec3 c, float deg) {
  float a = radians(deg);
  float cs = cos(a), sn = sin(a);
  mat3 toYIQ = mat3(0.299, 0.596, 0.211, 0.587, -0.274, -0.523, 0.114, -0.322, 0.312);
  mat3 toRGB = mat3(1.0, 1.0, 1.0, 0.956, -0.272, -1.106, 0.621, -0.647, 1.703);
  vec3 yiq = toYIQ * c;
  yiq = vec3(yiq.x, yiq.y * cs - yiq.z * sn, yiq.y * sn + yiq.z * cs);
  return toRGB * yiq;
}

vec3 applyAdjust(vec3 c, vec2 local) {
  c *= exp2(uExposure);
  c += uBrightness * 0.35;
  c = (c - 0.5) * (1.0 + uContrast) + 0.5;
  c.r += uTemperature * 0.12;
  c.b -= uTemperature * 0.12;
  c.g -= uTint * 0.1;
  if (abs(uHue) > 0.01) c = hueRotate(c, uHue);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, 1.0 + uSaturation);
  c = mix(c, vec3(l), uMono);
  vec3 sep = vec3(dot(c, vec3(0.393, 0.769, 0.189)), dot(c, vec3(0.349, 0.686, 0.168)), dot(c, vec3(0.272, 0.534, 0.131)));
  c = mix(c, sep, uSepia);
  if (uVignette > 0.0) {
    float d = distance(local, vec2(0.5));
    c *= 1.0 - uVignette * smoothstep(0.3, 0.75, d);
  }
  c = clamp(c, 0.0, 1.0);
  if (uGradeOn == 1) {
    // Curves and colour wheels, one 256-entry table per channel.
    vec3 u = c * (255.0 / 256.0) + 0.5 / 256.0;
    c = vec3(texture(uGrade, vec2(u.r, 0.5)).r, texture(uGrade, vec2(u.g, 0.5)).g, texture(uGrade, vec2(u.b, 0.5)).b);
  }
  return c;
}`;

const NOISE_CHUNK = `
float rand(vec2 co) { return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(rand(i), rand(i + vec2(1.0, 0.0)), u.x), mix(rand(i + vec2(0.0, 1.0)), rand(i + vec2(1.0, 1.0)), u.x), u.y);
}`;

/** Signed distances in a unit box (edge at 1). */
const SHAPE_CHUNK = `
/** Heart with its tip at the origin and lobes up to y ≈ 1 (y up). */
float sdHeart(vec2 p) {
  p.x = abs(p.x);
  if (p.y + p.x > 1.0) return sqrt(dot(p - vec2(0.25, 0.75), p - vec2(0.25, 0.75))) - sqrt(2.0) / 4.0;
  vec2 a = p - vec2(0.0, 1.0);
  vec2 b = p - 0.5 * max(p.x + p.y, 0.0);
  return sqrt(min(dot(a, a), dot(b, b))) * sign(p.x - p.y);
}
float sdStar(vec2 p, float r, float rf) {
  const vec2 k1 = vec2(0.809016994375, -0.587785252292);
  const vec2 k2 = vec2(-k1.x, k1.y);
  p.x = abs(p.x);
  p -= 2.0 * max(dot(k1, p), 0.0) * k1;
  p -= 2.0 * max(dot(k2, p), 0.0) * k2;
  p.x = abs(p.x);
  p.y -= r;
  vec2 ba = rf * vec2(-k1.y, k1.x) - vec2(0.0, 1.0);
  float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r);
  return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y);
}
/** shape: 0 rect, 1 ellipse, 2 linear, 3 mirror, 4 heart, 5 star. q: point in a box where the shape edge is at 1. */
float shapeDist(int shape, vec2 q) {
  if (shape == 0) return max(abs(q.x), abs(q.y)) - 1.0;
  if (shape == 1) return length(q) - 1.0;
  if (shape == 2) return q.y;
  if (shape == 3) return abs(q.y) - 1.0;
  if (shape == 4) return sdHeart(vec2(q.x * 0.62, (1.0 - q.y) * 0.52)) * 2.0;
  return sdStar(vec2(q.x, -q.y), 1.0, 0.45);
}`;

// Layer ------------------------------------------------------------------------------------------------

export const LAYER_VS = `#version 300 es
in vec2 aCorner;
uniform mat3 uModel;      // unit quad -> canvas pixels
uniform vec2 uCanvas;     // canvas size in pixels
uniform vec4 uCrop;       // left, top, right, bottom (display space fractions)
uniform vec2 uFlip;       // 1 = flip x / y (display space)
uniform int uRot;         // total rotation 0..3 (x90 clockwise): the file's plus the user's
uniform int uRotSrc;      // the file's own rotation 0..3 (stabilization works in the file's display orientation)
uniform vec4 uStab;       // stabilization: shift x, y (frame fractions), rotation (rad), zoom; zoom 0 = off
uniform float uStabAspect; // frame width / height in the file's display orientation
vec2 quarter(vec2 d, int r) {
  if (r == 1) return vec2(d.y, 1.0 - d.x);
  if (r == 2) return vec2(1.0 - d.x, 1.0 - d.y);
  if (r == 3) return vec2(1.0 - d.y, d.x);
  return d;
}
/** Display-space corner (0..1) → texture coordinate: crop, flip, the user's quarter turns, stabilization, file rotation. */
vec2 orient(vec2 c) {
  vec2 d = mix(uCrop.xy, vec2(1.0) - uCrop.zw, c);
  if (uFlip.x > 0.5) d.x = 1.0 - d.x;
  if (uFlip.y > 0.5) d.y = 1.0 - d.y;
  if (uStab.w <= 0.0) return quarter(d, uRot);
  vec2 u = quarter(d, (uRot - uRotSrc + 4) % 4);
  vec2 q = (u - 0.5) * vec2(uStabAspect, 1.0);
  float cs = cos(uStab.z);
  float sn = sin(uStab.z);
  q = vec2(cs * q.x - sn * q.y, sn * q.x + cs * q.y) / uStab.w;
  u = q / vec2(uStabAspect, 1.0) + 0.5 + uStab.xy;
  return quarter(u, uRotSrc);
}
out vec2 vUv;
out vec2 vLocal;
void main() {
  vec3 p = uModel * vec3(aCorner, 1.0);
  gl_Position = vec4(p.x / uCanvas.x * 2.0 - 1.0, 1.0 - p.y / uCanvas.y * 2.0, 0.0, 1.0);
  vLocal = aCorner;
  vUv = orient(aCorner);
}`;

export const LAYER_FS = `#version 300 es
precision highp float;
precision mediump sampler3D;
in vec2 vUv;
in vec2 vLocal;
uniform sampler2D uTex;
uniform float uOpacity;
uniform int uMaskOn, uMaskShape, uMaskInvert;
uniform vec4 uMask;        // x, y, w, h in clip space
uniform float uMaskRot, uMaskFeather;
uniform vec2 uClipPx;      // clip size in pixels (keeps mask shapes round)
uniform int uChromaOn;
uniform vec3 uKey;
uniform float uSim, uSmooth, uSpill;
uniform int uLutOn;
uniform float uLutAmt;
uniform sampler3D uLut;
out vec4 outColor;
${ADJUST_CHUNK}
${SHAPE_CHUNK}

vec2 cbcr(vec3 c) { return vec2(-0.168736 * c.r - 0.331264 * c.g + 0.5 * c.b, 0.5 * c.r - 0.418688 * c.g - 0.081312 * c.b); }

float maskAlpha(vec2 local) {
  vec2 d = (local - uMask.xy) * uClipPx;
  float a = radians(-uMaskRot);
  d = mat2(cos(a), sin(a), -sin(a), cos(a)) * d;
  vec2 half_ = max(vec2(1.0), uMask.zw * uClipPx * 0.5);
  vec2 q = d / half_;
  float sd = shapeDist(uMaskShape, q);
  float f = max(0.002, uMaskFeather * 2.0);
  float m = 1.0 - smoothstep(-f, f, sd);
  return uMaskInvert == 1 ? 1.0 - m : m;
}

void main() {
  vec4 tex = texture(uTex, vUv);
  float a = tex.a * uOpacity;
  vec3 c = tex.rgb;
  if (uChromaOn == 1) {
    float d = distance(cbcr(c), cbcr(uKey));
    float thr = uSim * 0.4;
    float edge = uSmooth * 0.3 + 0.002;
    float k = smoothstep(thr, thr + edge, d);
    a *= k;
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    float spill = clamp(1.0 - (d - thr) / (edge + 0.15), 0.0, 1.0) * uSpill;
    c = mix(c, vec3(l), spill);
  }
  if (uAdjustOn == 1) c = applyAdjust(c, vLocal);
  if (uLutOn == 1) c = mix(c, texture(uLut, clamp(c, 0.0, 1.0)).rgb, uLutAmt);
  if (uMaskOn == 1) a *= maskAlpha(vLocal);
  outColor = vec4(c * a, a);
}`;

/** Fullscreen pass: vUv in framebuffer space (0,0 bottom-left). */
export const FULL_VS = `#version 300 es
in vec2 aCorner;
out vec2 vUv;
void main() {
  vUv = aCorner;
  gl_Position = vec4(aCorner * 2.0 - 1.0, 0.0, 1.0);
}`;

export const COPY_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform float uOpacity;
out vec4 outColor;
void main() { outColor = texture(uTex, vUv) * uOpacity; }`;

/** Source → a texture in display orientation (crop, flip and quarter turns applied), top row at v = 0. */
export const NORMALIZE_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform vec4 uCrop;       // left, top, right, bottom (display space fractions)
uniform vec2 uFlip;       // 1 = flip x / y (display space)
uniform int uRot;         // total rotation 0..3 (x90 clockwise): the file's plus the user's
uniform int uRotSrc;      // the file's own rotation 0..3 (stabilization works in the file's display orientation)
uniform vec4 uStab;       // stabilization: shift x, y (frame fractions), rotation (rad), zoom; zoom 0 = off
uniform float uStabAspect; // frame width / height in the file's display orientation
vec2 quarter(vec2 d, int r) {
  if (r == 1) return vec2(d.y, 1.0 - d.x);
  if (r == 2) return vec2(1.0 - d.x, 1.0 - d.y);
  if (r == 3) return vec2(1.0 - d.y, d.x);
  return d;
}
// Display-space corner (0..1) → texture coordinate: crop, flip, the user's quarter turns, stabilization, file rotation. 
vec2 orient(vec2 c) {
  vec2 d = mix(uCrop.xy, vec2(1.0) - uCrop.zw, c);
  if (uFlip.x > 0.5) d.x = 1.0 - d.x;
  if (uFlip.y > 0.5) d.y = 1.0 - d.y;
  if (uStab.w <= 0.0) return quarter(d, uRot);
  vec2 u = quarter(d, (uRot - uRotSrc + 4) % 4);
  vec2 q = (u - 0.5) * vec2(uStabAspect, 1.0);
  float cs = cos(uStab.z);
  float sn = sin(uStab.z);
  q = vec2(cs * q.x - sn * q.y, sn * q.x + cs * q.y) / uStab.w;
  u = q / vec2(uStabAspect, 1.0) + 0.5 + uStab.xy;
  return quarter(u, uRotSrc);
}
out vec4 outColor;
void main() {
  outColor = texture(uTex, orient(vUv));
}`;

/** 9-tap separable gaussian. */
export const BLUR_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uStep;
out vec4 outColor;
void main() {
  vec4 s = texture(uTex, vUv) * 0.227027;
  s += texture(uTex, vUv + uStep * 1.384615) * 0.316216;
  s += texture(uTex, vUv - uStep * 1.384615) * 0.316216;
  s += texture(uTex, vUv + uStep * 3.230769) * 0.070270;
  s += texture(uTex, vUv - uStep * 3.230769) * 0.070270;
  outColor = s;
}`;

/** Glow: original + blurred copy (screen). */
export const GLOW_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform sampler2D uBlur;
uniform float uAmt;
out vec4 outColor;
void main() {
  vec4 o = texture(uTex, vUv);
  vec4 b = texture(uBlur, vUv);
  vec3 c = 1.0 - (1.0 - o.rgb) * (1.0 - b.rgb * uAmt * 1.2);
  outColor = vec4(c, max(o.a, b.a * uAmt));
}`;

/**
 * Single-pass effects on a straight-alpha texture. uType: 0 sharpen, 1 vignette, 2 grain, 3 pixelate, 4 mirror,
 * 5 kaleidoscope, 6 glitch, 7 rgb split, 8 VHS, 9 old film, 10 light leak.
 */
export const EFFECT_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform int uType;
uniform float uAmt;
uniform float uTime;
uniform vec2 uRes;
out vec4 outColor;
${NOISE_CHUNK}
void main() {
  vec2 uv = vUv;
  vec2 px = 1.0 / uRes;
  float t = uTime;
  vec4 c = texture(uTex, uv);
  if (uType == 0) {
    vec4 n = texture(uTex, uv + vec2(px.x, 0.0)) + texture(uTex, uv - vec2(px.x, 0.0)) + texture(uTex, uv + vec2(0.0, px.y)) + texture(uTex, uv - vec2(0.0, px.y));
    c.rgb = clamp(c.rgb + (c.rgb * 4.0 - n.rgb) * uAmt * 1.5, 0.0, 1.0);
  } else if (uType == 1) {
    float d = distance(uv, vec2(0.5));
    c.rgb *= 1.0 - uAmt * smoothstep(0.25, 0.75, d);
  } else if (uType == 2) {
    float g = rand(uv * uRes * 0.5 + fract(t * 23.0) * 100.0) - 0.5;
    c.rgb = clamp(c.rgb + g * uAmt * 0.35, 0.0, 1.0);
  } else if (uType == 3) {
    float size = mix(1.0, 64.0, uAmt * uAmt);
    vec2 cell = size * px;
    c = texture(uTex, (floor(uv / cell) + 0.5) * cell);
  } else if (uType == 4) {
    vec2 m = uv;
    if (m.x > 0.5) m.x = 1.0 - m.x;
    c = mix(c, texture(uTex, m), uAmt > 0.0 ? 1.0 : 0.0);
  } else if (uType == 5) {
    vec2 p = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    float r = length(p);
    float a = atan(p.y, p.x);
    float seg = 6.2831853 / floor(mix(4.0, 12.0, uAmt));
    a = mod(a, seg);
    a = abs(a - seg / 2.0);
    vec2 q = vec2(cos(a), sin(a)) * r / vec2(uRes.x / uRes.y, 1.0) + 0.5;
    c = texture(uTex, fract(q));
  } else if (uType == 6) {
    float tick = floor(t * 12.0);
    float row = floor(uv.y * 24.0);
    float on = step(1.0 - uAmt * 0.45, rand(vec2(row, tick)));
    float shift = (rand(vec2(tick, row * 1.7)) - 0.5) * 0.12 * uAmt * on;
    vec2 g = vec2(uv.x + shift, uv.y);
    c = vec4(texture(uTex, g + vec2(0.01 * uAmt * on, 0.0)).r, texture(uTex, g).g, texture(uTex, g - vec2(0.01 * uAmt * on, 0.0)).b, texture(uTex, g).a);
  } else if (uType == 7) {
    vec2 o = vec2(0.012 * uAmt, 0.0);
    c = vec4(texture(uTex, uv + o).r, c.g, texture(uTex, uv - o).b, c.a);
  } else if (uType == 8) {
    float jitter = (noise(vec2(uv.y * 40.0, t * 6.0)) - 0.5) * 0.006 * uAmt;
    vec2 g = vec2(uv.x + jitter, uv.y);
    vec3 col = vec3(texture(uTex, g + vec2(0.004 * uAmt, 0.0)).r, texture(uTex, g).g, texture(uTex, g - vec2(0.004 * uAmt, 0.0)).b);
    float scan = 0.92 + 0.08 * sin(uv.y * uRes.y * 1.5);
    float band = smoothstep(0.0, 0.02, abs(fract(uv.y - t * 0.15) - 0.5) - 0.47);
    col *= mix(1.0, scan, uAmt);
    col += (rand(uv * uRes + t) - 0.5) * 0.12 * uAmt;
    col = mix(col, col * 0.7 + 0.1, (1.0 - band) * uAmt * 0.6);
    float l = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(col, mix(vec3(l), col, 0.75), uAmt);
    c.rgb = clamp(col, 0.0, 1.0);
  } else if (uType == 9) {
    float l = dot(c.rgb, vec3(0.299, 0.587, 0.114));
    vec3 sep = vec3(l * 1.07, l * 0.95, l * 0.78);
    float flicker = 1.0 + (rand(vec2(floor(t * 18.0), 1.0)) - 0.5) * 0.12;
    float scratch = step(0.997, rand(vec2(floor(uv.x * uRes.x / 2.0), floor(t * 24.0)))) * step(0.3, rand(vec2(floor(t * 24.0), 7.0)));
    float dust = step(0.9993, rand(floor(uv * uRes / 3.0) + floor(t * 24.0)));
    float vig = 1.0 - smoothstep(0.35, 0.8, distance(uv, vec2(0.5)));
    vec3 col = sep * flicker * mix(1.0, vig, 0.7);
    col = mix(col, vec3(0.9), scratch * 0.5);
    col = mix(col, vec3(0.05), dust);
    c.rgb = mix(c.rgb, clamp(col, 0.0, 1.0), uAmt);
  } else if (uType == 10) {
    vec2 p1 = vec2(0.15 + 0.2 * sin(t * 0.7), 0.2 + 0.15 * cos(t * 0.5));
    vec2 p2 = vec2(0.85 + 0.1 * cos(t * 0.6), 0.75 + 0.1 * sin(t * 0.8));
    vec3 leak = vec3(1.0, 0.45, 0.15) * smoothstep(0.65, 0.0, distance(uv, p1)) + vec3(1.0, 0.75, 0.3) * smoothstep(0.55, 0.0, distance(uv, p2)) * 0.7;
    c.rgb = clamp(1.0 - (1.0 - c.rgb) * (1.0 - leak * uAmt), 0.0, 1.0);
  }
  outColor = c;
}`;

/** Blend a layer (uB, premultiplied, top at v = 1) onto the composite (uA). uMode follows BLEND_MODES order. */
export const BLEND_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uA;
uniform sampler2D uB;
uniform int uMode;
out vec4 outColor;
float ov(float a, float b) { return a < 0.5 ? 2.0 * a * b : 1.0 - 2.0 * (1.0 - a) * (1.0 - b); }
void main() {
  vec4 A = texture(uA, vUv);
  vec4 B = texture(uB, vUv);
  if (B.a <= 0.0001) { outColor = A; return; }
  vec3 a = A.a > 0.0 ? A.rgb / A.a : vec3(0.0);
  vec3 b = B.rgb / B.a;
  vec3 r = b;
  if (uMode == 1) r = a * b;
  else if (uMode == 2) r = 1.0 - (1.0 - a) * (1.0 - b);
  else if (uMode == 3) r = vec3(ov(a.r, b.r), ov(a.g, b.g), ov(a.b, b.b));
  else if (uMode == 4) r = (1.0 - 2.0 * b) * a * a + 2.0 * b * a;
  else if (uMode == 5) r = vec3(ov(b.r, a.r), ov(b.g, a.g), ov(b.b, a.b));
  else if (uMode == 6) r = min(a + b, 1.0);
  else if (uMode == 7) r = abs(a - b);
  else if (uMode == 8) r = a + b - 2.0 * a * b;
  else if (uMode == 9) r = min(a, b);
  else if (uMode == 10) r = max(a, b);
  else if (uMode == 11) r = min(a / max(1.0 - b, 0.001), 1.0);
  else if (uMode == 12) r = 1.0 - min((1.0 - a) / max(b, 0.001), 1.0);
  vec3 mixed = mix(b, r, A.a);
  float outA = B.a + A.a * (1.0 - B.a);
  outColor = vec4(mixed * B.a + A.rgb * (1.0 - B.a), outA);
}`;

/**
 * Adjustment layer: colour changes and effects (already in uSrc) on everything below it, inside a region.
 * Canvas texture: top at v = 1. Region in canvas fractions, shape 0 full, 1 rect, 2 ellipse.
 */
export const ADJUST_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uOrig;
uniform sampler2D uSrc;
uniform float uOpacity;
uniform int uRegion;
uniform vec4 uRect;      // centre x, y, half w, half h (pixels)
uniform float uRegionRot, uRegionFeather;
uniform vec2 uCanvasPx;
out vec4 outColor;
${ADJUST_CHUNK}
void main() {
  vec4 o = texture(uOrig, vUv);
  vec4 s = texture(uSrc, vUv);
  vec2 cuv = vec2(vUv.x, 1.0 - vUv.y);
  vec3 c = s.a > 0.0 ? s.rgb / s.a : s.rgb;
  if (uAdjustOn == 1) c = applyAdjust(c, cuv);
  vec4 res = vec4(c * s.a, s.a);
  float m = 1.0;
  if (uRegion > 0) {
    vec2 d = cuv * uCanvasPx - uRect.xy;
    float a = radians(-uRegionRot);
    d = mat2(cos(a), sin(a), -sin(a), cos(a)) * d;
    vec2 q = d / max(vec2(1.0), uRect.zw);
    float sd = uRegion == 1 ? max(abs(q.x), abs(q.y)) - 1.0 : length(q) - 1.0;
    float f = max(0.002, uRegionFeather);
    m = 1.0 - smoothstep(-f, f, sd);
  }
  outColor = mix(o, res, m * uOpacity);
}`;

/** Background gradient (canvas texture space, top at v = 1). */
export const GRADIENT_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform vec3 uFrom;
uniform vec3 uTo;
uniform float uAngle;
out vec4 outColor;
void main() {
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) - 0.5;
  float a = radians(uAngle);
  float t = clamp(dot(p, vec2(cos(a), sin(a))) + 0.5, 0.0, 1.0);
  outColor = vec4(mix(uFrom, uTo, t), 1.0);
}`;

// Transitions -------------------------------------------------------------------------------------------

/**
 * Each body returns the mixed colour at vUv. Helpers: A(uv) / B(uv) sample with transparent outside, p = progress,
 * dir = motion direction (uv space, y up), ratio = width / height, rot(v, angle).
 */
export const TRANSITION_GLSL: Record<TransitionId, string> = {
  dissolve: `return mix(A(uv), B(uv), p);`,
  "dip-black": `vec4 d = vec4(0.0, 0.0, 0.0, 1.0); return p < 0.5 ? mix(A(uv), d, p * 2.0) : mix(d, B(uv), (p - 0.5) * 2.0);`,
  "dip-white": `vec4 d = vec4(1.0); return p < 0.5 ? mix(A(uv), d, p * 2.0) : mix(d, B(uv), (p - 0.5) * 2.0);`,
  wipe: `float s = dot(uv - 0.5, -dir) + 0.5; return mix(A(uv), B(uv), smoothstep(1.0 - p - 0.015, 1.0 - p + 0.015, s));`,
  slide: `vec4 nb = B(uv + dir * (1.0 - p)); return nb + A(uv) * (1.0 - nb.a);`,
  push: `vec4 na = A(uv - dir * p); vec4 nb = B(uv + dir * (1.0 - p)); return nb + na * (1.0 - nb.a);`,
  "zoom-in": `vec4 a = A(0.5 + (uv - 0.5) / (1.0 + p * 2.0)); vec4 b = B(0.5 + (uv - 0.5) / (1.0 + (1.0 - p) * 0.6)); return mix(a, b, smoothstep(0.35, 0.75, p));`,
  "zoom-out": `vec4 a = A(0.5 + (uv - 0.5) * (1.0 + p)); vec4 b = B(0.5 + (uv - 0.5) * (0.6 + 0.4 * p)); return mix(a, b, smoothstep(0.3, 0.7, p));`,
  spin: `vec2 c = (uv - 0.5) * vec2(ratio, 1.0); float e = smoothstep(0.0, 1.0, p);
    vec2 ua = rot(c, e * 3.14159) * (1.0 + e) / vec2(ratio, 1.0) + 0.5;
    vec2 ub = rot(c, (e - 1.0) * 3.14159) * (2.0 - e) / vec2(ratio, 1.0) + 0.5;
    return mix(A(ua), B(ub), smoothstep(0.4, 0.6, p));`,
  whip: `float q = smoothstep(0.0, 1.0, p); float spread = sin(p * 3.14159) * 0.18; vec4 s = vec4(0.0);
    for (int i = 0; i < 12; i++) { vec2 o = uv + dir * spread * (float(i) / 11.0 - 0.5); vec4 na = A(o - dir * q); vec4 nb = B(o + dir * (1.0 - q)); s += nb + na * (1.0 - nb.a); }
    return s / 12.0;`,
  blur: `float r = sin(p * 3.14159) * 0.025; vec4 s = vec4(0.0);
    for (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++) { vec2 o = uv + vec2(float(x), float(y) * ratio) * r * 0.5; s += mix(A(o), B(o), p); }
    return s / 25.0;`,
  glitch: `float tick = floor(p * 14.0); float row = floor(uv.y * 18.0); float amt = sin(p * 3.14159);
    float shift = (rand(vec2(row, tick)) - 0.5) * 0.25 * amt * step(0.5, rand(vec2(tick, row)));
    vec2 g = vec2(uv.x + shift, uv.y); float m = step(rand(vec2(floor(uv.y * 12.0), tick * 0.37)), p);
    vec4 a = vec4(A(g + vec2(0.02 * amt, 0.0)).r, A(g).g, A(g - vec2(0.02 * amt, 0.0)).b, A(g).a);
    vec4 b = vec4(B(g + vec2(0.02 * amt, 0.0)).r, B(g).g, B(g - vec2(0.02 * amt, 0.0)).b, B(g).a);
    return mix(a, b, m);`,
  "rgb-split": `float s = sin(p * 3.14159) * 0.05; vec2 o = dir * s; float m = smoothstep(0.4, 0.6, p);
    vec4 c = mix(A(uv), B(uv), m); return vec4(mix(A(uv + o), B(uv + o), m).r, c.g, mix(A(uv - o), B(uv - o), m).b, c.a);`,
  iris: `float d = length((uv - 0.5) * vec2(ratio, 1.0)); float r = p * length(vec2(ratio, 1.0)) * 0.5;
    return mix(B(uv), A(uv), smoothstep(r - 0.01, r + 0.01, d));`,
  "circle-close": `float d = length((uv - 0.5) * vec2(ratio, 1.0)); float r = (1.0 - p) * length(vec2(ratio, 1.0)) * 0.5;
    return mix(A(uv), B(uv), smoothstep(r - 0.01, r + 0.01, d));`,
  clock: `vec2 c = (uv - 0.5) * vec2(ratio, 1.0); float a = fract(atan(c.x, c.y) / 6.2831853 + 1.0); return mix(A(uv), B(uv), step(a, p));`,
  heart: `vec2 q = (uv - vec2(0.5, 0.5)) * vec2(ratio, 1.0) / max(0.001, p * 1.8); float d = sdHeart(q * 1.2 + vec2(0.0, 0.5));
    return mix(A(uv), B(uv), 1.0 - smoothstep(-0.01, 0.01, d));`,
  doorway: `float e = smoothstep(0.0, 1.0, p); vec4 b = B(0.5 + (uv - 0.5) / (0.7 + 0.3 * e));
    vec4 a = uv.x < 0.5 ? A(vec2(uv.x + e * 0.5, uv.y)) : A(vec2(uv.x - e * 0.5, uv.y));
    if (uv.x < 0.5 && uv.x + e * 0.5 > 0.5) a = vec4(0.0); if (uv.x >= 0.5 && uv.x - e * 0.5 < 0.5) a = vec4(0.0);
    return a + b * (1.0 - a.a);`,
  cube: `float e = smoothstep(0.0, 1.0, p); bool horiz = abs(dir.x) > 0.5; bool flip = horiz ? dir.x > 0.0 : dir.y > 0.0;
    float u = horiz ? uv.x : uv.y; float v = horiz ? uv.y : uv.x; if (flip) u = 1.0 - u; float edge = 1.0 - e;
    float uu; float sy; float shade; bool isA = u < edge;
    if (isA) { uu = u / max(edge, 0.001); sy = 1.0 - 0.2 * e * uu; shade = 1.0 - 0.45 * e; }
    else { uu = (u - edge) / max(e, 0.001); sy = 1.0 - 0.2 * (1.0 - e) * (1.0 - uu); shade = 0.55 + 0.45 * e; }
    float vv = 0.5 + (v - 0.5) / sy; if (vv < 0.0 || vv > 1.0) return vec4(0.0);
    if (flip) uu = 1.0 - uu; vec2 q = horiz ? vec2(uu, vv) : vec2(vv, uu); vec4 c = isA ? A(q) : B(q);
    return vec4(c.rgb * shade, c.a);`,
  "page-curl": `vec2 n = normalize(vec2(1.0, 0.6)); float pos = mix(1.45, -0.25, p); float d = pos - dot(uv, n);
    if (d > 0.0) return A(uv);
    if (d > -0.15) { vec4 back = A(uv + n * (2.0 * d)); vec3 lit = mix(back.rgb, vec3(back.a), 0.55); return vec4(lit, back.a) + B(uv) * (1.0 - back.a); }
    vec4 b = B(uv); return vec4(b.rgb * (1.0 - 0.35 * smoothstep(-0.35, -0.15, d)), b.a);`,
  ripple: `vec2 c = (uv - 0.5) * vec2(ratio, 1.0); float d = length(c); float amt = sin(p * 3.14159) * 0.03;
    vec2 o = normalize(c + 0.0001) * sin(d * 40.0 - p * 25.0) * amt / vec2(ratio, 1.0); return mix(A(uv + o), B(uv + o), p);`,
  swirl: `vec2 c = (uv - 0.5) * vec2(ratio, 1.0); float d = length(c); float r = 0.8;
    float ang = d < r ? pow((r - d) / r, 2.0) * sin(p * 3.14159) * 8.0 : 0.0; vec2 q = rot(c, ang) / vec2(ratio, 1.0) + 0.5;
    return mix(A(q), B(q), smoothstep(0.35, 0.65, p));`,
  mosaic: `vec2 grid = vec2(8.0 * ratio, 8.0); vec2 cell = floor(uv * grid); vec2 f = fract(uv * grid);
    float delay = rand(cell) * 0.5; float q = clamp((p - delay) / 0.5, 0.0, 1.0);
    vec2 fa = 0.5 + (f - 0.5) / max(0.001, 1.0 - q); vec2 fb = 0.5 + (f - 0.5) / max(0.001, q);
    vec4 a = (fa.x < 0.0 || fa.x > 1.0 || fa.y < 0.0 || fa.y > 1.0) ? vec4(0.0) : A((cell + fa) / grid);
    vec4 b = (fb.x < 0.0 || fb.x > 1.0 || fb.y < 0.0 || fb.y > 1.0) ? vec4(0.0) : B((cell + fb) / grid);
    return b + a * (1.0 - b.a);`,
  luma: `float n = noise(uv * 5.0) * 0.6 + noise(uv * 13.0) * 0.4; return mix(A(uv), B(uv), smoothstep(n - 0.08, n + 0.08, p * 1.16 - 0.08));`,
  "film-burn": `float n = noise(uv * 3.5 + p * 2.0) * 0.7 + noise(uv * 9.0) * 0.3; float edge = p * 1.3 - n;
    vec4 c = mix(A(uv), B(uv), smoothstep(0.0, 0.15, edge)); float glow = smoothstep(0.25, 0.0, abs(edge - 0.05)) * sin(p * 3.14159);
    return vec4(clamp(c.rgb + vec3(1.0, 0.45, 0.1) * glow * 1.4, 0.0, 1.0), c.a);`,
  "light-leak": `vec4 c = mix(A(uv), B(uv), smoothstep(0.3, 0.7, p)); float k = sin(p * 3.14159);
    vec3 leak = vec3(1.0, 0.55, 0.25) * smoothstep(0.9, 0.0, distance(uv, vec2(0.1 + p * 0.8, 0.7))) + vec3(1.0, 0.8, 0.4) * smoothstep(0.7, 0.0, distance(uv, vec2(0.9 - p * 0.5, 0.25))) * 0.6;
    return vec4(clamp(1.0 - (1.0 - c.rgb) * (1.0 - leak * k), 0.0, 1.0), c.a);`,
  flash: `float f = exp(-pow((p - 0.5) * 7.0, 2.0)); vec4 c = p < 0.5 ? A(uv) : B(uv); return mix(c, vec4(1.0), f);`,
  squeeze: `if (p < 0.5) { float s = max(0.001, 1.0 - p * 2.0); vec2 q = vec2(uv.x, 0.5 + (uv.y - 0.5) / s); return (q.y < 0.0 || q.y > 1.0) ? vec4(0.0, 0.0, 0.0, 1.0) : A(q); }
    float s = max(0.001, p * 2.0 - 1.0); vec2 q = vec2(uv.x, 0.5 + (uv.y - 0.5) / s); return (q.y < 0.0 || q.y > 1.0) ? vec4(0.0, 0.0, 0.0, 1.0) : B(q);`,
  stretch: `vec4 a = A(vec2(0.5 + (uv.x - 0.5) / (1.0 + p * 3.0), uv.y)); vec4 b = B(vec2(0.5 + (uv.x - 0.5) / (1.0 + (1.0 - p) * 3.0), uv.y)); return mix(a, b, smoothstep(0.35, 0.65, p));`,
  morph: `vec4 ta = A(uv); vec4 tb = B(uv); vec2 oa = (tb.rg - 0.5) * p * 0.25; vec2 ob = (ta.rg - 0.5) * (1.0 - p) * 0.25; return mix(A(uv + oa), B(uv - ob), p);`,
  diamond: `float d = abs(uv.x - 0.5) * ratio + abs(uv.y - 0.5); float r = p * (ratio * 0.5 + 0.5); return mix(B(uv), A(uv), smoothstep(r - 0.01, r + 0.01, d));`,
  "barn-door": `float d = abs(dir.x) > 0.5 ? abs(uv.x - 0.5) : abs(uv.y - 0.5); return mix(B(uv), A(uv), smoothstep(p * 0.5 - 0.005, p * 0.5 + 0.005, d));`,
  blinds: `float v = abs(dir.x) > 0.5 ? uv.x : uv.y; float f = fract(v * 10.0); return mix(A(uv), B(uv), step(f, p));`,
  checker: `vec2 cell = floor(uv * vec2(8.0 * ratio, 8.0)); float r = rand(cell) * 0.6; return mix(A(uv), B(uv), smoothstep(r, r + 0.4, p));`,
  pixelize: `float s = sin(p * 3.14159); float n = max(1.0, floor(s * 48.0)); vec2 grid = vec2(240.0 * ratio, 240.0) / n;
    vec2 q = s > 0.02 ? (floor(uv * grid) + 0.5) / grid : uv; return mix(A(q), B(q), step(0.5, p));`,
  "cross-zoom": `float s = sin(p * 3.14159) * 0.35; vec2 c = vec2(0.5); vec4 acc = vec4(0.0); float m = smoothstep(0.35, 0.65, p);
    for (int i = 0; i < 16; i++) { float k = float(i) / 15.0; vec2 q = mix(uv, c, k * s); acc += mix(A(q), B(q), m); }
    return acc / 16.0;`,
  wind: `float r = rand(vec2(0.0, floor(uv.y * 120.0) / 120.0)); float s = dot(uv - 0.5, -dir) + 0.5;
    float m = smoothstep(-0.2, 0.0, s * 0.8 + 0.2 * r - (1.0 - p) * 1.2); return mix(B(uv), A(uv), m);`,
  dreamy: `float a = sin(p * 3.14159); vec2 o = vec2(sin(uv.y * 12.0 + p * 6.0) * 0.03 * a, 0.0); return mix(A(uv + o), B(uv + o), p);`,
  burn: `vec4 a = A(uv); vec4 b = B(uv); vec4 c = mix(a, b, p); float k = sin(p * 3.14159) * 0.7; return vec4(clamp(c.rgb + (a.rgb + b.rgb) * 0.5 * k, 0.0, 1.0), c.a);`,
  dots: `vec2 g = uv * vec2(10.0 * ratio, 10.0); float d = length(fract(g) - 0.5); return mix(A(uv), B(uv), step(d, p * 0.75));`,
  warp: `float s = dot(uv - 0.5, -dir) + 0.5; float m = smoothstep(0.0, 0.5, p * 1.5 - s * 0.5); vec2 q = uv + dir * m * 0.15 * (1.0 - m);
    return mix(A(q), B(uv), m);`,
  bounce: `float off = 1.0 - bounceOut(p); vec4 b = B(vec2(uv.x, uv.y - off)); vec4 a = A(uv) * (1.0 - 0.3 * p); return b + a * (1.0 - b.a);`,
  grayscale: `vec4 c = mix(A(uv), B(uv), smoothstep(0.4, 0.6, p)); float l = dot(c.rgb, vec3(0.299, 0.587, 0.114)); return vec4(mix(c.rgb, vec3(l), sin(p * 3.14159)), c.a);`,
  "window-slice": `float v = abs(dir.x) > 0.5 ? uv.y : uv.x; float u = abs(dir.x) > 0.5 ? (dir.x < 0.0 ? uv.x : 1.0 - uv.x) : (dir.y > 0.0 ? uv.y : 1.0 - uv.y);
    float i = floor(v * 10.0); float q = clamp((p - i / 10.0 * 0.5) / 0.5, 0.0, 1.0); return mix(A(uv), B(uv), step(1.0 - q, u));`,
  angular: `vec2 c = uv - 0.5; float a = abs(atan(c.x, c.y)) / 3.14159; return mix(B(uv), A(uv), smoothstep(p - 0.01, p + 0.01, 1.0 - a));`,
  radial: `vec2 c = (uv - 0.5) * vec2(ratio, 1.0); float a = atan(c.y, c.x) / 6.2831853 + 0.5; float f = fract(a * 8.0); return mix(A(uv), B(uv), step(f, p));`,
};

export function transitionShader(id: TransitionId) {
  return `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uA;
uniform sampler2D uB;
uniform float uP;
uniform vec2 uDir;
uniform float uRatio;
out vec4 outColor;
${NOISE_CHUNK}
${SHAPE_CHUNK}
vec4 A(vec2 uv) { if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0); return texture(uA, uv); }
vec4 B(vec2 uv) { if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0); return texture(uB, uv); }
vec2 rot(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(v.x * c - v.y * s, v.x * s + v.y * c); }
float bounceOut(float x) {
  if (x < 1.0 / 2.75) return 7.5625 * x * x;
  if (x < 2.0 / 2.75) { x -= 1.5 / 2.75; return 7.5625 * x * x + 0.75; }
  if (x < 2.5 / 2.75) { x -= 2.25 / 2.75; return 7.5625 * x * x + 0.9375; }
  x -= 2.625 / 2.75; return 7.5625 * x * x + 0.984375;
}
vec4 run(vec2 uv, float p, vec2 dir, float ratio) {
  ${TRANSITION_GLSL[id]}
}
void main() { outColor = run(vUv, clamp(uP, 0.0, 1.0), uDir, uRatio); }`;
}
