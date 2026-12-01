import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { z } from 'zod';
import { masterCompositionSchema } from '../../config/masterRegistry';
import { THEMES } from '../../config/themes';
import { getOverlayBackground } from '../../utils/loopMath';
import { easeOutSwiss } from '../../utils/loopMath';

export const promoBadgeSchema = masterCompositionSchema.extend({
  badgeShape: z
    .enum(['ribbonSeal', 'starBurst', 'giftTag'])
    .default('ribbonSeal'),
  size: z.number().min(200).max(800).default(420),
  pulseGlow: z.boolean().default(true),
});

export type PromoBadgeProps = z.infer<typeof promoBadgeSchema>;

const buildStarBurstPoints = (
  points: number,
  outerR: number,
  innerR: number
): string => {
  const coords: string[] = [];
  const total = points * 2;
  for (let i = 0; i < total; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i / total) * Math.PI * 2 - Math.PI / 2;
    coords.push(
      `${(Math.cos(angle) * r).toFixed(2)},${(Math.sin(angle) * r).toFixed(2)}`
    );
  }
  return coords.join(' ');
};

export const PromoBadgeMaster: React.FC<PromoBadgeProps> = ({
  theme,
  bgMode = 'alpha',
  badgeShape,
  size,
  pulseGlow,
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const palette = THEMES[theme];
  const minDim = Math.min(width, height);
  const scaleFactor = (size / 420) * (minDim / 1080);

  const inFrames = 24;
  const outStart = durationInFrames - 24;
  const reveal =
    frame < inFrames
      ? easeOutSwiss(
          interpolate(frame, [0, inFrames], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })
        )
      : frame > outStart
        ? easeOutSwiss(
            interpolate(frame, [outStart, durationInFrames - 1], [1, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })
          )
        : 1;

  const pulseWave = pulseGlow
    ? 1 + Math.sin(((frame - inFrames) / 36) * Math.PI * 2) * 0.028 * reveal
    : 1;
  const finalScale = reveal * pulseWave;

  const ribbonDrop = easeOutSwiss(
    interpolate(frame, [8, inFrames + 12], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
  );
  const ribbonLift =
    frame > outStart - 6
      ? easeOutSwiss(
          interpolate(frame, [outStart - 6, durationInFrames - 6], [1, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })
        )
      : 1;
  const tailReveal = Math.min(ribbonDrop, ribbonLift);

  const svgSize = 560;
  const half = svgSize / 2;
  const scallopPath = buildStarBurstPoints(20, 185, 166);
  const burstPath = buildStarBurstPoints(16, 195, 148);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: getOverlayBackground(bgMode),
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <svg
        width={svgSize * scaleFactor}
        height={svgSize * scaleFactor}
        viewBox={`0 0 ${svgSize} ${svgSize}`}
        style={{
          overflow: 'visible',
          transform: `scale(${finalScale.toFixed(4)})`,
        }}
      >
        {badgeShape === 'ribbonSeal' && (
          <g transform={`translate(${half}, ${half - 24})`}>
            {/* Twin swallowtail hanging ribbons */}
            <g transform={`scale(1, ${Math.max(0.01, tailReveal).toFixed(4)})`}>
              <polygon
                points="-95,85 -22,85 -22,255 -58,215 -95,255"
                fill={palette.hex.primary}
                stroke={palette.hex.accent}
                strokeWidth={5}
              />
              <polygon
                points="22,85 95,85 95,255 58,215 22,255"
                fill={palette.hex.primary}
                stroke={palette.hex.accent}
                strokeWidth={5}
              />
            </g>
            {/* Scalloped medallion */}
            <polygon
              points={scallopPath}
              fill={palette.hex.primary}
              stroke={palette.hex.accent}
              strokeWidth={7}
              strokeLinejoin="round"
            />
            <circle
              cx={0}
              cy={0}
              r={146}
              fill={palette.hex.surface}
              stroke={palette.hex.highlight}
              strokeWidth={4}
            />
            <circle
              cx={0}
              cy={0}
              r={128}
              fill="none"
              stroke={palette.hex.accent}
              strokeWidth={3}
              strokeDasharray="10 8"
            />
          </g>
        )}

        {badgeShape === 'starBurst' && (
          <g transform={`translate(${half}, ${half})`}>
            <polygon
              points={burstPath}
              fill={palette.hex.accent}
              stroke={palette.hex.highlight}
              strokeWidth={6}
              strokeLinejoin="round"
            />
            <circle
              cx={0}
              cy={0}
              r={126}
              fill={palette.hex.background}
              stroke={palette.hex.highlight}
              strokeWidth={5}
            />
            <circle
              cx={0}
              cy={0}
              r={108}
              fill="none"
              stroke={palette.hex.secondary}
              strokeWidth={2.5}
            />
          </g>
        )}

        {badgeShape === 'giftTag' && (
          <g transform={`translate(${half}, ${half}) rotate(-8)`}>
            {/* Hanging gold cord */}
            <line
              x1={0}
              y1={-215}
              x2={0}
              y2={-142}
              stroke={palette.hex.accent}
              strokeWidth={7}
              strokeLinecap="round"
            />
            {/* Chamfered retail tag body */}
            <polygon
              points="-118,-95 0,-185 118,-95 118,175 -118,175"
              fill={palette.hex.surface}
              stroke={palette.hex.accent}
              strokeWidth={7}
              strokeLinejoin="round"
            />
            <polygon
              points="-98,-84 0,-160 98,-84 98,154 -98,154"
              fill="none"
              stroke={palette.hex.secondary}
              strokeWidth={3}
            />
            <circle
              cx={0}
              cy={-124}
              r={18}
              fill={getOverlayBackground(bgMode) === 'transparent' ? palette.hex.background : getOverlayBackground(bgMode)}
              stroke={palette.hex.accent}
              strokeWidth={6}
            />
          </g>
        )}
      </svg>
    </AbsoluteFill>
  );
};

