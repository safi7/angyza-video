/** GLSL for the compositor. Everything blends premultiplied alpha. */

export const LAYER_VS = `#version 300 es
in vec2 aCorner;
uniform mat3 uModel;      // unit quad -> canvas pixels
uniform vec2 uCanvas;     // canvas size in pixels
uniform vec4 uCrop;       // left, top, right, bottom (display space fractions)
uniform vec2 uFlip;       // 1 = flip x / y (display space)
uniform int uRot;         // source rotation 0..3 (x90 clockwise)
out vec2 vUv;
out vec2 vLocal;
void main() {
  vec3 p = uModel * vec3(aCorner, 1.0);
  gl_Position = vec4(p.x / uCanvas.x * 2.0 - 1.0, 1.0 - p.y / uCanvas.y * 2.0, 0.0, 1.0);
  vLocal = aCorner;
  vec2 d = mix(uCrop.xy, vec2(1.0) - uCrop.zw, aCorner);
  if (uFlip.x > 0.5) d.x = 1.0 - d.x;
  if (uFlip.y > 0.5) d.y = 1.0 - d.y;
  vec2 t = d;
  if (uRot == 1) t = vec2(d.y, 1.0 - d.x);
  else if (uRot == 2) t = vec2(1.0 - d.x, 1.0 - d.y);
  else if (uRot == 3) t = vec2(1.0 - d.y, d.x);
  vUv = t;
}`;

export const LAYER_FS = `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vLocal;
uniform sampler2D uTex;
uniform float uOpacity;
uniform int uAdjustOn;
uniform float uBrightness, uContrast, uSaturation, uExposure, uTemperature, uTint, uHue, uVignette, uMono, uSepia;
out vec4 outColor;

vec3 hueRotate(vec3 c, float deg) {
  float a = radians(deg);
  float cs = cos(a), sn = sin(a);
  mat3 toYIQ = mat3(0.299, 0.596, 0.211, 0.587, -0.274, -0.523, 0.114, -0.322, 0.312);
  mat3 toRGB = mat3(1.0, 1.0, 1.0, 0.956, -0.272, -1.106, 0.621, -0.647, 1.703);
  vec3 yiq = toYIQ * c;
  yiq = vec3(yiq.x, yiq.y * cs - yiq.z * sn, yiq.y * sn + yiq.z * cs);
  return toRGB * yiq;
}

void main() {
  vec4 tex = texture(uTex, vUv);
  float a = tex.a * uOpacity;
  vec3 c = tex.rgb;
  if (uAdjustOn == 1) {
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
      float d = distance(vLocal, vec2(0.5));
      c *= 1.0 - uVignette * smoothstep(0.3, 0.75, d);
    }
    c = clamp(c, 0.0, 1.0);
  }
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

/**
 * Transitions between layer A and layer B (both premultiplied, full canvas).
 * uType: 0 dissolve, 1 dip to black, 2 dip to white, 3 wipe, 4 slide, 5 push.
 * uDir: motion direction in framebuffer uv space (y up).
 */
export const TRANSITION_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uA;
uniform sampler2D uB;
uniform float uP;
uniform int uType;
uniform vec2 uDir;
out vec4 outColor;

vec4 sampleIn(sampler2D t, vec2 uv) {
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);
  return texture(t, uv);
}

void main() {
  float p = clamp(uP, 0.0, 1.0);
  vec4 a = texture(uA, vUv);
  vec4 b = texture(uB, vUv);
  if (uType == 0) {
    outColor = mix(a, b, p);
  } else if (uType == 1 || uType == 2) {
    vec4 dip = uType == 1 ? vec4(0.0, 0.0, 0.0, 1.0) : vec4(1.0);
    outColor = p < 0.5 ? mix(a, dip, p * 2.0) : mix(dip, b, (p - 0.5) * 2.0);
  } else if (uType == 3) {
    float s = dot(vUv - 0.5, -uDir) + 0.5;
    float edge = smoothstep(1.0 - p - 0.015, 1.0 - p + 0.015, s);
    outColor = mix(a, b, edge);
  } else if (uType == 4) {
    vec4 nb = sampleIn(uB, vUv + uDir * (1.0 - p));
    outColor = nb + a * (1.0 - nb.a);
  } else {
    vec4 na = sampleIn(uA, vUv - uDir * p);
    vec4 nb = sampleIn(uB, vUv + uDir * (1.0 - p));
    outColor = nb + na * (1.0 - nb.a);
  }
}`;
