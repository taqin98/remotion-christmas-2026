import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { masterCompositionSchema } from '../../config/masterRegistry';
import { THEMES } from '../../config/themes';
import { mixOklch, oklchToRgba } from '../../utils/colorMath';
import { getCircularPhase } from '../../utils/loopMath';
import { createSeededRandom } from '../../utils/noiseAndRandom';
import { FlakeVariant, Snowflake } from './decor';

export const hangingSnowflakesSchema = masterCompositionSchema.extend({
  strandCount: z.number().int().min(4).max(14).default(8),
  flakeStyle: z.enum(['simple', 'bold', 'lace', 'mixed']).default('mixed'),
  snowDensity: z.number().int().min(60).max(320).default(180),
  swingAmount: z.number().min(0.3).max(1.6).default(0.8),
  vignette: z.number().min(0).max(1).default(0.7),
});

export type HangingSnowflakesProps = z.infer<typeof hangingSnowflakesSchema>;

interface Strand {
  anchorX: number;
  length: number;
  size: number;
  variant: FlakeVariant;
  amp: number;
  freq: number;
  phase: number;
  bobAmp: number;
  bobPhase: number;
  spin: number;
}

interface Particle {
  x: number;
  y: number;
  r: number;
  fall: number;
  sway: number;
  phase: number;
  alpha: number;
  layer: 'back' | 'front';
}

const VARIANT_BY_STYLE: Record<
  HangingSnowflakesProps['flakeStyle'],
  FlakeVariant[]
> = {
  simple: [0],
  bold: [1],
  lace: [2],
  mixed: [0, 1, 2],
};

export const HangingSnowflakesMaster: React.FC<HangingSnowflakesProps> = ({
  theme,
  strandCount,
  flakeStyle,
  snowDensity,
  swingAmount,
  vignette,
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const palette = THEMES[theme];
  const minDim = Math.min(width, height);
  const { progress, theta } = getCircularPhase(frame, durationInFrames);

  const strands = useMemo<Strand[]>(() => {
    const rng = createSeededRandom(20261201 + strandCount * 17);
    const variants = VARIANT_BY_STYLE[flakeStyle];
    return Array.from({ length: strandCount }, (_, idx) => {
      const slot = (idx + 0.5) / strandCount;
      return {
        anchorX: Math.min(0.93, Math.max(0.07, slot + (rng() - 0.5) * (0.5 / strandCount))),
        length: 0.14 + rng() * 0.46,
        size: rng() > 0.7 ? 0.11 + rng() * 0.06 : 0.07 + rng() * 0.05,
        variant: variants[idx % variants.length],
        amp: (0.03 + rng() * 0.05) * (Math.PI / 4),
        freq: rng() > 0.7 ? 2 : 1,
        phase: rng() * Math.PI * 2,
        bobAmp: 0.01 + rng() * 0.025,
        bobPhase: rng() * Math.PI * 2,
        spin: 6 + rng() * 14,
      };
    });
  }, [strandCount, flakeStyle]);

  const particles = useMemo<Particle[]>(() => {
    const rng = createSeededRandom(20261207 + snowDensity * 13);
    return Array.from({ length: snowDensity }, (_, idx) => {
      const bucket = idx % 10;
      const near = bucket >= 8;
      const mid = bucket >= 4 && bucket < 8;
      return {
        x: rng(),
        y: rng(),
        r: near ? 0.005 + rng() * 0.007 : mid ? 0.0025 + rng() * 0.003 : 0.0012 + rng() * 0.0015,
        fall: near ? 3 : mid ? 2 : 1,
        sway: 0.006 + rng() * 0.016,
        phase: rng() * Math.PI * 2,
        alpha: near ? 0.75 + rng() * 0.25 : mid ? 0.5 + rng() * 0.3 : 0.3 + rng() * 0.3,
        layer: near ? 'front' : 'back',
      };
    });
  }, [snowDensity]);

  const centerColor = oklchToRgba(
    mixOklch(palette.oklch.primary, palette.oklch.highlight, 0.06),
    1
  );
  const edgeColor = oklchToRgba(palette.oklch.background, 1);
  const flakeColor = palette.hex.highlight;

  const renderParticles = (layer: Particle['layer']) =>
    particles
      .filter((p) => p.layer === layer)
      .map((p, idx) => {
        const x = (((p.x + Math.sin(theta + p.phase) * p.sway) % 1) + 1) % 1;
        const y = (((p.y + progress * p.fall) % 1) + 1) % 1;
        const twinkle = 0.75 + 0.25 * Math.sin(theta * 2 + p.phase);
        return (
          <circle
            key={`${layer}${idx}`}
            cx={x * width}
            cy={y * height}
            r={p.r * minDim}
            fill="url(#hs-snow)"
            opacity={p.alpha * twinkle}
          />
        );
      });

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse at 50% 48%, ${centerColor} 0%, ${edgeColor} ${100 - vignette * 25}%)`,
      }}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ display: 'block', width: '100%', height: '100%' }}
      >
        <defs>
          <radialGradient id="hs-snow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={flakeColor} stopOpacity="1" />
            <stop offset="45%" stopColor={flakeColor} stopOpacity="0.75" />
            <stop offset="100%" stopColor={flakeColor} stopOpacity="0" />
          </radialGradient>
        </defs>

        {renderParticles('back')}

        {strands.map((s, idx) => {
          const angle = Math.sin(theta * s.freq + s.phase) * s.amp * swingAmount;
          const len = (s.length + Math.sin(theta + s.bobPhase) * s.bobAmp) * height;
          const ax = s.anchorX * width;
          const fx = ax + Math.sin(angle) * len;
          const fy = Math.cos(angle) * len;
          const size = s.size * minDim * (height > width ? 1.25 : 1);
          const spinDeg = Math.sin(theta + s.phase) * s.spin - (angle * 180) / Math.PI;
          return (
            <g key={idx}>
              <line
                x1={ax}
                y1={-minDim * 0.02}
                x2={fx}
                y2={fy}
                stroke={flakeColor}
                strokeOpacity={0.85}
                strokeWidth={Math.max(1.5, minDim * 0.0016)}
              />
              <g transform={`translate(${fx} ${fy + size * 0.5})`}>
                <Snowflake size={size} variant={s.variant} color={flakeColor} rotate={spinDeg} />
              </g>
            </g>
          );
        })}

        {renderParticles('front')}
      </svg>
    </AbsoluteFill>
  );
};
