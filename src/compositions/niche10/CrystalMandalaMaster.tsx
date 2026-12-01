import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { masterCompositionSchema } from '../../config/masterRegistry';
import { THEMES } from '../../config/themes';
import { oklchToHex, oklchToRgba } from '../../utils/colorMath';
import { getCircularPhase } from '../../utils/loopMath';
import { createSeededRandom } from '../../utils/noiseAndRandom';

export const crystalMandalaSchema = masterCompositionSchema.extend({
  symmetryFold: z.enum(['8', '12', '16']).default('12'),
  prismStyle: z
    .enum(['frostPrism', 'goldFiligree', 'crimsonCathedral'])
    .default('frostPrism'),
  ringLayers: z.number().int().min(3).max(6).default(4),
  glowIntensity: z.number().min(0.6).max(1.4).default(1.05),
});

export type CrystalMandalaProps = z.infer<typeof crystalMandalaSchema>;

export const CrystalMandalaMaster: React.FC<CrystalMandalaProps> = ({
  theme,
  symmetryFold,
  prismStyle,
  ringLayers,
  glowIntensity,
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const palette = THEMES[theme];
  const minDim = Math.min(width, height);
  const { progress, theta } = getCircularPhase(frame, durationInFrames);

  const goldDark = oklchToHex({
    l: palette.oklch.secondary.l * 0.54,
    c: palette.oklch.secondary.c * 0.92,
    h: palette.oklch.secondary.h,
  });
  const goldMid = palette.hex.secondary;
  const goldLight = palette.hex.highlight;

  const crystalMain =
    prismStyle === 'frostPrism'
      ? '#cceaff'
      : prismStyle === 'crimsonCathedral'
        ? '#ffd3c4'
        : goldLight;
  const crystalAccent =
    prismStyle === 'frostPrism'
      ? '#62b4f2'
      : prismStyle === 'crimsonCathedral'
        ? '#d93242'
        : goldMid;
  const crystalDeep =
    prismStyle === 'frostPrism'
      ? '#1d4d80'
      : prismStyle === 'crimsonCathedral'
        ? '#6b0f1b'
        : goldDark;

  const fold = Number(symmetryFold);
  const sectorStep = 360 / fold;
  const cx = width * 0.5;
  const cy = height * 0.5;
  const maxR = minDim * 0.42;

  const dust = useMemo(() => {
    const rng = createSeededRandom(3201);
    return Array.from({ length: 44 }, () => ({
      x: rng(),
      y: rng(),
      r: 0.0012 + rng() * 0.0024,
      speed: rng() > 0.65 ? 2 : 1,
      phase: rng() * Math.PI * 2,
      alpha: 0.22 + rng() * 0.42,
    }));
  }, []);

  const ringIndices = useMemo(
    () => Array.from({ length: ringLayers }, (_, idx) => idx),
    [ringLayers]
  );

  const sectors = useMemo(
    () => Array.from({ length: fold }, (_, idx) => idx * sectorStep),
    [fold, sectorStep]
  );

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse at 50% 50%, ${oklchToRgba(palette.oklch.surface, 1)} 0%, ${oklchToRgba(palette.oklch.background, 1)} 84%)`,
      }}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ display: 'block', width: '100%', height: '100%' }}
      >
        <defs>
          <radialGradient id="m32-core-bloom" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity={0.85 * glowIntensity} />
            <stop offset="35%" stopColor={crystalMain} stopOpacity={0.35 * glowIntensity} />
            <stop offset="72%" stopColor={crystalAccent} stopOpacity={0.1 * glowIntensity} />
            <stop offset="100%" stopColor={crystalAccent} stopOpacity={0} />
          </radialGradient>

          <linearGradient id="m32-petal-lit" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity={0.88} />
            <stop offset="55%" stopColor={crystalMain} stopOpacity={0.62} />
            <stop offset="100%" stopColor={crystalAccent} stopOpacity={0.42} />
          </linearGradient>

          <linearGradient id="m32-petal-deep" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={crystalAccent} stopOpacity={0.68} />
            <stop offset="100%" stopColor={crystalDeep} stopOpacity={0.55} />
          </linearGradient>
        </defs>

        {/* Ambient sparkling dust */}
        {dust.map((d, idx) => {
          const yNorm = (d.y + progress * d.speed * 0.5) % 1;
          return (
            <circle
              key={`md-${idx}`}
              cx={d.x * width + Math.sin(theta + d.phase) * minDim * 0.008}
              cy={yNorm * height}
              r={d.r * minDim}
              fill={idx % 3 === 0 ? crystalMain : '#ffffff'}
              opacity={d.alpha * (0.65 + 0.35 * Math.sin(theta * 2 + d.phase))}
            />
          );
        })}

        {/* Central radial prism bloom */}
        <circle
          cx={cx}
          cy={cy}
          r={maxR * (1.15 + 0.08 * Math.sin(theta * 2))}
          fill="url(#m32-core-bloom)"
        />

        {/* Counter-rotating crystal mandala tiers (exact sectorStep rotation => seamless loop) */}
        {ringIndices.map((ringIdx) => {
          const dir = ringIdx % 2 === 0 ? 1 : -1;
          const spinDeg = dir * progress * sectorStep;
          const rStart = maxR * ((ringIdx + 0.25) / (ringLayers + 0.35));
          const rPeak = maxR * ((ringIdx + 1.15) / (ringLayers + 0.25));
          const halfSpreadRad = ((sectorStep * 0.42) * Math.PI) / 180;
          const rMid = (rStart + rPeak) * 0.52;
          const wingX = Math.sin(halfSpreadRad) * rMid;
          const wingY = -Math.cos(halfSpreadRad) * rMid;

          return (
            <g
              key={`rg-${ringIdx}`}
              transform={`translate(${cx} ${cy}) rotate(${spinDeg})`}
            >
              {/* Delicate filigree circle track */}
              <circle
                cx={0}
                cy={0}
                r={rMid}
                fill="none"
                stroke={crystalMain}
                strokeOpacity={0.28}
                strokeWidth={Math.max(1.2, minDim * 0.0018)}
              />

              {/* Fold-symmetric faceted diamond petals */}
              {sectors.map((deg, sIdx) => (
                <g key={`sc-${sIdx}`} transform={`rotate(${deg})`}>
                  {/* Left lit facet */}
                  <polygon
                    points={`0,${-rStart} ${-wingX},${wingY} 0,${-rPeak}`}
                    fill="url(#m32-petal-lit)"
                    stroke={crystalMain}
                    strokeOpacity={0.55}
                    strokeWidth={Math.max(1, minDim * 0.0015)}
                    strokeLinejoin="round"
                  />
                  {/* Right shaded facet */}
                  <polygon
                    points={`0,${-rStart} ${wingX},${wingY} 0,${-rPeak}`}
                    fill="url(#m32-petal-deep)"
                    stroke={crystalMain}
                    strokeOpacity={0.45}
                    strokeWidth={Math.max(1, minDim * 0.0015)}
                    strokeLinejoin="round"
                  />
                  {/* Glowing jewel tip */}
                  <circle
                    cx={0}
                    cy={-rPeak}
                    r={minDim * 0.0042}
                    fill="#ffffff"
                    opacity={0.7 + 0.3 * Math.sin(theta * 2 + ringIdx)}
                  />
                </g>
              ))}
            </g>
          );
        })}

        {/* Sacred crystal center core */}
        <circle
          cx={cx}
          cy={cy}
          r={maxR * 0.095}
          fill="url(#m32-petal-lit)"
          stroke="#ffffff"
          strokeOpacity={0.72}
          strokeWidth={Math.max(1.8, minDim * 0.0024)}
        />
        <circle
          cx={cx}
          cy={cy}
          r={maxR * 0.036 * (0.9 + 0.14 * Math.sin(theta * 2))}
          fill="#ffffff"
          opacity={0.95}
        />
      </svg>
    </AbsoluteFill>
  );
};

