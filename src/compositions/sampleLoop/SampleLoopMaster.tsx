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

export const sampleLoopSchema = masterCompositionSchema.extend({
  waveDensity: z.number().min(1).max(12).default(3.0),
  flowSpeed: z.number().int().min(-4).max(4).default(1),
  grainStrength: z.number().min(0).max(0.05).default(0.015),
});

export type SampleLoopProps = z.infer<typeof sampleLoopSchema>;

const FRAGMENT_SHADER = /* glsl */ `
${COMMON_FRAGMENT_HEADER}

uniform vec2 uResolution;
uniform float uFrame;
uniform float uCosTheta;
uniform float uSinTheta;
uniform float uWaveDensity;
uniform float uFlowSpeed;
uniform float uGrainStrength;
uniform vec3 uColorBg;
uniform vec3 uColorPrimary;
uniform vec3 uColorSecondary;
uniform vec3 uColorAccent;
uniform vec3 uColorHighlight;

void main() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = getAspectUv(vUv, aspect);

  // Seamless circular phase coordinates ensure frame 0 and durationInFrames match exactly.
  float phaseX = uCosTheta * 0.65 * uFlowSpeed;
  float phaseY = uSinTheta * 0.65 * uFlowSpeed;

  float fieldA = snoise3(vec3(p * (uWaveDensity * 0.45), 1.2) + vec3(phaseX, phaseY, 0.0));
  float fieldB = snoise3(vec3(p * (uWaveDensity * 0.75) + vec2(fieldA * 0.35), 3.7) - vec3(phaseY, phaseX, 0.0));

  float waveBands = 0.5 + 0.5 * sin(p.x * uWaveDensity * 2.2 + fieldB * 2.4);
  float t = clamp(0.25 + 0.5 * fieldA + 0.25 * waveBands, 0.0, 1.0);

  vec3 baseRgb = mixOklchPalette4(uColorBg, uColorPrimary, uColorSecondary, uColorAccent, t);
  float specularMask = smoothstep(0.72, 0.98, waveBands * 0.7 + (fieldB * 0.5 + 0.5) * 0.3);
  vec3 highlightRgb = oklchToLinearSrgb(uColorHighlight);
  vec3 linearRgb = mix(baseRgb, highlightRgb, specularMask * 0.35);

  gl_FragColor = vec4(
    finalizeColorWithGrain(linearRgb, vUv, uResolution, uFrame, uGrainStrength),
    1.0
  );
}
`;

export const SampleLoopMaster: React.FC<SampleLoopProps> = ({
  theme,
  waveDensity,
  flowSpeed,
  grainStrength,
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const { cosTheta, sinTheta } = getCircularPhase(frame, durationInFrames);
  const palette = THEMES[theme];

  return (
    <FullScreenShaderQuad
      width={width}
      height={height}
      fragmentShader={FRAGMENT_SHADER}
      uniforms={{
        uResolution: new THREE.Vector2(width, height),
        uFrame: frame,
        uCosTheta: cosTheta,
        uSinTheta: sinTheta,
        uWaveDensity: waveDensity,
        uFlowSpeed: flowSpeed,
        uGrainStrength: grainStrength,
        uColorBg: oklchToVec3(palette.oklch.background),
        uColorPrimary: oklchToVec3(palette.oklch.primary),
        uColorSecondary: oklchToVec3(palette.oklch.secondary),
        uColorAccent: oklchToVec3(palette.oklch.accent),
        uColorHighlight: oklchToVec3(palette.oklch.highlight),
      }}
    />
  );
};

