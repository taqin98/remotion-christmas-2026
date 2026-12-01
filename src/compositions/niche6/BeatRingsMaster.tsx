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

export const beatRingsSchema = masterCompositionSchema.extend({
  ringCount: z.number().int().min(4).max(24).default(12),
  pulseFrequency: z.number().int().min(1).max(6).default(2),
  shimmerArcs: z.boolean().default(true),
});

export type BeatRingsProps = z.infer<typeof beatRingsSchema>;

const FRAGMENT_SHADER = /* glsl */ `
${COMMON_FRAGMENT_HEADER}

uniform vec2 uResolution;
uniform float uFrame;
uniform float uProgress;
uniform float uTheta;
uniform float uRingCount;
uniform float uPulseFrequency;
uniform float uShimmerArcs;
uniform vec3 uColorBg;
uniform vec3 uColorSurface;
uniform vec3 uColorPrimary;
uniform vec3 uColorSecondary;
uniform vec3 uColorAccent;
uniform vec3 uColorHighlight;

void main() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = getAspectUv(vUv, aspect);

  vec3 colBg = oklchToLinearSrgb(uColorBg);
  vec3 colSurface = oklchToLinearSrgb(uColorSurface);
  vec3 colPrimary = oklchToLinearSrgb(uColorPrimary);
  vec3 colSecondary = oklchToLinearSrgb(uColorSecondary);
  vec3 colAccent = oklchToLinearSrgb(uColorAccent);
  vec3 colHighlight = oklchToLinearSrgb(uColorHighlight);

  float r = length(p);
  float ang = atan(p.y, p.x);

  float bgGlow = exp(-r * 2.2);
  vec3 accum = mix(colBg, colSurface, bgGlow * 0.75);

  // Outward-expanding concentric beat wave rings synced cleanly to integer pulse loops
  float radialCoord = r * uRingCount * 0.55 - uProgress * uPulseFrequency * 2.0;
  float ringFrac = fract(radialCoord);
  float ringIndex = floor(radialCoord);

  float ringCore = exp(-pow((ringFrac - 0.5) / 0.08, 2.0));
  float ringHalo = exp(-pow((ringFrac - 0.5) / 0.24, 2.0)) * 0.35;

  // Continuous 2*PI periodic angular equalizer modulation (zero branch-cut seam)
  float beatMod = 0.62 + 0.38 * sin(ang * 12.0 + uTheta * 2.0 + ringIndex * 0.75);
  float fadeRadial = smoothstep(0.02, 0.14, r) * (1.0 - smoothstep(0.65, 1.15, r));

  vec3 ringPalette = mix(colPrimary, colAccent, 0.5 + 0.5 * sin(ringIndex * 0.9));
  accum += mix(ringPalette, colHighlight, clamp(ringCore * 0.65, 0.0, 1.0))
    * (ringCore + ringHalo)
    * beatMod
    * fadeRadial
    * 1.15;

  // Optional rotating segmented party arcs around central stage ring
  if (uShimmerArcs > 0.5) {
    float arcRing1 = exp(-pow((r - 0.24) / 0.012, 2.0));
    float arcMask1 = smoothstep(-0.1, 0.35, sin(ang * 4.0 - uTheta * 2.0));
    float arcRing2 = exp(-pow((r - 0.38) / 0.014, 2.0));
    float arcMask2 = smoothstep(0.0, 0.4, cos(ang * 6.0 + uTheta));

    accum += colHighlight * arcRing1 * arcMask1 * 0.85;
    accum += colSecondary * arcRing2 * arcMask2 * 0.7;
  }

  // Radiant central energy burst synced to beat pulse
  float beatPulse = 0.72 + 0.28 * sin(uTheta * uPulseFrequency * 2.0);
  accum += colHighlight * exp(-r * 10.5) * beatPulse * 0.95;
  accum += colAccent * exp(-r * 4.2) * beatPulse * 0.4;

  vec3 toneMapped = accum / (vec3(1.0) + accum * 0.3);

  gl_FragColor = vec4(
    finalizeColorWithGrain(toneMapped, vUv, uResolution, uFrame, 0.012),
    1.0
  );
}
`;

export const BeatRingsMaster: React.FC<BeatRingsProps> = ({
  theme,
  ringCount,
  pulseFrequency,
  shimmerArcs,
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const { progress, theta } = getCircularPhase(frame, durationInFrames);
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
        uRingCount: ringCount,
        uPulseFrequency: pulseFrequency,
        uShimmerArcs: shimmerArcs ? 1 : 0,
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

