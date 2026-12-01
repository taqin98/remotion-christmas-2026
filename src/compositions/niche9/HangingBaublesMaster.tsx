import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { masterCompositionSchema } from '../../config/masterRegistry';
import { THEMES } from '../../config/themes';
import { oklchToHex, oklchToRgba } from '../../utils/colorMath';
import { getCircularPhase } from '../../utils/loopMath';
import { createSeededRandom } from '../../utils/noiseAndRandom';
import { Sparkle } from './decor';

export const hangingBaublesSchema = masterCompositionSchema.extend({
  baubleCount: z.number().int().min(4).max(9).default(7),
  baubleStyle: z.enum(['classicGloss', 'stripedStar', 'mixed']).default('mixed'),
  sparkleDensity: z.number().int().min(0).max(24).default(14),
  swingAmount: z.number().min(0).max(1.5).default(0.85),
});

export type HangingBaublesProps = z.infer<typeof hangingBaublesSchema>;

type OrnamentPalette = {
  light: string;
  mid: string;
  dark: string;
  trim: string;
};

export const HangingBaublesMaster: React.FC<HangingBaublesProps> = ({
  theme,
  baubleCount,
  baubleStyle,
  sparkleDensity,
  swingAmount,
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const palette = THEMES[theme];
  const minDim = Math.min(width, height);
  const isPortrait = height > width;
  const { progress, theta, cosTheta, sinTheta } = getCircularPhase(
    frame,
    durationInFrames
  );

  const goldDark = oklchToHex({
    l: palette.oklch.secondary.l * 0.56,
    c: palette.oklch.secondary.c * 0.92,
    h: palette.oklch.secondary.h,
  });
  const goldMid = palette.hex.secondary;
  const goldLight = palette.hex.highlight;

  const ornamentTones: OrnamentPalette[] = useMemo(
    () => [
      {
        light: '#ff7068',
        mid: '#c81c28',
        dark: '#5e0811',
        trim: goldLight,
      },
      {
        light: goldLight,
        mid: goldMid,
        dark: goldDark,
        trim: '#fff5d6',
      },
      {
        light: '#52c278',
        mid: '#18723a',
        dark: '#09341a',
        trim: goldLight,
      },
      {
        light: palette.hex.accent,
        mid: palette.hex.primary,
        dark: oklchToHex({
          l: palette.oklch.primary.l * 0.45,
          c: palette.oklch.primary.c * 0.9,
          h: palette.oklch.primary.h,
        }),
        trim: goldLight,
      },
    ],
    [goldDark, goldLight, goldMid, palette]
  );

  // Arch arrangement so center copy space stays clear below the top canopy.
  const baubles = useMemo(() => {
    const rng = createSeededRandom(20261227 + baubleCount * 23);
    const items: {
      x: number;
      drop: number;
      radius: number;
      toneIdx: number;
      phase: number;
      amp: number;
      patterned: boolean;
      speedMul: 1 | 2;
    }[] = [];

    for (let i = 0; i < baubleCount; i += 1) {
      const t = baubleCount === 1 ? 0.5 : i / (baubleCount - 1);
      const xSpan = isPortrait ? 0.84 : 0.88;
      const xStart = (1 - xSpan) / 2;
      const x = xStart + t * xSpan + (rng() - 0.5) * 0.025;
      const edgeWeight = Math.abs(t - 0.5) * 2;
      const baseDrop = isPortrait
        ? 0.08 + edgeWeight * 0.14 + rng() * 0.04
        : 0.11 + edgeWeight * 0.21 + rng() * 0.05;
      const radius =
        minDim * ((isPortrait ? 0.05 : 0.055) + edgeWeight * 0.014 + rng() * 0.012);

      const patterned =
        baubleStyle === 'stripedStar'
          ? true
          : baubleStyle === 'classicGloss'
            ? false
            : i % 2 === 1;

      items.push({
        x,
        drop: baseDrop,
        radius,
        toneIdx: i % ornamentTones.length,
        phase: rng() * Math.PI * 2,
        amp: (1.8 + rng() * 1.9) * swingAmount,
        patterned,
        speedMul: rng() > 0.65 ? 2 : 1,
      });
    }
    return items;
  }, [baubleCount, baubleStyle, isPortrait, minDim, ornamentTones.length, swingAmount]);

  const bokeh = useMemo(() => {
    const rng = createSeededRandom(20261228 + sparkleDensity * 13);
    return Array.from({ length: 16 }, () => ({
      x: rng(),
      y: rng(),
      r: 0.02 + rng() * 0.055,
      alpha: 0.04 + rng() * 0.09,
      phase: rng() * Math.PI * 2,
      drift: rng() > 0.5 ? 1 : -1,
    }));
  }, [sparkleDensity]);

  const sparkles = useMemo(() => {
    const rng = createSeededRandom(20261229 + sparkleDensity * 19);
    return Array.from({ length: sparkleDensity }, () => ({
      x: 0.06 + rng() * 0.88,
      y: 0.06 + rng() * 0.86,
      size: 0.006 + rng() * 0.011,
      phase: rng() * Math.PI * 2,
      freq: rng() > 0.5 ? 2 : 3,
    }));
  }, [sparkleDensity]);

  const motes = useMemo(() => {
    const rng = createSeededRandom(20261230);
    return Array.from({ length: 42 }, () => ({
      x: rng(),
      y: rng(),
      r: 0.0014 + rng() * 0.0028,
      speed: rng() > 0.65 ? 2 : 1,
      phase: rng() * Math.PI * 2,
      alpha: 0.25 + rng() * 0.45,
    }));
  }, []);

  const gx1 = `${50 + cosTheta * 50}%`;
  const gy1 = `${50 + sinTheta * 50}%`;
  const gx2 = `${50 - cosTheta * 50}%`;
  const gy2 = `${50 - sinTheta * 50}%`;

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse at 50% 48%, ${oklchToRgba(palette.oklch.surface, 1)} 0%, ${oklchToRgba(palette.oklch.background, 1)} 82%)`,
      }}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ display: 'block', width: '100%', height: '100%' }}
      >
        <defs>
          <linearGradient id="m27-gold-cap" x1={gx1} y1={gy1} x2={gx2} y2={gy2}>
            <stop offset="0%" stopColor={goldDark} />
            <stop offset="45%" stopColor={goldLight} />
            <stop offset="100%" stopColor={goldDark} />
          </linearGradient>

          {baubles.map((b, idx) => {
            const tone = ornamentTones[b.toneIdx];
            return (
              <radialGradient
                key={`grad-${idx}`}
                id={`m27-bauble-${idx}`}
                cx="34%"
                cy="28%"
                r="72%"
              >
                <stop offset="0%" stopColor={tone.light} />
                <stop offset="52%" stopColor={tone.mid} />
                <stop offset="100%" stopColor={tone.dark} />
              </radialGradient>
            );
          })}
        </defs>

        {/* Soft ambient bokeh */}
        {bokeh.map((b, idx) => (
          <circle
            key={`bk-${idx}`}
            cx={b.x * width + Math.sin(theta + b.phase) * minDim * 0.012}
            cy={b.y * height + b.drift * Math.cos(theta + b.phase) * minDim * 0.016}
            r={b.r * minDim}
            fill={idx % 3 === 0 ? goldLight : idx % 3 === 1 ? palette.hex.accent : '#ffffff'}
            opacity={b.alpha * (0.7 + 0.3 * Math.sin(theta * 2 + b.phase))}
          />
        ))}

        {/* Falling ambient festive shimmer motes */}
        {motes.map((m, idx) => {
          const yNorm = (m.y + progress * m.speed * 0.5) % 1;
          const xDrift = Math.sin(theta + m.phase) * minDim * 0.01;
          return (
            <circle
              key={`mt-${idx}`}
              cx={m.x * width + xDrift}
              cy={yNorm * height}
              r={m.r * minDim}
              fill={idx % 4 === 0 ? goldLight : '#ffffff'}
              opacity={m.alpha * (0.65 + 0.35 * Math.sin(theta * 2 + m.phase))}
            />
          );
        })}

        {/* Suspended baubles */}
        {baubles.map((b, idx) => {
          const anchorX = b.x * width;
          const stringLen = b.drop * height;
          const capH = b.radius * 0.24;
          const capW = b.radius * 0.38;
          const swingDeg = Math.sin(theta * b.speedMul + b.phase) * b.amp;
          const tone = ornamentTones[b.toneIdx];

          return (
            <g
              key={`bb-${idx}`}
              transform={`translate(${anchorX} 0) rotate(${swingDeg} 0 0)`}
            >
              {/* Metallic hanging cord */}
              <line
                x1={0}
                y1={-4}
                x2={0}
                y2={stringLen}
                stroke={goldLight}
                strokeOpacity={0.62}
                strokeWidth={Math.max(1.5, minDim * 0.002)}
              />

              {/* Top hanger ring */}
              <circle
                cx={0}
                cy={stringLen + capH * 0.15}
                r={capW * 0.22}
                fill="none"
                stroke="url(#m27-gold-cap)"
                strokeWidth={Math.max(2, minDim * 0.0024)}
              />

              {/* Gold ornament crown cap */}
              <rect
                x={-capW / 2}
                y={stringLen + capH * 0.28}
                width={capW}
                height={capH * 0.72}
                rx={capH * 0.18}
                fill="url(#m27-gold-cap)"
                stroke={goldDark}
                strokeWidth={1.2}
              />

              {/* Bauble body */}
              <g transform={`translate(0 ${stringLen + capH + b.radius * 0.96})`}>
                <circle
                  cx={0}
                  cy={0}
                  r={b.radius}
                  fill={`url(#m27-bauble-${idx})`}
                  stroke={goldDark}
                  strokeOpacity={0.35}
                  strokeWidth={1.5}
                />

                {/* Optional equatorial gold star/stripe filigree band */}
                {b.patterned && (
                  <g opacity={0.85}>
                    <path
                      d={`M ${-b.radius * 0.96} ${-b.radius * 0.08} Q 0 ${b.radius * 0.26} ${b.radius * 0.96} ${-b.radius * 0.08}`}
                      fill="none"
                      stroke={tone.trim}
                      strokeWidth={Math.max(2, b.radius * 0.075)}
                      strokeLinecap="round"
                    />
                    <path
                      d={`M ${-b.radius * 0.92} ${b.radius * 0.1} Q 0 ${b.radius * 0.42} ${b.radius * 0.92} ${b.radius * 0.1}`}
                      fill="none"
                      stroke={tone.trim}
                      strokeOpacity={0.65}
                      strokeWidth={Math.max(1.4, b.radius * 0.04)}
                      strokeLinecap="round"
                    />
                    {[-0.48, 0, 0.48].map((px, pIdx) => (
                      <Sparkle
                        key={pIdx}
                        x={b.radius * px}
                        y={b.radius * (px === 0 ? 0.18 : 0.1)}
                        size={b.radius * (px === 0 ? 0.15 : 0.11)}
                        color={tone.trim}
                        opacity={0.95}
                      />
                    ))}
                  </g>
                )}

                {/* Specular glass reflection */}
                <ellipse
                  cx={-b.radius * 0.34}
                  cy={-b.radius * 0.34}
                  rx={b.radius * 0.22}
                  ry={b.radius * 0.12}
                  transform={`rotate(-32 ${-b.radius * 0.34} ${-b.radius * 0.34})`}
                  fill="#ffffff"
                  opacity={0.46}
                />
                <circle
                  cx={-b.radius * 0.2}
                  cy={-b.radius * 0.56}
                  r={b.radius * 0.055}
                  fill="#ffffff"
                  opacity={0.65}
                />

                {/* Bottom subtle rim light */}
                <path
                  d={`M ${-b.radius * 0.58} ${b.radius * 0.66} Q 0 ${b.radius * 0.92} ${b.radius * 0.58} ${b.radius * 0.66}`}
                  fill="none"
                  stroke="#ffffff"
                  strokeOpacity={0.18}
                  strokeWidth={Math.max(1.5, b.radius * 0.04)}
                  strokeLinecap="round"
                />
              </g>
            </g>
          );
        })}

        {/* Twinkling ambient stars */}
        {sparkles.map((s, idx) => (
          <Sparkle
            key={`sp-${idx}`}
            x={s.x * width}
            y={s.y * height}
            size={s.size * minDim}
            color={goldLight}
            opacity={0.22 + 0.68 * Math.pow(0.5 + 0.5 * Math.sin(theta * s.freq + s.phase), 2)}
            rotate={(progress * 360 * (idx % 2 === 0 ? 1 : -1)) % 360}
          />
        ))}
      </svg>
    </AbsoluteFill>
  );
};

