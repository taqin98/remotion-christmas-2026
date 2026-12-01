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

export const frostedGlassSchema = masterCompositionSchema.extend({
  fluteDensity: z.number().min(6).max(48).default(20),
  blurRadius: z.number().min(0.1).max(1.0).default(0.7),
  dispersion: z.number().min(0).max(0.02).default(0.004),
});

export type FrostedGlassProps = z.infer<typeof frostedGlassSchema>;

const FRAGMENT_SHADER = /* glsl */ `
${COMMON_FRAGMENT_HEADER}

uniform vec2 uResolution;
uniform float uFrame;
uniform float uCosTheta;
uniform float uSinTheta;
uniform float uFluteDensity;
uniform float uBlurRadius;
uniform float uDispersion;
uniform vec3 uColorBg;
uniform vec3 uColorSurface;
uniform vec3 uColorPrimary;
uniform vec3 uColorSecondary;
uniform vec3 uColorAccent;
uniform vec3 uColorHighlight;

vec3 sampleHolidayLightField(vec2 p) {
  vec2 flow = vec2(uCosTheta * 0.45, uSinTheta * 0.45);
  float nA = snoise3(vec3(p * 1.15, 0.8) + vec3(flow, 0.0));
  float nB = snoise3(vec3(p * 1.9 + vec2(nA * 0.4), 2.3) - vec3(flow.yx, 0.0));
  float band = 0.5 + 0.5 * sin(p.x * 2.4 + p.y * 1.6 + nB * 2.2);
  float mixT = clamp(0.28 + 0.42 * nA + 0.30 * band, 0.0, 1.0);

  vec3 base = mixOklchPalette4(uColorBg, uColorPrimary, uColorSecondary, uColorAccent, mixT);
  float hotSpot = exp(-length(p - vec2(uCosTheta * 0.22, uSinTheta * 0.18)) * 1.9);
  return mix(base, oklchToLinearSrgb(uColorHighlight), hotSpot * 0.32);
}

void main() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = getAspectUv(vUv, aspect);

  // Subtle architectural tilt + vertical glass flutes
  vec2 glassUv = rotate2d(0.045) * p;
  float fluteCoord = glassUv.x * uFluteDensity;
  float ribFrac = fract(fluteCoord) - 0.5;
  float lensProfile = sin(ribFrac * 6.2831853);

  // Micro-frost surface diffusion & cylindrical lens refraction
  float frostGrain = (hash12(floor(vUv * uResolution * 0.45)) - 0.5) * 0.018 * uBlurRadius;
  float frostWave = snoise3(vec3(glassUv * 18.0, 1.7)) * 0.009 * uBlurRadius;
  vec2 refractOffset = vec2(lensProfile * 0.038 + frostGrain + frostWave, frostGrain * 0.7);
  vec2 refractedP = p + refractOffset;

  // RGB chromatic dispersion across glass reed edges
  vec2 dispShift = vec2(uDispersion * (1.0 + abs(lensProfile) * 2.2), uDispersion * 0.35);
  float chR = sampleHolidayLightField(refractedP + dispShift).r;
  float chG = sampleHolidayLightField(refractedP).g;
  float chB = sampleHolidayLightField(refractedP - dispShift).b;
  vec3 refractedColor = vec3(chR, chG, chB);

  // Frosted surface glaze + crisp flute rim specular
  vec3 frostTint = mixOklchLinear(uColorSurface, uColorHighlight, 0.38);
  vec3 frostedMix = mix(refractedColor, frostTint, 0.14 * uBlurRadius);

  float rimSpecular = smoothstep(0.41, 0.495, abs(ribFrac));
  vec3 specColor = oklchToLinearSrgb(uColorHighlight);
  vec3 finalLinear = frostedMix + specColor * rimSpecular * (0.22 - 0.08 * uBlurRadius);

  gl_FragColor = vec4(
    finalizeColorWithGrain(finalLinear, vUv, uResolution, uFrame, 0.013),
    1.0
  );
}
`;

export const FrostedGlassMaster: React.FC<FrostedGlassProps> = ({
  theme,
  fluteDensity,
  blurRadius,
  dispersion,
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
        uFluteDensity: fluteDensity,
        uBlurRadius: blurRadius,
        uDispersion: dispersion,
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

