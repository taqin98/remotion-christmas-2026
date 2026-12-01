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

export const laserGrid2027Schema = masterCompositionSchema.extend({
  beamCount: z.number().int().min(6).max(28).default(16),
  gridSpeed: z.number().int().min(1).max(4).default(1),
  horizonGlow: z.number().min(0.2).max(1.0).default(0.85),
});

export type LaserGrid2027Props = z.infer<typeof laserGrid2027Schema>;

const FRAGMENT_SHADER = /* glsl */ `
${COMMON_FRAGMENT_HEADER}

uniform vec2 uResolution;
uniform float uFrame;
uniform float uProgress;
uniform float uTheta;
uniform float uBeamCount;
uniform float uGridSpeed;
uniform float uHorizonGlow;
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

  float horizonY = -0.05;
  vec3 accum = mix(colBg, colSurface, smoothstep(0.55, horizonY, p.y) * 0.45);

  // Horizon stage glow band
  float horizonDist = abs(p.y - horizonY);
  float horizonBand = exp(-horizonDist * 14.0) * uHorizonGlow;
  float centerHorizonFlash = exp(-length(vec2(p.x * 0.55, p.y - horizonY)) * 4.5) * uHorizonGlow;
  accum += colAccent * horizonBand * 0.65 + colHighlight * centerHorizonFlash * 0.55;

  // Perspective concert floor laser grid below horizon
  if (p.y < horizonY) {
    float dy = max(horizonY - p.y, 0.006);
    float gz = 0.52 / dy;
    float gx = p.x / dy;

    float scrollZ = gz - uProgress * uGridSpeed * 4.0;
    float fx = abs(fract(gx * 0.85 - 0.5) - 0.5);
    float fz = abs(fract(scrollZ * 0.6 - 0.5) - 0.5);

    float lineX = smoothstep(0.055, 0.008, fx);
    float lineZ = smoothstep(0.065, 0.008, fz);
    float gridMask = max(lineX, lineZ);
    float distAtten = exp(-gz * 0.065) * smoothstep(0.006, 0.045, dy);

    accum += mix(colPrimary, colAccent, distAtten) * gridMask * distAtten * 1.15;
  }

  // Sweeping upper-sky stage laser beams synced seamlessly to circular phase
  vec2 originCenter = vec2(0.0, horizonY);
  vec2 dRay = p - originCenter;
  float rLen = length(dRay);
  float baseAngle = atan(dRay.y, dRay.x);

  const int MAX_BEAMS = 28;
  for (int i = 0; i < MAX_BEAMS; i++) {
    if (float(i) >= uBeamCount) {
      break;
    }

    float fi = float(i);
    float fracIdx = (fi + 0.5) / max(uBeamCount, 1.0) - 0.5;
    float targetAngle = 1.5707963 + fracIdx * 2.15 + sin(uTheta * 2.0 + fi * 0.9) * 0.16;
    float angDiff = abs(atan(sin(baseAngle - targetAngle), cos(baseAngle - targetAngle)));

    float skyFade = smoothstep(horizonY - 0.08, horizonY + 0.06, p.y);
    float beamCore = exp(-angDiff * 95.0) * exp(-rLen * 0.9) * skyFade;
    float beamGlow = exp(-angDiff * 24.0) * exp(-rLen * 1.4) * skyFade * 0.25;
    float pulse = 0.65 + 0.35 * sin(uTheta * 3.0 + fi * 1.3);

    vec3 beamColor = mod(fi, 2.0) < 0.5 ? colAccent : colSecondary;
    accum += mix(beamColor, colHighlight, clamp(beamCore * 1.5, 0.0, 1.0))
      * (beamCore + beamGlow)
      * pulse
      * 0.55;
  }

  vec3 toneMapped = accum / (vec3(1.0) + accum * 0.3);

  gl_FragColor = vec4(
    finalizeColorWithGrain(toneMapped, vUv, uResolution, uFrame, 0.012),
    1.0
  );
}
`;

export const LaserGrid2027Master: React.FC<LaserGrid2027Props> = ({
  theme,
  beamCount,
  gridSpeed,
  horizonGlow,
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
        uBeamCount: beamCount,
        uGridSpeed: gridSpeed,
        uHorizonGlow: horizonGlow,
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

