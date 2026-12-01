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

export const goldTunnelSchema = masterCompositionSchema.extend({
  ringShape: z.enum(['arch', 'octagon', 'hexagon']).default('arch'),
  tunnelSpeed: z.number().int().min(1).max(4).default(1),
  ringCount: z.number().int().min(8).max(28).default(18),
});

export type GoldTunnelProps = z.infer<typeof goldTunnelSchema>;

const FRAGMENT_SHADER = /* glsl */ `
${COMMON_FRAGMENT_HEADER}

uniform vec2 uResolution;
uniform float uFrame;
uniform float uProgress;
uniform float uTheta;
uniform float uCosTheta;
uniform float uSinTheta;
uniform float uRingShapeMode;
uniform float uTunnelSpeed;
uniform float uRingCount;
uniform vec3 uColorBg;
uniform vec3 uColorSurface;
uniform vec3 uColorPrimary;
uniform vec3 uColorSecondary;
uniform vec3 uColorAccent;
uniform vec3 uColorHighlight;

float sdHexagon(vec2 p, float r) {
  const vec3 k = vec3(-0.866025404, 0.5, 0.577350269);
  p = abs(p);
  p -= 2.0 * min(dot(k.xy, p), 0.0) * k.xy;
  p -= vec2(clamp(p.x, -k.z * r, k.z * r), r);
  return length(p) * sign(p.y);
}

float sdOctagon(vec2 p, float r) {
  const vec3 k = vec3(-0.9238795325, 0.3826834323, 0.4142135623);
  p = abs(p);
  p -= 2.0 * min(dot(vec2(k.x, k.y), p), 0.0) * vec2(k.x, k.y);
  p -= 2.0 * min(dot(vec2(-k.x, k.y), p), 0.0) * vec2(-k.x, k.y);
  p -= vec2(clamp(p.x, -k.z * r, k.z * r), r);
  return length(p) * sign(p.y);
}

float sdArchOutline(vec2 p, float r) {
  float halfW = r * 0.72;
  float archY = r * 0.10;
  float bottomY = -r * 0.78;
  if (p.y >= archY) {
    return length(p - vec2(0.0, archY)) - halfW;
  }
  if (abs(p.x) < halfW && p.y > bottomY) {
    return -min(halfW - abs(p.x), p.y - bottomY);
  }
  return length(max(vec2(abs(p.x) - halfW, bottomY - p.y), 0.0));
}

float getPortalDistance(vec2 p, float r) {
  if (uRingShapeMode < 0.5) {
    return sdArchOutline(p, r);
  }
  if (uRingShapeMode < 1.5) {
    return sdOctagon(p, r);
  }
  return sdHexagon(p, r);
}

void main() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = getAspectUv(vUv, aspect);

  vec3 colBg = oklchToLinearSrgb(uColorBg);
  vec3 colSurface = oklchToLinearSrgb(uColorSurface);
  vec3 colPrimary = oklchToLinearSrgb(uColorPrimary);
  vec3 colAccent = oklchToLinearSrgb(uColorAccent);
  vec3 colHighlight = oklchToLinearSrgb(uColorHighlight);

  // Subtle seamless tunnel camera orbit sway
  vec2 camCenter = vec2(uCosTheta * 0.025, uSinTheta * 0.018);
  vec2 tp = p - camCenter;

  float radialCore = exp(-length(tp) * 3.8);
  vec3 accum = mix(colBg, colSurface, 0.35 * (1.0 - smoothstep(0.0, 1.0, length(tp))))
    + colAccent * radialCore * 0.42;

  const int MAX_RINGS = 28;
  for (int i = 0; i < MAX_RINGS; i++) {
    if (float(i) >= uRingCount) {
      break;
    }

    float fi = float(i);
    float z = fract(fi / max(uRingCount, 1.0) + uProgress * uTunnelSpeed);
    float perspScale = 0.055 + pow(z, 2.35) * 1.45;
    float depthFade = smoothstep(0.0, 0.16, z) * smoothstep(1.0, 0.78, z);

    float rotBias = uRingShapeMode < 0.5 ? 0.0 : sin(uTheta + z * 3.14159) * 0.08;
    vec2 rp = rotate2d(rotBias) * tp;
    float sdf = abs(getPortalDistance(rp, perspScale));

    float lineWidth = mix(0.004, 0.018, z);
    float coreGlow = exp(-sdf / lineWidth);
    float bloomHalo = exp(-sdf / (lineWidth * 4.5)) * 0.38;

    vec3 ringTint = mix(colPrimary, colAccent, smoothstep(0.15, 0.85, z));
    ringTint = mix(ringTint, colHighlight, clamp(coreGlow * 0.75, 0.0, 1.0));

    accum += ringTint * (coreGlow + bloomHalo) * depthFade * 0.68;
  }

  vec3 toneMapped = accum / (vec3(1.0) + accum * 0.28);

  gl_FragColor = vec4(
    finalizeColorWithGrain(toneMapped, vUv, uResolution, uFrame, 0.012),
    1.0
  );
}
`;

export const GoldTunnelMaster: React.FC<GoldTunnelProps> = ({
  theme,
  ringShape,
  tunnelSpeed,
  ringCount,
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const { progress, theta, cosTheta, sinTheta } = getCircularPhase(
    frame,
    durationInFrames
  );
  const palette = THEMES[theme];
  const ringShapeMode = ringShape === 'arch' ? 0 : ringShape === 'octagon' ? 1 : 2;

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
        uRingShapeMode: ringShapeMode,
        uTunnelSpeed: tunnelSpeed,
        uRingCount: ringCount,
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
