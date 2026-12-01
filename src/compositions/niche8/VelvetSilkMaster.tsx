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

export const velvetSilkSchema = masterCompositionSchema.extend({
  foldCount: z.number().min(1).max(6).default(2.5),
  sheenIntensity: z.number().min(0.1).max(1.0).default(0.6),
  drapeAngle: z.number().min(-45).max(45).default(18),
});

export type VelvetSilkProps = z.infer<typeof velvetSilkSchema>;

const FRAGMENT_SHADER = /* glsl */ `
${COMMON_FRAGMENT_HEADER}

uniform vec2 uResolution;
uniform float uFrame;
uniform float uTheta;
uniform float uCosTheta;
uniform float uSinTheta;
uniform float uFoldCount;
uniform float uSheenIntensity;
uniform float uDrapeAngleRad;
uniform vec3 uColorBg;
uniform vec3 uColorSurface;
uniform vec3 uColorPrimary;
uniform vec3 uColorSecondary;
uniform vec3 uColorAccent;
uniform vec3 uColorHighlight;

float sampleSilkHeight(vec2 sp) {
  float n1 = snoise3(vec3(sp * 0.9, 0.8) + vec3(uCosTheta * 0.4, uSinTheta * 0.4, 0.0));
  float n2 = snoise3(vec3(sp * 1.7 + vec2(n1 * 0.35), 2.4) - vec3(uSinTheta * 0.3, uCosTheta * 0.3, 0.0));
  float foldPhase = sp.x * uFoldCount * 3.14159 + sp.y * 1.4 + n1 * 1.65 + sin(uTheta + sp.y * 2.0) * 0.45;
  float primaryFold = sin(foldPhase) * 0.55;
  float secondaryFold = sin(foldPhase * 1.9 + n2 * 1.2) * 0.22;
  return primaryFold + secondaryFold + n2 * 0.25;
}

void main() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = getAspectUv(vUv, aspect);
  vec2 sp = rotate2d(uDrapeAngleRad) * p;

  // Finite-difference fabric normal for rich velvet shading
  float eps = 0.008;
  float hC = sampleSilkHeight(sp);
  float hX = sampleSilkHeight(sp + vec2(eps, 0.0));
  float hY = sampleSilkHeight(sp + vec2(0.0, eps));
  vec3 normal = normalize(vec3((hC - hX) / eps, (hC - hY) / eps, 2.8));

  vec3 viewDir = normalize(vec3(0.0, 0.0, 1.0));
  vec3 keyLight = normalize(vec3(0.42 + uCosTheta * 0.14, 0.55 + uSinTheta * 0.1, 0.72));
  vec3 halfVec = normalize(keyLight + viewDir);

  float diffuse = clamp(dot(normal, keyLight), 0.0, 1.0);
  float grazing = pow(1.0 - max(dot(normal, viewDir), 0.0), 2.2);
  float softSpec = pow(max(dot(normal, halfVec), 0.0), 10.0);

  vec3 colBg = oklchToLinearSrgb(uColorBg);
  vec3 colSurface = oklchToLinearSrgb(uColorSurface);
  vec3 colPrimary = oklchToLinearSrgb(uColorPrimary);
  vec3 colAccent = oklchToLinearSrgb(uColorAccent);
  vec3 colHighlight = oklchToLinearSrgb(uColorHighlight);

  // Velvet tone shifts deeply in shadow valleys and glows softly along grazing ridges
  vec3 baseCloth = mix(colBg, colSurface, smoothstep(-0.6, 0.6, hC));
  baseCloth = mix(baseCloth, colPrimary, pow(diffuse, 1.3) * 0.78);

  vec3 velvetSheen = mix(colAccent, colHighlight, 0.35) * (grazing * 0.7 + softSpec * 0.45) * uSheenIntensity;
  vec3 linearRgb = baseCloth + velvetSheen;
  vec3 toneMapped = linearRgb / (vec3(1.0) + linearRgb * 0.18);

  gl_FragColor = vec4(
    finalizeColorWithGrain(toneMapped, vUv, uResolution, uFrame, 0.014),
    1.0
  );
}
`;

export const VelvetSilkMaster: React.FC<VelvetSilkProps> = ({
  theme,
  foldCount,
  sheenIntensity,
  drapeAngle,
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const { theta, cosTheta, sinTheta } = getCircularPhase(frame, durationInFrames);
  const palette = THEMES[theme];
  const drapeAngleRad = (drapeAngle * Math.PI) / 180;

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
        uFoldCount: foldCount,
        uSheenIntensity: sheenIntensity,
        uDrapeAngleRad: drapeAngleRad,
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

