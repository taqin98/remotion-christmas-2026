import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { masterCompositionSchema } from '../../config/masterRegistry';
import { THEMES } from '../../config/themes';
import { oklchToHex, oklchToRgba } from '../../utils/colorMath';
import { getCircularPhase } from '../../utils/loopMath';
import { createSeededRandom } from '../../utils/noiseAndRandom';
import { Sparkle } from './decor';

export const hangingStarsSchema = masterCompositionSchema.extend({
  starCount: z.number().int().min(5).max(11).default(9),
  starStyle: z
    .enum(['facetedGold', 'crystalMix', 'eightPoint'])
    .default('facetedGold'),
  bokehDensity: z.number().int().min(6).max(28).default(16),
  swingAmount: z.number().min(0.2).max(1.5).default(0.85),
});

export type HangingStarsProps = z.infer<typeof hangingStarsSchema>;

type StarTone = 'gold' | 'crystal';

interface FacetedStarItem {
  x: number;
  drop: number;
  outerRadius: number;
  innerRatio: number;
  points: 5 | 8;
  tone: StarTone;
  phase: number;
  amp: number;
  speedMul: 1 | 2;
  twinklePhase: number;
}

const buildStarFacets = (
  points: 5 | 8,
  outerR: number,
  innerR: number
): { pointsAttr: string; isLit: boolean }[] => {
  const facets: { pointsAttr: string; isLit: boolean }[] = [];
  const totalVertices = points * 2;
  const verts: [number, number][] = [];
  for (let i = 0; i < totalVertices; i += 1) {
    const rad = (i * Math.PI) / points - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    verts.push([Math.cos(rad) * r, Math.sin(rad) * r]);
  }
  for (let i = 0; i < totalVertices; i += 1) {
    const a = verts[i];
    const b = verts[(i + 1) % totalVertices];
    facets.push({
      pointsAttr: `0,0 ${a[0].toFixed(2)},${a[1].toFixed(2)} ${b[0].toFixed(2)},${b[1].toFixed(2)}`,
      isLit: i % 2 === 0,
    });
  }
  return facets;
};

