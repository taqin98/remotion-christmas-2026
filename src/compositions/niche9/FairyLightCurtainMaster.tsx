import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { masterCompositionSchema } from '../../config/masterRegistry';
import { THEMES } from '../../config/themes';
import { oklchToHex, oklchToRgba } from '../../utils/colorMath';
import { getCircularPhase } from '../../utils/loopMath';
import { createSeededRandom } from '../../utils/noiseAndRandom';
import { Sparkle } from './decor';

export const fairyLightCurtainSchema = masterCompositionSchema.extend({
  strandCount: z.number().int().min(10).max(24).default(18),
  finialStyle: z
    .enum(['starDrops', 'pearlCascade', 'mixedOrbs'])
    .default('starDrops'),
  glowIntensity: z.number().min(0.5).max(1.5).default(1.05),
  twinkleSpeed: z.number().int().min(1).max(4).default(2),
});

export type FairyLightCurtainProps = z.infer<typeof fairyLightCurtainSchema>;

interface CurtainStrand {
  xRatio: number;
  lengthRatio: number;
  bulbPositions: number[];
  bulbPhases: number[];
  phase: number;
  swayAmp: number;
  finialKind: 'star' | 'orb' | 'pearl';
}

const evalQuadPoint = (
  p1x: number,
  p1y: number,
  p2x: number,
  p2y: number,
  t: number
): { x: number; y: number } => {
  // P0 = (0, -4), simplified directly for anchor at top origin
  const u = 1 - t;
  const x = 2 * u * t * p1x + t * t * p2x;
  const y = u * u * -4 + 2 * u * t * p1y + t * t * p2y;
  return { x, y };
};

