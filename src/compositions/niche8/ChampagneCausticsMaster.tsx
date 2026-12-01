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

export const champagneCausticsSchema = masterCompositionSchema.extend({
  causticScale: z.number().min(1.5).max(8).default(3.4),
  softness: z.number().min(0.2).max(1.0).default(0.65),
  shimmerLevel: z.number().min(0.2).max(1.0).default(0.8),
});

export type ChampagneCausticsProps = z.infer<typeof champagneCausticsSchema>;

const FRAGMENT_SHADER = /* glsl */ `
${COMMON_FRAGMENT_HEADER}

uniform vec2 uResolution;
uniform float uFrame;
uniform float uProgress;
uniform float uTheta;
uniform float uCosTheta;
uniform float uSinTheta;
uniform float uCausticScale;
uniform float uSoftness;
uniform float uShimmerLevel;
uniform vec3 uColorBg;
uniform vec3 uColorSurface;
uniform vec3 uColorPrimary;
uniform vec3 uColorSecondary;
uniform vec3 uColorAccent;
uniform vec3 uColorHighlight;

const float TAU = 6.28318530718;

vec2 hash21(float p) {
  vec3 p3 = fract(vec3(p) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

float causticRidge(vec2 uv, float phaseOffset) {
  vec3 torusOffset = vec3(uCosTheta * 0.55, uSinTheta * 0.55, phaseOffset);
  float nA = snoise3(vec3(uv * uCausticScale, 1.2) + torusOffset);
  float nB = snoise3(vec3(uv * (uCausticScale * 1.45) + vec2(nA * 0.45), 3.1) - torusOffset.yxz * 0.8);
  float ridgeA = 1.0 - abs(nA);
  float ridgeB = 1.0 - abs(nB);
  float sharpness = mix(5.2, 2.2, clamp(uSoftness, 0.0, 1.0));
  return pow(clamp(ridgeA * 0.6 + ridgeB * 0.55, 0.0, 1.2), sharpness);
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

  // Subtle flowing liquid background gradient
  float diagGrad = clamp(0.5 + 0.5 * sin(p.x * 1.1 + p.y * 0.8 + uCosTheta * 0.25), 0.0, 1.0);
  vec3 baseLiquid = mix(colBg, colSurface, diagGrad * 0.85);

  float cMain = causticRidge(p, 0.0);
  float cDisp = causticRidge(p + vec2(0.018, -0.012), 1.4);
  vec3 causticColor = mix(colPrimary, colSecondary, clamp(cMain, 0.0, 1.0));
  causticColor = mix(causticColor, colAccent, clamp(cDisp * 0.75, 0.0, 1.0));

  vec3 accum = baseLiquid
    + causticColor * cMain * (0.72 * uShimmerLevel)
    + colHighlight * pow(cMain * cDisp, 1.6) * (0.65 * uShimmerLevel);

  // Effervescent rising champagne micro-bubbles on integer seamless cycles
  float spanX = max(aspect, 1.0) * 0.54;
  float spanY = max(1.0 / max(aspect, 0.001), 1.0) * 0.56;
  const int MAX_BUBBLES = 36;
  for (int i = 0; i < MAX_BUBBLES; i++) {
    float fi = float(i);
    vec2 h = hash21(fi * 6.13 + 2.3);
    float cycles = mod(fi, 2.0) < 0.5 ? 1.0 : 2.0;
    float ny = fract(h.y + uProgress * cycles);
    float wobble = sin(uTheta * 2.0 + h.x * TAU) * 0.014;
    vec2 bPos = vec2((h.x - 0.5) * 2.0 * spanX + wobble, (ny - 0.5) * 2.0 * spanY);
    float r = mix(0.0035, 0.012, fract(fi * 0.618));
    float d = length(p - bPos);
    float rim = exp(-pow((d - r * 0.72) / max(r * 0.25, 0.001), 2.0));
    float fill = smoothstep(r, r * 0.2, d) * 0.25;
    accum += colHighlight * (rim * 0.6 + fill) * (0.55 * uShimmerLevel);
  }

  vec3 toneMapped = accum / (vec3(1.0) + accum * 0.25);

  gl_FragColor = vec4(
    finalizeColorWithGrain(toneMapped, vUv, uResolution, uFrame, 0.012),
    1.0
  );
}
`;

export const ChampagneCausticsMaster: React.FC<ChampagneCausticsProps> = ({
  theme,
  causticScale,
  softness,
  shimmerLevel,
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
        uCausticScale: causticScale,
        uSoftness: softness,
        uShimmerLevel: shimmerLevel,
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

