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

export const starlightOrbsSchema = masterCompositionSchema.extend({
  orbCount: z.number().int().min(6).max(32).default(16),
  haloSoftness: z.number().min(0.3).max(1.0).default(0.82),
  warmRays: z.boolean().default(true),
});

export type StarlightOrbsProps = z.infer<typeof starlightOrbsSchema>;

const FRAGMENT_SHADER = /* glsl */ `
${COMMON_FRAGMENT_HEADER}

uniform vec2 uResolution;
uniform float uFrame;
uniform float uTheta;
uniform float uCosTheta;
uniform float uSinTheta;
uniform float uOrbCount;
uniform float uHaloSoftness;
uniform float uWarmRays;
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

  // Serene candlelit dusk backdrop
  float centerAura = exp(-length(p) * 1.45);
  vec3 accum = mix(colBg, colSurface, centerAura * 0.72);

  // Optional volumetric diagonal starlight beams (differentiates M24 from M07 bokeh)
  if (uWarmRays > 0.5) {
    vec2 rayOrigin = vec2(0.0, 0.62);
    vec2 dp = p - rayOrigin;
    float rayAng = atan(dp.y, dp.x);
    float rayWave = pow(max(0.0, 0.5 + 0.5 * sin(rayAng * 9.0 + uTheta * 0.5 + snoise3(vec3(rayAng * 2.0, uCosTheta * 0.3, uSinTheta * 0.3)))), 3.0);
    float rayReach = exp(-length(dp) * 1.35);
    accum += mix(colAccent, colHighlight, 0.45) * rayWave * rayReach * 0.32;
  }

  float spanX = max(aspect, 1.0) * 0.52;
  float spanY = max(1.0 / max(aspect, 0.001), 1.0) * 0.48;
  vec3 keyLight = normalize(vec3(0.35, 0.55, 0.76));

  // Floating 3D-shaded candlelight spheres with luminous aura halos
  const int MAX_ORBS = 24;
  for (int i = 0; i < MAX_ORBS; i++) {
    if (float(i) >= uOrbCount) {
      break;
    }

    float fi = float(i);
    vec3 hs = hash31(fi * 5.29 + 1.9);
    float depth = fract(fi * 0.6180339);
    float radius = mix(0.022, 0.075, pow(depth, 1.4));
    float phase = hs.z * TAU;

    vec2 basePos = vec2((hs.x - 0.5) * 2.0 * spanX, (hs.y - 0.5) * 2.0 * spanY);
    vec2 sway = vec2(
      cos(uTheta + phase) * 0.025,
      sin(uTheta * 2.0 + phase) * 0.032
    );
    vec2 rel = p - (basePos + sway);
    float dist = length(rel);

    // Warm surrounding candlelight aura halo
    float auraRadius = radius * (2.2 + uHaloSoftness * 1.8);
    float aura = exp(-dist / max(auraRadius, 0.01)) * (0.28 + 0.14 * sin(uTheta * 2.0 + phase));
    accum += mix(colAccent, colSecondary, hs.x) * aura * 0.62;

    // 3D lit translucent sphere ornament body
    if (dist < radius) {
      vec2 normXY = rel / radius;
      float zSurf = sqrt(max(0.0, 1.0 - dot(normXY, normXY)));
      vec3 sphereNorm = normalize(vec3(normXY, zSurf));
      float diff = clamp(dot(sphereNorm, keyLight), 0.0, 1.0);
      float fresnel = pow(1.0 - zSurf, 2.2);
      float spec = pow(max(dot(sphereNorm, normalize(keyLight + vec3(0.0, 0.0, 1.0))), 0.0), 18.0);

      vec3 sphereCol = mix(colPrimary, colAccent, 0.38 + diff * 0.62);
      sphereCol += colHighlight * (fresnel * 0.45 + spec * 0.85);
      float edgeAA = smoothstep(radius, radius * 0.88, dist);
      accum = mix(accum, sphereCol, edgeAA * 0.88);
    }
  }

  vec3 toneMapped = accum / (vec3(1.0) + accum * 0.24);

  gl_FragColor = vec4(
    finalizeColorWithGrain(toneMapped, vUv, uResolution, uFrame, 0.012),
    1.0
  );
}
`;

export const StarlightOrbsMaster: React.FC<StarlightOrbsProps> = ({
  theme,
  orbCount,
  haloSoftness,
  warmRays,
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
        uOrbCount: orbCount,
        uHaloSoftness: haloSoftness,
        uWarmRays: warmRays ? 1 : 0,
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