export const FairyLightCurtainMaster: React.FC<FairyLightCurtainProps> = ({
  theme,
  strandCount,
  finialStyle,
  glowIntensity,
  twinkleSpeed,
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const palette = THEMES[theme];
  const minDim = Math.min(width, height);
  const isPortrait = height > width;
  const { progress, theta } = getCircularPhase(frame, durationInFrames);

  const goldDark = oklchToHex({
    l: palette.oklch.secondary.l * 0.54,
    c: palette.oklch.secondary.c * 0.92,
    h: palette.oklch.secondary.h,
  });
  const goldMid = palette.hex.secondary;
  const goldLight = palette.hex.highlight;

  const isFrostTheme = theme === 'nordicFrost';
  const bulbCoreColor = isFrostTheme ? '#e6f6ff' : '#ffe6a3';
  const bulbHaloColor = isFrostTheme ? '#7cc8ff' : '#ffc247';

  const strands = useMemo<CurtainStrand[]>(() => {
    const rng = createSeededRandom(20261228 + strandCount * 29);
    const list: CurtainStrand[] = [];

    for (let i = 0; i < strandCount; i += 1) {
      const t = strandCount === 1 ? 0.5 : i / (strandCount - 1);
      const xRatio = 0.03 + t * 0.94 + (rng() - 0.5) * 0.014;
      const edgeWeight = Math.abs(t - 0.5) * 2;
      const lengthRatio = isPortrait
        ? 0.14 + Math.pow(edgeWeight, 1.15) * 0.19 + rng() * 0.045
        : 0.13 + Math.pow(edgeWeight, 1.15) * 0.36 + rng() * 0.055;

      const bulbsOnStrand = Math.max(4, Math.round(4 + edgeWeight * 4));
      const bulbPositions: number[] = [];
      const bulbPhases: number[] = [];
      for (let b = 0; b < bulbsOnStrand; b += 1) {
        bulbPositions.push((b + 0.5) / (bulbsOnStrand + 0.35));
        bulbPhases.push(rng() * Math.PI * 2);
      }

      const finialKind: 'star' | 'orb' | 'pearl' =
        finialStyle === 'starDrops'
          ? 'star'
          : finialStyle === 'pearlCascade'
            ? 'pearl'
            : i % 2 === 0
              ? 'orb'
              : 'star';

      list.push({
        xRatio,
        lengthRatio,
        bulbPositions,
        bulbPhases,
        phase: rng() * Math.PI * 2,
        swayAmp: minDim * (0.004 + rng() * 0.007),
        finialKind,
      });
    }
    return list;
  }, [finialStyle, isPortrait, minDim, strandCount]);

  const bokeh = useMemo(() => {
    const rng = createSeededRandom(20261229);
    return Array.from({ length: 18 }, () => ({
      x: rng(),
      y: rng(),
      r: 0.022 + rng() * 0.06,
      alpha: 0.045 + rng() * 0.085,
      phase: rng() * Math.PI * 2,
      drift: rng() > 0.5 ? 1 : -1,
    }));
  }, []);

  const dust = useMemo(() => {
    const rng = createSeededRandom(20261230);
    return Array.from({ length: 42 }, () => ({
      x: rng(),
      y: rng(),
      r: 0.0012 + rng() * 0.0022,
      speed: rng() > 0.65 ? 2 : 1,
      phase: rng() * Math.PI * 2,
      alpha: 0.22 + rng() * 0.42,
    }));
  }, []);

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse at 50% 45%, ${oklchToRgba(palette.oklch.surface, 1)} 0%, ${oklchToRgba(palette.oklch.background, 1)} 84%)`,
      }}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ display: 'block', width: '100%', height: '100%' }}
      >
        <defs>
          <radialGradient id="m28-fairy-bloom" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity={0.95} />
            <stop offset="28%" stopColor={bulbCoreColor} stopOpacity={0.72} />
            <stop offset="60%" stopColor={bulbHaloColor} stopOpacity={0.28} />
            <stop offset="100%" stopColor={bulbHaloColor} stopOpacity={0} />
          </radialGradient>

          <radialGradient id="m28-bokeh-soft" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={bulbCoreColor} stopOpacity={0.75} />
            <stop offset="60%" stopColor={goldMid} stopOpacity={0.22} />
            <stop offset="100%" stopColor={goldMid} stopOpacity={0} />
          </radialGradient>
        </defs>

        {/* Deep out-of-focus background bokeh glows */}
        {bokeh.map((b, idx) => (
          <circle
            key={`bk-${idx}`}
            cx={b.x * width + Math.sin(theta + b.phase) * minDim * 0.01}
            cy={b.y * height + b.drift * Math.cos(theta + b.phase) * minDim * 0.014}
            r={b.r * minDim}
            fill="url(#m28-bokeh-soft)"
            opacity={b.alpha * 2.4 * (0.7 + 0.3 * Math.sin(theta * 2 + b.phase))}
          />
        ))}

        {/* Falling soft light dust specks */}
        {dust.map((d, idx) => {
          const yNorm = (d.y + progress * d.speed * 0.5) % 1;
          const xDrift = Math.sin(theta + d.phase) * minDim * 0.008;
          return (
            <circle
              key={`dt-${idx}`}
              cx={d.x * width + xDrift}
              cy={yNorm * height}
              r={d.r * minDim}
              fill={idx % 3 === 0 ? bulbCoreColor : '#ffffff'}
              opacity={d.alpha * (0.65 + 0.35 * Math.sin(theta * 2 + d.phase))}
            />
          );
        })}

        {/* Vertical curtain strands with glowing micro-LEDs */}
        {strands.map((st, idx) => {
          const anchorX = st.xRatio * width;
          const strandLen = st.lengthRatio * height;
          const swayX = Math.sin(theta + st.phase) * st.swayAmp;
          const ctrlX = swayX * 0.45;
          const ctrlY = strandLen * 0.52;
          const endX = swayX;
          const endY = strandLen;

          const finialPulse =
            0.55 +
            0.45 *
              Math.sin(theta * twinkleSpeed + st.xRatio * Math.PI * 2 + st.phase);
          const haloR = minDim * 0.025 * glowIntensity * (0.78 + finialPulse * 0.36);

          return (
            <g key={`str-${idx}`} transform={`translate(${anchorX} 0)`}>
              {/* Thin curved metallic wire */}
              <path
                d={`M 0 -4 Q ${ctrlX.toFixed(2)} ${ctrlY.toFixed(2)} ${endX.toFixed(2)} ${endY.toFixed(2)}`}
                fill="none"
                stroke={goldDark}
                strokeOpacity={0.55}
                strokeWidth={Math.max(1.2, minDim * 0.0016)}
              />
              <path
                d={`M 0 -4 Q ${ctrlX.toFixed(2)} ${ctrlY.toFixed(2)} ${endX.toFixed(2)} ${endY.toFixed(2)}`}
                fill="none"
                stroke={goldLight}
                strokeOpacity={0.32}
                strokeWidth={Math.max(0.8, minDim * 0.0009)}
              />

              {/* Micro-LED beads along wire */}
              {st.bulbPositions.map((tPos, bIdx) => {
                const pt = evalQuadPoint(ctrlX, ctrlY, endX, endY, tPos);
                const pulse =
                  0.38 +
                  0.62 *
                    (0.5 +
                      0.5 *
                        Math.sin(
                          theta * twinkleSpeed +
                            st.xRatio * Math.PI * 2 +
                            st.bulbPhases[bIdx]
                        ));
                const bHaloR =
                  minDim * 0.017 * glowIntensity * (0.75 + pulse * 0.4);
                const bCoreR = minDim * (0.003 + 0.0014 * pulse);

                return (
                  <g key={`b-${bIdx}`} transform={`translate(${pt.x} ${pt.y})`}>
                    <circle
                      cx={0}
                      cy={0}
                      r={bHaloR}
                      fill="url(#m28-fairy-bloom)"
                      opacity={pulse * 0.88}
                    />
                    <circle
                      cx={0}
                      cy={0}
                      r={bCoreR}
                      fill={bulbCoreColor}
                      opacity={0.78 + pulse * 0.22}
                    />
                    <circle
                      cx={0}
                      cy={0}
                      r={bCoreR * 0.48}
                      fill="#ffffff"
                      opacity={0.95}
                    />
                  </g>
                );
              })}

              {/* Finial drop at bottom tip */}
              <g transform={`translate(${endX} ${endY})`}>
                <circle
                  cx={0}
                  cy={0}
                  r={haloR}
                  fill="url(#m28-fairy-bloom)"
                  opacity={finialPulse * 0.92}
                />
                {st.finialKind === 'star' && (
                  <Sparkle
                    x={0}
                    y={0}
                    size={minDim * (0.013 + 0.004 * finialPulse)}
                    color={bulbCoreColor}
                    opacity={0.85 + 0.15 * finialPulse}
                    rotate={((theta * 180) / Math.PI) * 0.25 + idx * 19}
                  />
                )}
                {st.finialKind === 'orb' && (
                  <>
                    <circle
                      cx={0}
                      cy={0}
                      r={minDim * 0.0095}
                      fill={bulbCoreColor}
                      stroke={goldMid}
                      strokeWidth={1.2}
                    />
                    <circle
                      cx={-minDim * 0.003}
                      cy={-minDim * 0.003}
                      r={minDim * 0.0028}
                      fill="#ffffff"
                      opacity={0.85}
                    />
                  </>
                )}
                {st.finialKind === 'pearl' && (
                  <circle
                    cx={0}
                    cy={0}
                    r={minDim * 0.0062}
                    fill="#ffffff"
                    opacity={0.95}
                  />
                )}
              </g>
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

