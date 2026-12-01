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

export const emberGlowSchema = masterCompositionSchema.extend({
  emberCount: z.number().int().min(20).max(150).default(85),
  warmthBias: z.number().min(0.2).max(1.0).default(0.85),
  driftSpeed: z.number().int().min(1).max(3).default(1),
});

export type EmberGlowProps = z.infer<typeof emberGlowSchema>;

const FRAGMENT_SHADER = /* glsl */ `
${COMMON_FRAGMENT_HEADER}

uniform vec2 uResolution;
uniform float uFrame;
uniform float uProgress;
uniform float uTheta;
uniform float uCosTheta;
uniform float uSinTheta;
uniform float uEmberCount;
uniform float uWarmthBias;
uniform float uDriftSpeed;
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

  // Cozy fireplace under-glow breathing smoothly from bottom hearth (vUv.y = 0)
  float hearthHeight = vUv.y;
  float flameFlicker = 0.86 + 0.14 * snoise3(vec3(p.x * 2.2, 0.5, 0.5) + vec3(uCosTheta * 0.65, uSinTheta * 0.65, 0.0));
  float underGlow = exp(-hearthHeight * (3.2 - uWarmthBias * 1.1)) * flameFlicker;

  vec3 warmGlowColor = mix(colPrimary, colAccent, 0.42 * uWarmthBias);
  vec3 backdrop = mix(colBg, colSurface, smoothstep(0.1, 0.9, 1.0 - vUv.y) * 0.65);
  vec3 accum = backdrop + warmGlowColor * underGlow * (0.55 * uWarmthBias);

  // Floating hearth embers drifting upward along periodic closed turbulence
  float spanX = max(aspect, 1.0) * 0.56;
  float spanY = max(1.0 / max(aspect, 0.001), 1.0) * 0.6;
  const int MAX_EMBERS = 128;

  for (int i = 0; i < MAX_EMBERS; i++) {
    if (float(i) >= uEmberCount) {
      break;
    }

    float fi = float(i);
    vec3 h = hash31(fi * 4.31 + 1.7);
    float cycles = (mod(fi, 3.0) < 1.0 ? 1.0 : 2.0) * uDriftSpeed;
    float ny = fract(h.y + uProgress * cycles);

    // Fade in gently near bottom hearth and fade cleanly near top before wrap
    float edgeFade = smoothstep(0.0, 0.14, ny) * (1.0 - smoothstep(0.75, 0.98, ny));
    float sway = sin(uTheta * 2.0 + h.z * TAU + ny * 3.14159) * mix(0.025, 0.07, h.z);
    vec2 ePos = vec2((h.x - 0.5) * 2.0 * spanX + sway, (ny - 0.5) * 2.0 * spanY);

    float depth = fract(fi * 0.6180339);
    float size = mix(0.003, 0.024, pow(depth, 2.1));
    float dist = length(p - ePos);

    float sparkCore = exp(-dist / max(size * 0.45, 0.0015));
    float sparkBokeh = smoothstep(size * 1.6, size * 0.3, dist) * 0.55;
    float twinkle = 0.6 + 0.4 * sin(uTheta * 3.0 + h.z * TAU);

    vec3 eColor = mix(colAccent, colHighlight, clamp(sparkCore * 0.8 + h.z * 0.3, 0.0, 1.0));
    eColor = mix(eColor, colSecondary, 0.25);

    accum += eColor * (sparkCore * 0.85 + sparkBokeh) * edgeFade * twinkle * mix(0.85, 0.35, depth);
  }

  vec3 toneMapped = accum / (vec3(1.0) + accum * 0.28);

  gl_FragColor = vec4(
    finalizeColorWithGrain(toneMapped, vUv, uResolution, uFrame, 0.012),
    1.0
  );
}
`;

export const EmberGlowMaster: React.FC<EmberGlowProps> = ({
  theme,
  emberCount,
  warmthBias,
  driftSpeed,
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const { progress, theta, cosTheta, sinTheta } = getCircularPhase(
    frame,
    durationInFrames
  );
  const palette = THEMES[theme];

  return (
    <FullScreenShaderQuad
      width={width}
      height={height}
      fragmentShader={FRAGMENT_SHADER}
      uniforms={{
        uResolution: new THREE.Vector2(width, height),
        uFrame: frame,
        uProgress: progress,
        uTheta: theta,
        uCosTheta: cosTheta,
        uSinTheta: sinTheta,
        uEmberCount: emberCount,
        uWarmthBias: warmthBias,
        uDriftSpeed: driftSpeed,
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

