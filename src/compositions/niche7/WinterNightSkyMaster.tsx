import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import * as THREE from 'three';
import { z } from 'zod';
import { masterCompositionSchema } from '../../config/masterRegistry';
import { THEMES } from '../../config/themes';
import { getCircularPhase } from '../../utils/loopMath';
import { COMMON_FRAGMENT_HEADER } from '../../shaders/commonGlsl';
import {
  FullScreenShaderQuad,
  oklchToVec3,
} from '../../components/three/FullScreenShaderQuad';

export const winterNightSkySchema = masterCompositionSchema.extend({
  starCount: z.number().int().min(40).max(240).default(180),
  twinkleRate: z.number().min(0.5).max(4).default(1.4),
  nebulaSoftness: z.number().min(0.2).max(1.0).default(0.6),
});

export type WinterNightSkyProps = z.infer<typeof winterNightSkySchema>;

const FRAGMENT_SHADER = /* glsl */ `
${COMMON_FRAGMENT_HEADER}

uniform vec2 uResolution;
uniform float uFrame;
uniform float uTheta;
uniform float uCosTheta;
uniform float uSinTheta;
uniform float uStarCount;
uniform float uTwinkleRate;
uniform float uNebulaSoftness;
uniform vec3 uColorBg;
uniform vec3 uColorSurface;
uniform vec3 uColorPrimary;
uniform vec3 uColorSecondary;
uniform vec3 uColorAccent;
uniform vec3 uColorHighlight;

const float TAU = 6.28318530718;

vec3 hash31(float p) {
  vec3 p3 = fract(vec3(p) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xxy + p3.yzz) * p3.zyx);
}

void main() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = getAspectUv(vUv, aspect);

  vec3 colBg = oklchToLinearSrgb(uColorBg);
  vec3 colSurface = oklchToLinearSrgb(uColorSurface);
  vec3 colPrimary = oklchToLinearSrgb(uColorPrimary);
  vec3 colSecondary = oklchToLinearSrgb(uColorSecondary);
  vec3 colAccent = oklchToLinearSrgb(uColorAccent);
  vec3 colHighlight = oklchToLinearSrgb(uColorHighlight);

  // Serene winter nebula backdrop using circular torus noise
  float neb1 = 0.5 + 0.5 * snoise3(vec3(p * 1.15, 0.7) + vec3(uCosTheta * 0.25, uSinTheta * 0.25, 0.0));
  float neb2 = 0.5 + 0.5 * snoise3(vec3(p * 2.1 + vec2(neb1 * 0.4), 1.9) - vec3(uSinTheta * 0.2, uCosTheta * 0.2, 0.0));
  float nebMask = pow(clamp(neb1 * 0.6 + neb2 * 0.4, 0.0, 1.0), 1.8 - uNebulaSoftness * 0.6);

  vec3 sky = mix(colBg, colSurface, smoothstep(-0.35, 0.65, p.y));
  sky = mix(sky, mix(colPrimary, colSecondary, neb2), nebMask * (0.28 * uNebulaSoftness));

  // Fine organic background starfield (jittered to avoid any grid artifact)
  float densityThreshold = clamp(1.0 - (uStarCount / 280.0) * 0.16, 0.80, 0.94);
  vec2 cell = floor(p * 32.0);
  vec2 local = fract(p * 32.0) - 0.5;
  float hCell = hash12(cell);
  if (hCell > densityThreshold) {
    vec3 jHash = hash31(cell.x * 13.7 + cell.y * 41.9);
    vec2 starPos = (jHash.xy - 0.5) * 0.72;
    float d = length(local - starPos);
    float twinkle = 0.35 + 0.65 * (0.5 + 0.5 * sin(uTheta * max(1.0, floor(uTwinkleRate + 0.5)) + jHash.z * TAU));
    float dotGlow = smoothstep(0.11, 0.015, d);
    sky += mix(colSecondary, colHighlight, jHash.z) * dotGlow * twinkle * 0.55;
  }

  // Prominent 4-point cross-flare stars for silent night focal sparkle
  float spanX = max(aspect, 1.0) * 0.52;
  float spanY = max(1.0 / max(aspect, 0.001), 1.0) * 0.48;
  float intTwinkle = max(1.0, floor(uTwinkleRate + 0.5));
  const int MAX_HERO_STARS = 18;
  for (int i = 0; i < MAX_HERO_STARS; i++) {
    float fi = float(i);
    vec3 hs = hash31(fi * 8.13 + 3.7);
    vec2 pos = vec2((hs.x - 0.5) * 2.0 * spanX, (hs.y - 0.5) * 2.0 * spanY);
    vec2 d = p - pos;
    float dist = length(d);

    float starTwinkle = 0.45 + 0.55 * (0.5 + 0.5 * sin(uTheta * intTwinkle + hs.z * TAU));
    float core = exp(-dist * 110.0);
    float flareH = exp(-abs(d.y) * 260.0) * exp(-abs(d.x) * 28.0);
    float flareV = exp(-abs(d.x) * 260.0) * exp(-abs(d.y) * 28.0);
    float halo = exp(-dist * 24.0) * 0.25;

    vec3 starTint = mix(colAccent, colHighlight, 0.65);
    sky += starTint * (core + (flareH + flareV) * 0.75 + halo) * starTwinkle * 0.72;
  }

  vec3 toneMapped = sky / (vec3(1.0) + sky * 0.24);

  gl_FragColor = vec4(
    finalizeColorWithGrain(toneMapped, vUv, uResolution, uFrame, 0.012),
    1.0
  );
}
`;

export const WinterNightSkyMaster: React.FC<WinterNightSkyProps> = ({
  theme,
  starCount,
  twinkleRate,
  nebulaSoftness,
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const { theta, cosTheta, sinTheta } = getCircularPhase(frame, durationInFrames);
  const palette = THEMES[theme];

  return (
    <FullScreenShaderQuad
      width={width}
      height={height}
      fragmentShader={FRAGMENT_SHADER}
      uniforms={{
        uResolution: new THREE.Vector2(width, height),
        uFrame: frame,
        uTheta: theta,
        uCosTheta: cosTheta,
        uSinTheta: sinTheta,
        uStarCount: starCount,
        uTwinkleRate: twinkleRate,
        uNebulaSoftness: nebulaSoftness,
        uColorBg: oklchToVec3(palette.oklch.background),
        uColorSurface: oklchToVec3(palette.oklch.surface),
        uColorPrimary: oklchToVec3(palette.oklch.primary),
        uColorSecondary: oklchToVec3(palette.oklch.secondary),
        uColorAccent: oklchToVec3(palette.oklch.accent),
        uColorHighlight: oklchToVec3(palette.oklch.highlight),
      }}
    />
  );
};

