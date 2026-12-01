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

export const fireworksGoldSchema = masterCompositionSchema.extend({
  burstCount: z.number().int().min(3).max(12).default(6),
  trailLength: z.number().min(0.2).max(1.0).default(0.75),
  sparkDensity: z.number().int().min(60).max(240).default(140),
});

export type FireworksGoldProps = z.infer<typeof fireworksGoldSchema>;

const FRAGMENT_SHADER = /* glsl */ `
${COMMON_FRAGMENT_HEADER}

uniform vec2 uResolution;
uniform float uFrame;
uniform float uProgress;
uniform float uBurstCount;
uniform float uTrailLength;
uniform float uSparkDensity;
uniform vec3 uColorBg;
uniform vec3 uColorSurface;
uniform vec3 uColorPrimary;
uniform vec3 uColorSecondary;
uniform vec3 uColorAccent;
uniform vec3 uColorHighlight;

const float TAU = 6.28318530718;

float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}

vec2 hash21(float p) {
  vec3 p3 = fract(vec3(p) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

vec3 renderFireworkBurst(
  vec2 uv,
  float aspect,
  float burstIndex,
  float phaseOffset,
  vec3 colCore,
  vec3 colSecondary,
  vec3 colMid,
  vec3 colOuter
) {
  float rawCycle = uProgress * 2.0 + phaseOffset;
  float cycleTime = fract(rawCycle);
  float loopIndex = mod(floor(rawCycle), 2.0);
  vec2 seed = hash21(burstIndex * 17.3 + loopIndex * 5.7);

  vec2 center = vec2(
    (seed.x - 0.5) * min(aspect, 1.35) * 0.65,
    0.04 + (seed.y - 0.5) * 0.36
  );

  vec3 accum = vec3(0.0);

  // Phase 1: Rising rocket streak before detonation
  if (cycleTime < 0.24) {
    float launchT = clamp(cycleTime / 0.20, 0.0, 1.0);
    float easedLaunch = 1.0 - pow(1.0 - launchT, 3.0);
    vec2 rocketPos = mix(vec2(center.x, -0.58), center, easedLaunch);
    float dRocket = length(uv - rocketPos);
    float tailMask = smoothstep(0.022, 0.0, abs(uv.x - rocketPos.x))
      * smoothstep(rocketPos.y - 0.14, rocketPos.y, uv.y)
      * smoothstep(rocketPos.y + 0.015, rocketPos.y - 0.005, uv.y);
    float fadeRocket = 1.0 - smoothstep(0.18, 0.24, cycleTime);
    accum += colCore * (exp(-dRocket * 85.0) * 0.95 + tailMask * 0.22) * fadeRocket;
  }

  // Phase 2: Radial explosion with parabolic gravity droop & golden trails
  if (cycleTime >= 0.18) {
    float bt = clamp((cycleTime - 0.18) / 0.80, 0.0, 1.0);
    float envelope = smoothstep(0.0, 0.06, bt) * (1.0 - smoothstep(0.45, 0.98, bt));

    // Core detonation flash
    float flashD = length(uv - center);
    float flash = exp(-flashD * 14.0) * smoothstep(0.28, 0.0, bt) * 1.4;
    accum += colCore * flash;

    float maxRadius = 0.24 + 0.16 * hash11(burstIndex * 3.1 + 1.0);
    float radiusNow = maxRadius * (1.0 - pow(1.0 - bt, 2.6));
    float gravityDrop = 0.14 * bt * bt;

    vec2 delta = uv - center;
    delta.y += gravityDrop;

    float dist = length(delta);
    float ang = atan(delta.y, delta.x);
    float sectorSize = TAU / max(uSparkDensity, 32.0);
    float sectorIndex = floor((ang + 3.14159265) / sectorSize);
    float sectorCenterAng = (sectorIndex + 0.5) * sectorSize - 3.14159265;
    float angDiff = abs(ang - sectorCenterAng) * max(dist, 0.02);

    float raySeedA = hash11(sectorIndex * 1.37 + burstIndex * 19.1);
    float raySeedB = hash11(sectorIndex * 2.91 + burstIndex * 7.3);

    float raySpeed = 0.55 + 0.45 * raySeedA;
    float headR = radiusNow * raySpeed;
    float tailSpan = max(0.02, headR * uTrailLength * 0.65);

    // Spark head + luminous tapered trail
    float headGlow = exp(-abs(dist - headR) * 160.0) * exp(-angDiff * 180.0);
    float trailMask = smoothstep(headR - tailSpan, headR, dist) * step(dist, headR + 0.008);
    float trailFade = pow(clamp((dist - (headR - tailSpan)) / tailSpan, 0.0, 1.0), 1.8);
    float raySharpness = exp(-angDiff * 240.0);

    float twinkle = 0.55 + 0.45 * sin(bt * 28.0 + raySeedB * 40.0);
    float sparkIntensity = (headGlow * 1.35 + trailMask * trailFade * raySharpness * 0.72)
      * envelope * (0.6 + 0.4 * twinkle);

    vec3 rayColor = mix(colMid, colOuter, clamp(dist / max(maxRadius, 0.01), 0.0, 1.0));
    accum += mix(rayColor, colCore, clamp(headGlow * 1.2, 0.0, 1.0)) * sparkIntensity;

    // Secondary inner ring burst
    float innerHead = headR * 0.58;
    float innerGlow = exp(-abs(dist - innerHead) * 130.0) * exp(-angDiff * 150.0) * envelope * 0.65;
    accum += colSecondary * innerGlow;
  }

  return accum;
}

void main() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = getAspectUv(vUv, aspect);

  // Night sky OKLCH gradient backdrop
  float radialBg = clamp(length(p * vec2(0.85, 1.1)), 0.0, 1.0);
  vec3 bgLinear = mixOklchLinear(uColorSurface, uColorBg, smoothstep(0.0, 1.0, radialBg));

  // Seamless twinkling jittered stars across background sky (non-negative brightness)
  vec2 starGrid = floor(p * 28.0);
  vec2 starLocal = fract(p * 28.0) - 0.5;
  float starRand = hash12(starGrid);
  if (starRand > 0.90) {
    vec2 starJitter = (hash21(starGrid.x * 19.7 + starGrid.y * 47.3) - 0.5) * 0.7;
    float starTwinkle = max(0.0, 0.4 + 0.6 * sin(uProgress * TAU * 3.0 + starRand * 62.83));
    float starDot = smoothstep(0.11, 0.015, length(starLocal - starJitter));
    bgLinear += oklchToLinearSrgb(uColorHighlight) * starDot * starTwinkle * 0.3;
  }

  vec3 colCore = oklchToLinearSrgb(uColorHighlight);
  vec3 colSecondary = oklchToLinearSrgb(uColorSecondary);
  vec3 colMid = oklchToLinearSrgb(uColorAccent);
  vec3 colOuter = oklchToLinearSrgb(uColorPrimary);

  vec3 fireworkLight = vec3(0.0);
  const int MAX_BURSTS = 10;
  for (int i = 0; i < MAX_BURSTS; i++) {
    if (float(i) >= uBurstCount) {
      break;
    }
    float phaseOffset = float(i) / max(uBurstCount, 1.0);
    fireworkLight += renderFireworkBurst(
      p,
      aspect,
      float(i),
      phaseOffset,
      colCore,
      colSecondary,
      colMid,
      colOuter
    );
  }

  // Soft tone compression preserves glowing spark highlights without clipping
  vec3 combined = bgLinear + fireworkLight;
  vec3 toneMapped = combined / (vec3(1.0) + combined * 0.32);

  gl_FragColor = vec4(
    finalizeColorWithGrain(toneMapped, vUv, uResolution, uFrame, 0.012),
    1.0
  );
}
`;

export const FireworksGoldMaster: React.FC<FireworksGoldProps> = ({
  theme,
  burstCount,
  trailLength,
  sparkDensity,
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const { progress } = getCircularPhase(frame, durationInFrames);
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
        uBurstCount: burstCount,
        uTrailLength: trailLength,
        uSparkDensity: sparkDensity,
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
