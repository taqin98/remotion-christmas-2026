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

export const auroraSnowSchema = masterCompositionSchema.extend({
  curtainCount: z.number().int().min(2).max(6).default(3),
  snowDensity: z.number().int().min(15).max(120).default(65),
  waveSpeed: z.number().int().min(1).max(3).default(1),
});

export type AuroraSnowProps = z.infer<typeof auroraSnowSchema>;

const FRAGMENT_SHADER = /* glsl */ `
${COMMON_FRAGMENT_HEADER}

uniform vec2 uResolution;
uniform float uFrame;
uniform float uProgress;
uniform float uTheta;
uniform float uCosTheta;
uniform float uSinTheta;
uniform float uCurtainCount;
uniform float uSnowDensity;
uniform float uWaveSpeed;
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

void main() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = getAspectUv(vUv, aspect);

  vec3 colBg = oklchToLinearSrgb(uColorBg);
  vec3 colSurface = oklchToLinearSrgb(uColorSurface);
  vec3 colPrimary = oklchToLinearSrgb(uColorPrimary);
  vec3 colSecondary = oklchToLinearSrgb(uColorSecondary);
  vec3 colAccent = oklchToLinearSrgb(uColorAccent);
  vec3 colHighlight = oklchToLinearSrgb(uColorHighlight);

  // Night sky gradient with snowy alpine horizon mist
  vec3 sky = mix(colBg, colSurface, smoothstep(-0.5, 0.48, p.y));
  float mist = exp(-abs(p.y + 0.42) * 5.2);
  sky = mix(sky, mix(colSurface, colSecondary, 0.25), mist * 0.45);

  // Jittered non-negative twilight stars
  vec2 starCell = floor(p * 26.0);
  vec2 starLocal = fract(p * 26.0) - 0.5;
  float starChance = hash12(starCell);
  if (starChance > 0.90) {
    vec2 jitter = (hash21(starCell.x * 23.1 + starCell.y * 59.7) - 0.5) * 0.68;
    float starTwinkle = 0.35 + 0.65 * (0.5 + 0.5 * sin(uTheta * 2.0 + starChance * TAU * 4.0));
    float starDot = smoothstep(0.095, 0.015, length(starLocal - jitter));
    sky += colHighlight * starDot * starTwinkle * 0.32 * smoothstep(-0.2, 0.35, p.y);
  }

  // Flowing multi-curtain northern lights aurora ribbons
  vec3 auroraLight = vec3(0.0);
  const int MAX_CURTAINS = 6;
  for (int i = 0; i < MAX_CURTAINS; i++) {
    if (float(i) >= uCurtainCount) {
      break;
    }

    float fi = float(i);
    float phase = fi * 1.6;
    float baseY = -0.02 + fi * 0.085;
    float wavePhase = uTheta * uWaveSpeed + phase;

    float foldX = p.x * (1.8 + fi * 0.35) + sin(p.y * 1.4 + wavePhase) * 0.35;
    float ribbonCurve = baseY
      + sin(foldX + cos(wavePhase) * 0.8) * 0.11
      + snoise3(vec3(p.x * 1.3, fi * 2.1, 0.5) + vec3(cos(wavePhase) * 0.4, sin(wavePhase) * 0.4, 0.0)) * 0.09;

    float dY = p.y - ribbonCurve;
    // Vertical aurora shimmer rays fading smoothly upward from the bright lower curtain edge
    float lowerEdge = smoothstep(-0.04, 0.015, dY);
    float upperRayFade = exp(-max(dY, 0.0) * 4.2) * step(-0.04, dY);
    float verticalRays = 0.58 + 0.42 * sin(p.x * 18.0 + snoise3(vec3(p.x * 4.0, fi, sin(wavePhase))) * 3.0 + wavePhase);

    vec3 curtainColor = mix(
      colSecondary,
      mix(colAccent, colPrimary, 0.45),
      clamp(dY * 2.6 + fi * 0.22, 0.0, 1.0)
    );
    auroraLight += curtainColor * lowerEdge * upperRayFade * verticalRays * 0.58;
  }

  // Gentle winter snow particles falling across seamless integer vertical cycles
  vec3 snowLight = vec3(0.0);
  const int MAX_SNOW = 80;
  float spanX = max(aspect, 1.0) * 0.58;
  float spanY = max(1.0 / max(aspect, 0.001), 1.0) * 0.58;
  for (int i = 0; i < MAX_SNOW; i++) {
    if (float(i) >= uSnowDensity) {
      break;
    }
    float fi = float(i);
    vec2 h = hash21(fi * 5.73 + 2.1);
    float cycles = mod(fi, 3.0) < 0.5 ? 1.0 : 2.0;
    float ny = fract(h.y - uProgress * cycles);
    float sway = sin(uTheta * 2.0 + h.x * TAU) * 0.025;
    vec2 sPos = vec2((h.x - 0.5) * 2.0 * spanX + sway, (ny - 0.5) * 2.0 * spanY);
    float radius = mix(0.003, 0.009, fract(fi * 0.618));
    float dSnow = length(p - sPos);
    snowLight += colHighlight * smoothstep(radius, radius * 0.15, dSnow) * 0.55;
  }

  vec3 combined = sky + auroraLight + snowLight;
  vec3 toneMapped = combined / (vec3(1.0) + combined * 0.25);

  gl_FragColor = vec4(
    finalizeColorWithGrain(toneMapped, vUv, uResolution, uFrame, 0.012),
    1.0
  );
}
`;

export const AuroraSnowMaster: React.FC<AuroraSnowProps> = ({
  theme,
  curtainCount,
  snowDensity,
  waveSpeed,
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
        uCurtainCount: curtainCount,
        uSnowDensity: snowDensity,
        uWaveSpeed: waveSpeed,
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

