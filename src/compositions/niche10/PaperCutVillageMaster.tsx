import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { masterCompositionSchema } from '../../config/masterRegistry';
import { THEMES } from '../../config/themes';
import { oklchToHex, oklchToRgba } from '../../utils/colorMath';
import { getCircularPhase } from '../../utils/loopMath';
import { createSeededRandom } from '../../utils/noiseAndRandom';

export const paperCutVillageSchema = masterCompositionSchema.extend({
  moonStyle: z
    .enum(['fullMoon', 'crescent', 'eclipseHalo'])
    .default('fullMoon'),
  villageStyle: z
    .enum(['nordicCabins', 'pineRidge', 'chapelHill'])
    .default('nordicCabins'),
  snowDensity: z.number().int().min(60).max(180).default(110),
  warmWindows: z.boolean().default(true),
});

export type PaperCutVillageProps = z.infer<typeof paperCutVillageSchema>;

export const PaperCutVillageMaster: React.FC<PaperCutVillageProps> = ({
  theme,
  moonStyle,
  villageStyle,
  snowDensity,
  warmWindows,
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const palette = THEMES[theme];
  const minDim = Math.min(width, height);
  const isPortrait = height > width;
  const { progress, theta } = getCircularPhase(frame, durationInFrames);

  // Tactile layered paper tones harmonized strictly in theme hues
  const hillBack = oklchToHex({
    l: Math.min(0.42, palette.oklch.surface.l * 1.35),
    c: palette.oklch.surface.c * 0.9,
    h: palette.oklch.surface.h,
  });
  const hillMid = oklchToHex({
    l: Math.min(0.56, palette.oklch.primary.l * 1.15),
    c: palette.oklch.primary.c * 0.72,
    h: palette.oklch.primary.h,
  });
  const hillFront = '#e7eff8';
  const hillNear = '#ffffff';
  const goldLight = palette.hex.highlight;

  const moonCx = width * (isPortrait ? 0.76 : 0.8);
  const moonCy = height * (isPortrait ? 0.16 : 0.22);
  const moonR = minDim * (isPortrait ? 0.08 : 0.095);

  const skyStars = useMemo(() => {
    const rng = createSeededRandom(3301);
    return Array.from({ length: 34 }, () => ({
      x: 0.04 + rng() * 0.92,
      y: 0.04 + rng() * 0.56,
      r: minDim * (0.0012 + rng() * 0.0022),
      phase: rng() * Math.PI * 2,
      freq: rng() > 0.5 ? 2 : 3,
    }));
  }, [minDim]);

  const snowFlakes = useMemo(() => {
    const rng = createSeededRandom(3302 + snowDensity * 19);
    return Array.from({ length: snowDensity }, () => ({
      x: rng(),
      y: rng(),
      r: minDim * (0.0014 + rng() * 0.003),
      speed: rng() > 0.68 ? 2 : 1,
      swayAmp: minDim * (0.006 + rng() * 0.014),
      phase: rng() * Math.PI * 2,
      alpha: 0.4 + rng() * 0.52,
    }));
  }, [minDim, snowDensity]);

  // Subtle seamless horizontal breathing parallax per hill layer
  const drift1 = Math.sin(theta) * width * 0.004;
  const drift2 = Math.sin(theta + 1.1) * width * 0.007;
  const drift3 = Math.sin(theta + 2.2) * width * 0.01;

  const horizonBase = height * (isPortrait ? 0.68 : 0.64);
  const windowGlow = 0.74 + 0.26 * Math.sin(theta * 2);

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(180deg, ${oklchToRgba(palette.oklch.background, 1)} 0%, ${oklchToRgba(palette.oklch.surface, 1)} 62%, ${oklchToRgba(palette.oklch.primary, 0.42)} 100%)`,
      }}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ display: 'block', width: '100%', height: '100%' }}
      >
        <defs>
          <radialGradient id="m33-moon-halo" cx="50%" cy="50%" r="50%">
            <stop offset="35%" stopColor={goldLight} stopOpacity={0.35} />
            <stop offset="72%" stopColor={goldLight} stopOpacity={0.12} />
            <stop offset="100%" stopColor={goldLight} stopOpacity={0} />
          </radialGradient>

          <mask id="m33-crescent-mask">
            <rect width={width} height={height} fill="#ffffff" />
            <circle cx={moonCx - moonR * 0.44} cy={moonCy - moonR * 0.12} r={moonR * 0.92} fill="#000000" />
          </mask>

          <filter id="m33-paper-shadow" x="-5%" y="-15%" width="110%" height="135%">
            <feDropShadow
              dx={0}
              dy={-minDim * 0.006}
              stdDeviation={minDim * 0.009}
              floodColor="#000000"
              floodOpacity={0.36}
            />
          </filter>
        </defs>

        {/* Quiet upper sky stars */}
        {skyStars.map((s, idx) => (
          <circle
            key={`sk-${idx}`}
            cx={s.x * width}
            cy={s.y * height}
            r={s.r}
            fill="#ffffff"
            opacity={0.28 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(theta * s.freq + s.phase), 2)}
          />
        ))}

        {/* Luminous paper-cut moon */}
        <circle cx={moonCx} cy={moonCy} r={moonR * 2.5} fill="url(#m33-moon-halo)" />
        {moonStyle === 'crescent' ? (
          <circle
            cx={moonCx}
            cy={moonCy}
            r={moonR}
            fill="#fff8e6"
            mask="url(#m33-crescent-mask)"
          />
        ) : moonStyle === 'eclipseHalo' ? (
          <g>
            <circle cx={moonCx} cy={moonCy} r={moonR} fill="#fff4d6" opacity={0.95} />
            <circle cx={moonCx} cy={moonCy} r={moonR * 0.86} fill={palette.hex.background} />
          </g>
        ) : (
          <circle cx={moonCx} cy={moonCy} r={moonR} fill="#fff7e2" />
        )}

        {/* Layer 1: Distant snow ridge */}
        <g transform={`translate(${drift1} 0)`} filter="url(#m33-paper-shadow)">
          <path
            d={`M ${-width * 0.08} ${horizonBase + height * 0.03} Q ${width * 0.2} ${horizonBase - height * 0.06} ${width * 0.48} ${horizonBase + height * 0.01} Q ${width * 0.78} ${horizonBase + height * 0.07} ${width * 1.08} ${horizonBase - height * 0.03} L ${width * 1.08} ${height * 1.05} L ${-width * 0.08} ${height * 1.05} Z`}
            fill={hillBack}
          />
        </g>

        {/* Layer 2: Mid mountain ridge + minimalist pine silhouettes */}
        <g transform={`translate(${drift2} 0)`} filter="url(#m33-paper-shadow)">
          {[0.12, 0.17, 0.22, 0.76, 0.82, 0.88].map((xNorm, idx) => {
            const tx = width * xNorm;
            const ty = horizonBase + height * 0.065;
            const th = minDim * (0.06 + (idx % 3) * 0.02);
            const tw = th * 0.45;
            return (
              <polygon
                key={`bp-${idx}`}
                points={`${tx},${ty - th} ${tx - tw},${ty} ${tx + tw},${ty}`}
                fill={hillMid}
              />
            );
          })}
          <path
            d={`M ${-width * 0.08} ${horizonBase + height * 0.09} Q ${width * 0.26} ${horizonBase + height * 0.14} ${width * 0.55} ${horizonBase + height * 0.05} Q ${width * 0.84} ${horizonBase - height * 0.01} ${width * 1.08} ${horizonBase + height * 0.08} L ${width * 1.08} ${height * 1.05} L ${-width * 0.08} ${height * 1.05} Z`}
            fill={hillMid}
          />
        </g>

        {/* Layer 3: Paper village ridge + cottages / chapel / pine grove */}
        <g transform={`translate(${drift3} 0)`} filter="url(#m33-paper-shadow)">
          {/* Village buildings sitting gently on the bright paper hill */}
          {villageStyle !== 'pineRidge' &&
            [
              { x: 0.26, yOff: 0.065, w: 0.044, h: 0.046, isChapel: false },
              {
                x: 0.34,
                yOff: 0.075,
                w: 0.054,
                h: 0.064,
                isChapel: villageStyle === 'chapelHill',
              },
              { x: 0.65, yOff: 0.058, w: 0.048, h: 0.052, isChapel: false },
            ].map((b, idx) => {
              const bx = width * b.x;
              const by = horizonBase + height * b.yOff;
              const bw = minDim * b.w;
              const bh = minDim * b.h;
              const roofH = b.isChapel ? bh * 0.82 : bh * 0.54;
              const smokeRise = ((progress * 2 + idx * 0.3) % 1) * minDim * 0.06;

              return (
                <g key={`hs-${idx}`}>
                  {/* Subtle chimney smoke */}
                  <circle
                    cx={bx + bw * 0.22 + Math.sin(theta * 2 + idx) * minDim * 0.005}
                    cy={by - bh - roofH * 0.4 - smokeRise}
                    r={minDim * 0.007}
                    fill="#ffffff"
                    opacity={Math.max(0, 0.35 * (1 - smokeRise / (minDim * 0.06)))}
                  />
                  {/* House wall */}
                  <rect
                    x={bx - bw / 2}
                    y={by - bh}
                    width={bw}
                    height={bh + minDim * 0.03}
                    fill={palette.hex.primary}
                  />
                  {/* Pitched paper roof */}
                  <polygon
                    points={`${bx},${by - bh - roofH} ${bx - bw * 0.62},${by - bh} ${bx + bw * 0.62},${by - bh}`}
                    fill="#ffffff"
                  />
                  {/* Glowing warm windows */}
                  {warmWindows && (
                    <>
                      <rect
                        x={bx - bw * 0.28}
                        y={by - bh * 0.72}
                        width={bw * 0.22}
                        height={bh * 0.26}
                        rx={minDim * 0.002}
                        fill="#ffd46e"
                        opacity={windowGlow}
                      />
                      <rect
                        x={bx + bw * 0.06}
                        y={by - bh * 0.72}
                        width={bw * 0.22}
                        height={bh * 0.26}
                        rx={minDim * 0.002}
                        fill="#ffd46e"
                        opacity={windowGlow}
                      />
                    </>
                  )}
                </g>
              );
            })}

          {/* Crisp white foreground trees on right/left */}
          {[0.14, 0.2, 0.56, 0.72, 0.77, 0.85].map((xNorm, idx) => {
            const tx = width * xNorm;
            const ty = horizonBase + height * 0.14;
            const th = minDim * (0.075 + (idx % 3) * 0.025);
            const tw = th * 0.44;
            return (
              <g key={`ft-${idx}`}>
                <polygon
                  points={`${tx},${ty - th} ${tx - tw * 0.7},${ty - th * 0.42} ${tx + tw * 0.7},${ty - th * 0.42}`}
                  fill={hillFront}
                />
                <polygon
                  points={`${tx},${ty - th * 0.64} ${tx - tw},${ty} ${tx + tw},${ty}`}
                  fill={hillFront}
                />
              </g>
            );
          })}

          <path
            d={`M ${-width * 0.08} ${horizonBase + height * 0.15} Q ${width * 0.28} ${horizonBase + height * 0.06} ${width * 0.62} ${horizonBase + height * 0.14} Q ${width * 0.86} ${horizonBase + height * 0.18} ${width * 1.08} ${horizonBase + height * 0.11} L ${width * 1.08} ${height * 1.05} L ${-width * 0.08} ${height * 1.05} Z`}
            fill={hillFront}
          />
        </g>

        {/* Layer 4: Foreground pure white snow slope */}
        <g filter="url(#m33-paper-shadow)">
          <path
            d={`M ${-width * 0.05} ${horizonBase + height * 0.22} Q ${width * 0.35} ${horizonBase + height * 0.27} ${width * 0.72} ${horizonBase + height * 0.19} Q ${width * 0.9} ${horizonBase + height * 0.17} ${width * 1.05} ${horizonBase + height * 0.22} L ${width * 1.05} ${height * 1.05} L ${-width * 0.05} ${height * 1.05} Z`}
            fill={hillNear}
          />
        </g>

        {/* Seamless falling winter snow */}
        {snowFlakes.map((s, idx) => {
          const yNorm = (s.y + progress * s.speed) % 1;
          const xPos = s.x * width + Math.sin(theta + s.phase) * s.swayAmp;
          return (
            <circle
              key={`sn-${idx}`}
              cx={xPos}
              cy={yNorm * height}
              r={s.r}
              fill="#ffffff"
              opacity={s.alpha}
            />
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

