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

export const ribbonRefractionSchema = masterCompositionSchema.extend({
  waveCount: z.number().int().min(1).max(6).default(3),
  ribbonTwist: z.number().min(0.4).max(3.0).default(1.4),
  sheen: z.number().min(0.1).max(1.0).default(0.65),
});

export type RibbonRefractionProps = z.infer<typeof ribbonRefractionSchema>;

const FRAGMENT_SHADER = /* glsl */ `
${COMMON_FRAGMENT_HEADER}

uniform vec2 uResolution;
uniform float uFrame;
uniform float uTheta;
uniform float uCosTheta;
uniform float uSinTheta;
uniform float uWaveCount;
uniform float uRibbonTwist;
uniform float uSheen;
uniform vec3 uColorBg;
uniform vec3 uColorSurface;
uniform vec3 uColorPrimary;
uniform vec3 uColorSecondary;
uniform vec3 uColorAccent;
uniform vec3 uColorHighlight;

void main() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = getAspectUv(vUv, aspect);

  // Subtle ambient background depth behind glass ribbons
  float bgField = 0.5 + 0.5 * snoise3(vec3(p * 0.9, 1.1) + vec3(uCosTheta * 0.3, uSinTheta * 0.3, 0.0));
  vec3 color = mixOklchLinear(uColorBg, uColorSurface, smoothstep(0.15, 0.85, bgField));

  vec3 colPrimary = oklchToLinearSrgb(uColorPrimary);
  vec3 colSecondary = oklchToLinearSrgb(uColorSecondary);
  vec3 colAccent = oklchToLinearSrgb(uColorAccent);
  vec3 colHighlight = oklchToLinearSrgb(uColorHighlight);

  const int MAX_WAVES = 6;
  for (int i = 0; i < MAX_WAVES; i++) {
    if (float(i) >= uWaveCount) {
      break;
    }

    float fi = float(i);
    float phase = fi * 1.45;
    float baseY = (fi / max(uWaveCount - 1.0, 1.0) - 0.5) * 0.48;
    float angle = (fi - uWaveCount * 0.5) * 0.14;
    vec2 rp = rotate2d(angle) * p;

    float waveCurve =
      sin(rp.x * (2.2 * uRibbonTwist) + uTheta + phase) * 0.14 +
      sin(rp.x * (4.1 * uRibbonTwist) - uTheta + phase * 1.7) * 0.055;
    float thickness = 0.095 + 0.045 * cos(rp.x * 2.4 + uTheta + phase);

    float distToRibbon = abs(rp.y - (baseY + waveCurve));
    float bodyMask = 1.0 - smoothstep(thickness * 0.45, thickness, distToRibbon);

    // Glossy Fresnel rim edge distinguishes glass ribbons from matte fabric silk
    float fresnelRim = exp(-pow((distToRibbon - thickness * 0.78) / 0.018, 2.0));
    float causticBand = 0.5 + 0.5 * cos((distToRibbon / max(thickness, 0.01)) * 5.2 + uTheta);

    vec3 ribbonTint = mix(
      mix(colPrimary, colSecondary, 0.5 + 0.5 * sin(rp.x * 1.6 + phase)),
      colAccent,
      causticBand * 0.52
    );

    float alpha = bodyMask * (0.42 + 0.18 * sin(phase + uTheta));
    color = mix(color, ribbonTint, clamp(alpha, 0.0, 0.82));
    color += colHighlight * fresnelRim * (0.38 * uSheen);
    color += colAccent * bodyMask * pow(causticBand, 3.0) * (0.18 * uSheen);
  }

  vec3 toneMapped = color / (vec3(1.0) + color * 0.22);

  gl_FragColor = vec4(
    finalizeColorWithGrain(toneMapped, vUv, uResolution, uFrame, 0.012),
    1.0
  );
}
`;

export const RibbonRefractionMaster: React.FC<RibbonRefractionProps> = ({
  theme,
  waveCount,
  ribbonTwist,
  sheen,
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
        uWaveCount: waveCount,
        uRibbonTwist: ribbonTwist,
        uSheen: sheen,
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

