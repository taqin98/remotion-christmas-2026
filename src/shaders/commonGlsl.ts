import { OKLCH_GLSL_SNIPPET } from '../utils/colorMath';

export const FULLSCREEN_VERTEX_SHADER = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const COMMON_FRAGMENT_HEADER = /* glsl */ `
precision highp float;

varying vec2 vUv;

${OKLCH_GLSL_SNIPPET}

vec3 mixOklchPalette4(vec3 c0, vec3 c1, vec3 c2, vec3 c3, float t) {
  float x = clamp(t, 0.0, 1.0) * 3.0;
  if (x < 1.0) {
    return mixOklchLinear(c0, c1, smoothstep(0.0, 1.0, x));
  }
  if (x < 2.0) {
    return mixOklchLinear(c1, c2, smoothstep(0.0, 1.0, x - 1.0));
  }
  return mixOklchLinear(c2, c3, smoothstep(0.0, 1.0, x - 2.0));
}

vec2 getAspectUv(vec2 uv, float aspect) {
  vec2 centered = uv - 0.5;
  return aspect >= 1.0
    ? vec2(centered.x * aspect, centered.y)
    : vec2(centered.x, centered.y / max(aspect, 0.0001));
}

mat2 rotate2d(float angleRad) {
  float c = cos(angleRad);
  float s = sin(angleRad);
  return mat2(c, -s, s, c);
}

vec3 mod289Vec3(vec3 x) {
  return x - floor(x * (1.0 / 289.0)) * 289.0;
}

vec4 mod289Vec4(vec4 x) {
  return x - floor(x * (1.0 / 289.0)) * 289.0;
}

vec4 permuteVec4(vec4 x) {
  return mod289Vec4(((x * 34.0) + 10.0) * x);
}

vec4 taylorInvSqrtVec4(vec4 r) {
  return 1.79284291400159 - 0.85373472095314 * r;
}

float snoise3(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);

  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);

  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;

  i = mod289Vec3(i);
  vec4 p = permuteVec4(
    permuteVec4(
      permuteVec4(i.z + vec4(0.0, i1.z, i2.z, 1.0))
      + i.y + vec4(0.0, i1.y, i2.y, 1.0)
    )
    + i.x + vec4(0.0, i1.x, i2.x, 1.0)
  );

  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;

  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);

  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);

  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);

  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);

  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));

  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;

  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);

  vec4 norm = taylorInvSqrtVec4(
    vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3))
  );
  p0 *= norm.x;
  p1 *= norm.y;
  p2 *= norm.z;
  p3 *= norm.w;

  vec4 m = max(
    0.5 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)),
    0.0
  );
  m = m * m;
  return 105.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec3 finalizeColorWithGrain(
  vec3 linearRgb,
  vec2 uv,
  vec2 resolution,
  float frameIndex,
  float grainStrength
) {
  vec3 clamped = clamp(linearRgb, 0.0, 1.0);
  vec3 srgbLow = 12.92 * clamped;
  vec3 srgbHigh = 1.055 * pow(max(clamped, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;
  vec3 srgb = mix(srgbLow, srgbHigh, step(vec3(0.0031308), clamped));

  // Triangular-PDF dithered grain removes 8-bit yuv420p gradient banding.
  vec2 pixelCoord = floor(uv * resolution);
  float seedOffset = mod(frameIndex, 450.0) * 1.6180339;
  float noiseA = hash12(pixelCoord + vec2(seedOffset, seedOffset * 0.73));
  float noiseB = hash12(pixelCoord + vec2(seedOffset * 1.37 + 19.1, seedOffset + 7.7));
  float grain = (noiseA - noiseB) * grainStrength;

  return clamp(srgb + vec3(grain), 0.0, 1.0);
}
`.trim();

