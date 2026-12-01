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

export const goldenBokehSchema = masterCompositionSchema.extend({
  orbCount: z.number().int().min(12).max(64).default(42),
  softness: z.number().min(0.2).max(1.0).default(0.78),
  colorMix: z
    .enum(['warmCrimson', 'pineGold', 'pureGold'])
    .default('warmCrimson'),
});

export type GoldenBokehProps = z.infer<typeof goldenBokehSchema>;

const FRAGMENT_SHADER = /* glsl */ `
${COMMON_FRAGMENT_HEADER}

uniform vec2 uResolution;
uniform float uFrame;
uniform float uTheta;
uniform float uCosTheta;
uniform float uSinTheta;
uniform float uOrbCount;
uniform float uSoftness;
uniform float uColorMixMode;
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

  // Warm atmospheric bokeh backdrop
  float bgWave = 0.5 + 0.5 * snoise3(vec3(p * 1.1, 0.4) + vec3(uCosTheta * 0.25, uSinTheta * 0.25, 0.0));
  vec3 bgBase = mixOklchLinear(uColorBg, uColorSurface, smoothstep(0.15, 0.85, bgWave));
  vec3 tintWash = oklchToLinearSrgb(uColorPrimary) * (0.14 * (1.0 - smoothstep(0.0, 1.1, length(p))));
  vec3 accum = bgBase + tintWash;

  vec3 colGold = oklchToLinearSrgb(uColorAccent);
  vec3 colWarm = oklchToLinearSrgb(uColorSecondary);
  vec3 colBright = oklchToLinearSrgb(uColorHighlight);
  vec3 colRich = oklchToLinearSrgb(uColorPrimary);

  float spanX = max(aspect, 1.0) * 0.58;
  float spanY = max(1.0 / max(aspect, 0.001), 1.0) * 0.56;

  const int MAX_ORBS = 52;
  for (int i = 0; i < MAX_ORBS; i++) {
    if (float(i) >= uOrbCount) {
      break;
    }

    float fi = float(i);
    vec3 hA = hash31(fi * 3.17 + 1.1);
    vec3 hB = hash31(fi * 7.43 + 4.9);

    float depth = fract(fi * 0.6180339);
    float radius = mix(0.032, 0.165, pow(depth, 1.45));
    float orbitAmp = mix(0.018, 0.065, depth);
    float phase = hA.z * TAU;

    vec2 basePos = vec2((hA.x - 0.5) * 2.0 * spanX, (hA.y - 0.5) * 2.0 * spanY);
    vec2 drift = vec2(
      cos(uTheta + phase) * orbitAmp,
      sin(uTheta + phase * 1.3) * orbitAmp * 0.85
    );
    float dist = length(p - (basePos + drift));

    float edgeFeather = mix(0.08, 0.42, clamp(uSoftness, 0.0, 1.0)) * radius;
    float discMask = 1.0 - smoothstep(radius - edgeFeather, radius + edgeFeather * 0.65, dist);

    // Optical bright aperture ring around out-of-focus bokeh circle
    float rimCenter = radius * 0.84;
    float rimWidth = max(edgeFeather * 0.55, 0.004);
    float rimRing = exp(-pow((dist - rimCenter) / rimWidth, 2.0)) * (0.38 - 0.18 * uSoftness);

    float shimmer = 0.68 + 0.32 * sin(uTheta * 2.0 + hB.x * TAU);
    float depthOpacity = mix(0.16, 0.34, 1.0 - depth * 0.45) * shimmer;

    vec3 orbColor = colGold;
    if (uColorMixMode < 0.5) {
      orbColor = mix(colWarm, mix(colGold, colRich, 0.35), hB.y);
    } else if (uColorMixMode < 1.5) {
      orbColor = mix(colGold, colWarm, hB.y * 0.75);
    } else {
      orbColor = mix(colGold, colBright, hB.y * 0.7);
    }
    orbColor = mix(orbColor, colBright, smoothstep(0.65, 1.0, hB.z) * 0.45);

    accum += orbColor * (discMask * 0.85 + rimRing) * depthOpacity;
  }

  vec3 toneMapped = accum / (vec3(1.0) + accum * 0.28);

  gl_FragColor = vec4(
    finalizeColorWithGrain(toneMapped, vUv, uResolution, uFrame, 0.012),
    1.0
  );
}
`;

export const GoldenBokehMaster: React.FC<GoldenBokehProps> = ({
  theme,
  orbCount,
  softness,
  colorMix,
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const { theta, cosTheta, sinTheta } = getCircularPhase(frame, durationInFrames);
  const palette = THEMES[theme];
  const colorMixMode =
    colorMix === 'warmCrimson' ? 0 : colorMix === 'pineGold' ? 1 : 2;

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
        uOrbCount: orbCount,
        uSoftness: softness,
        uColorMixMode: colorMixMode,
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