export const HangingStarsMaster: React.FC<HangingStarsProps> = ({
  theme,
  starCount,
  starStyle,
  bokehDensity,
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

  // In-hue gold darkening (never mixOklch toward dark teal background)
  const goldDark = oklchToHex({
    l: palette.oklch.secondary.l * 0.54,
    c: palette.oklch.secondary.c * 0.92,
    h: palette.oklch.secondary.h,
  });
  const goldMid = palette.hex.secondary;
  const goldLight = palette.hex.highlight;

  const crystalLight = '#f2f9ff';
  const crystalMid = '#9bc9ef';
  const crystalDark = '#3a628d';

  const stars = useMemo<FacetedStarItem[]>(() => {
    const rng = createSeededRandom(20261225 + starCount * 17);
    const list: FacetedStarItem[] = [];

    for (let i = 0; i < starCount; i += 1) {
      const t = starCount === 1 ? 0.5 : i / (starCount - 1);
      const xSpan = isPortrait ? 0.86 : 0.9;
      const xStart = (1 - xSpan) / 2;
      const x = xStart + t * xSpan + (rng() - 0.5) * 0.022;
      const edgeWeight = Math.abs(t - 0.5) * 2;
      const drop = isPortrait
        ? 0.075 + edgeWeight * 0.145 + rng() * 0.045
        : 0.095 + edgeWeight * 0.24 + rng() * 0.055;
      const outerRadius =
        minDim *
        ((isPortrait ? 0.036 : 0.042) + edgeWeight * 0.015 + rng() * 0.012);

      const points: 5 | 8 =
        starStyle === 'eightPoint'
          ? 8
          : starStyle === 'crystalMix' && i % 2 === 1
            ? 8
            : 5;

      const tone: StarTone =
        starStyle === 'crystalMix' && (i % 2 === 1 || theme === 'nordicFrost')
          ? 'crystal'
          : theme === 'nordicFrost' && i % 3 === 1
            ? 'crystal'
            : 'gold';

      list.push({
        x,
        drop,
        outerRadius,
        innerRatio: points === 8 ? 0.38 : 0.43,
        points,
        tone,
        phase: rng() * Math.PI * 2,
        amp: (1.7 + rng() * 1.9) * swingAmount,
        speedMul: rng() > 0.65 ? 2 : 1,
        twinklePhase: rng() * Math.PI * 2,
      });
    }
    return list;
  }, [isPortrait, minDim, starCount, starStyle, swingAmount, theme]);

  const bokeh = useMemo(() => {
    const rng = createSeededRandom(20261226 + bokehDensity * 13);
    return Array.from({ length: bokehDensity }, () => ({
      x: rng(),
      y: rng(),
      r: 0.018 + rng() * 0.052,
      alpha: 0.045 + rng() * 0.095,
      phase: rng() * Math.PI * 2,
      drift: rng() > 0.5 ? 1 : -1,
    }));
  }, [bokehDensity]);

  const motes = useMemo(() => {
    const rng = createSeededRandom(20261227);
    return Array.from({ length: 45 }, () => ({
      x: rng(),
      y: rng(),
      r: 0.0012 + rng() * 0.0024,
      speed: rng() > 0.65 ? 2 : 1,
      phase: rng() * Math.PI * 2,
      alpha: 0.25 + rng() * 0.45,
    }));
  }, []);

  const sparkles = useMemo(() => {
    const rng = createSeededRandom(20261228);
    return Array.from({ length: 16 }, () => ({
      x: 0.06 + rng() * 0.88,
      y: 0.06 + rng() * 0.86,
      size: 0.0055 + rng() * 0.0095,
      phase: rng() * Math.PI * 2,
      freq: rng() > 0.5 ? 2 : 3,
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
          <radialGradient id="m25-bokeh-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={goldLight} stopOpacity={0.85} />
            <stop offset="55%" stopColor={goldMid} stopOpacity={0.3} />
            <stop offset="100%" stopColor={goldMid} stopOpacity={0} />
          </radialGradient>

          <linearGradient id="m25-gold-lit" x1={gx1} y1={gy1} x2={gx2} y2={gy2}>
            <stop offset="0%" stopColor={goldLight} />
            <stop offset="65%" stopColor={goldMid} />
            <stop offset="100%" stopColor={goldLight} />
          </linearGradient>

          <linearGradient id="m25-gold-shade" x1={gx1} y1={gy1} x2={gx2} y2={gy2}>
            <stop offset="0%" stopColor={goldMid} />
            <stop offset="100%" stopColor={goldDark} />
          </linearGradient>

          <linearGradient id="m25-crystal-lit" x1={gx1} y1={gy1} x2={gx2} y2={gy2}>
            <stop offset="0%" stopColor={crystalLight} />
            <stop offset="100%" stopColor={crystalMid} />
          </linearGradient>

          <linearGradient id="m25-crystal-shade" x1={gx1} y1={gy1} x2={gx2} y2={gy2}>
            <stop offset="0%" stopColor={crystalMid} />
            <stop offset="100%" stopColor={crystalDark} />
          </linearGradient>

          <filter id="m25-shadow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow
              dx={0}
              dy={minDim * 0.008}
              stdDeviation={minDim * 0.008}
              floodColor="#000000"
              floodOpacity={0.5}
            />
          </filter>
        </defs>

        {/* Soft ambient bokeh */}
        {bokeh.map((b, idx) => (
          <circle
            key={`bk-${idx}`}
            cx={b.x * width + Math.sin(theta + b.phase) * minDim * 0.012}
            cy={b.y * height + b.drift * Math.cos(theta + b.phase) * minDim * 0.015}
            r={b.r * minDim}
            fill={idx % 3 === 0 ? 'url(#m25-bokeh-glow)' : palette.hex.accent}
            opacity={b.alpha * (0.7 + 0.3 * Math.sin(theta * 2 + b.phase))}
          />
        ))}

        {/* Seamless drifting stardust motes */}
        {motes.map((m, idx) => {
          const yNorm = (m.y + progress * m.speed * 0.5) % 1;
          const xDrift = Math.sin(theta + m.phase) * minDim * 0.009;
          return (
            <circle
              key={`mt-${idx}`}
              cx={m.x * width + xDrift}
              cy={yNorm * height}
              r={m.r * minDim}
              fill={idx % 3 === 0 ? goldLight : '#ffffff'}
              opacity={m.alpha * (0.65 + 0.35 * Math.sin(theta * 2 + m.phase))}
            />
          );
        })}

        {/* Suspended faceted metallic & crystal stars */}
        {stars.map((s, idx) => {
          const anchorX = s.x * width;
          const cordLen = s.drop * height;
          const swingDeg = Math.sin(theta * s.speedMul + s.phase) * s.amp;
          const microTilt = Math.sin(theta + s.twinklePhase) * 3;
          const innerR = s.outerRadius * s.innerRatio;
          const facets = buildStarFacets(s.points, s.outerRadius, innerR);
          const litFill =
            s.tone === 'crystal' ? 'url(#m25-crystal-lit)' : 'url(#m25-gold-lit)';
          const shadeFill =
            s.tone === 'crystal' ? 'url(#m25-crystal-shade)' : 'url(#m25-gold-shade)';
          const rimStroke = s.tone === 'crystal' ? crystalLight : goldLight;
          const starCy = cordLen + s.outerRadius;

          return (
            <g
              key={`st-${idx}`}
              transform={`translate(${anchorX} 0) rotate(${swingDeg} 0 0)`}
            >
              {/* Metallic hanging cord */}
              <line
                x1={0}
                y1={-4}
                x2={0}
                y2={cordLen + s.outerRadius * 0.08}
                stroke={s.tone === 'crystal' ? crystalLight : goldLight}
                strokeOpacity={0.58}
                strokeWidth={Math.max(1.5, minDim * 0.002)}
              />

              {/* Subtle eyelet ring at top vertex */}
              <circle
                cx={0}
                cy={cordLen + s.outerRadius * 0.04}
                r={Math.max(2.5, s.outerRadius * 0.09)}
                fill="none"
                stroke={rimStroke}
                strokeWidth={Math.max(1.6, minDim * 0.002)}
              />

              {/* 3D Faceted Star Body */}
              <g
                transform={`translate(0 ${starCy}) rotate(${microTilt})`}
                filter="url(#m25-shadow)"
              >
                <circle
                  cx={0}
                  cy={0}
                  r={s.outerRadius * 1.35}
                  fill="url(#m25-bokeh-glow)"
                  opacity={
                    0.22 + 0.14 * Math.sin(theta * 2 + s.twinklePhase)
                  }
                />
                {facets.map((f, fIdx) => (
                  <polygon
                    key={`fc-${fIdx}`}
                    points={f.pointsAttr}
                    fill={f.isLit ? litFill : shadeFill}
                    stroke={rimStroke}
                    strokeOpacity={0.32}
                    strokeWidth={Math.max(0.8, s.outerRadius * 0.018)}
                    strokeLinejoin="round"
                  />
                ))}
                {/* Bright specular pin glint on star center */}
                <Sparkle
                  x={0}
                  y={-s.outerRadius * 0.04}
                  size={s.outerRadius * 0.34}
                  color="#ffffff"
                  opacity={
                    0.45 +
                    0.45 * Math.pow(0.5 + 0.5 * Math.sin(theta * 2 + s.twinklePhase), 2)
                  }
                />
              </g>
            </g>
          );
        })}

        {/* Ambient twinkle stars */}
        {sparkles.map((s, idx) => (
          <Sparkle
            key={`sp-${idx}`}
            x={s.x * width}
            y={s.y * height}
            size={s.size * minDim}
            color={goldLight}
            opacity={
              0.2 +
              0.68 * Math.pow(0.5 + 0.5 * Math.sin(theta * s.freq + s.phase), 2)
            }
            rotate={(progress * 360 * (idx % 2 === 0 ? 1 : -1)) % 360}
          />
        ))}
      </svg>
    </AbsoluteFill>
  );
};

