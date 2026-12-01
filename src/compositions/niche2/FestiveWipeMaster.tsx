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
import { easeWipeSymmetric, getOverlayBackground } from '../../utils/loopMath';

export const festiveWipeSchema = masterCompositionSchema.extend({
  direction: z.enum(['diagonal', 'horizontal', 'radial']).default('diagonal'),
  ribbonCount: z.number().int().min(2).max(8).default(4),
  shimmer: z.boolean().default(true),
});

export type FestiveWipeProps = z.infer<typeof festiveWipeSchema>;

const computeRibbonProgress = (
  frame: number,
  durationInFrames: number,
  index: number,
  total: number
): { coverFraction: number; isExitPhase: boolean } => {
  const midFrame = Math.floor(durationInFrames / 2);
  const maxStagger = 0.24;
  const delayNorm = total > 1 ? (index / (total - 1)) * maxStagger : 0;

  if (frame <= midFrame) {
    const enterStart = delayNorm * midFrame;
    const enterEnd = Math.max(enterStart + 1, midFrame * 0.9);
    const linear = interpolate(frame, [enterStart, enterEnd], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    return {
      coverFraction: easeWipeSymmetric(linear),
      isExitPhase: false,
    };
  }

  const exitStart = midFrame + 3 + delayNorm * midFrame * 0.45;
  const exitEnd = Math.max(exitStart + 1, durationInFrames - 2);
  const linear = interpolate(frame, [exitStart, exitEnd], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return {
    coverFraction: 1 - easeWipeSymmetric(linear),
    isExitPhase: true,
  };
};

export const FestiveWipeMaster: React.FC<FestiveWipeProps> = ({
  theme,
  bgMode = 'alpha',
  direction,
  ribbonCount,
  shimmer,
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const palette = THEMES[theme];
  const minDim = Math.min(width, height);
  const isGreenScreen = bgMode === 'greenScreen';

  const ribbonColors = [
    palette.hex.primary,
    palette.hex.accent,
    palette.hex.surface,
    palette.hex.secondary,
  ];

  if (direction === 'radial') {
    const maxRadius = Math.hypot(width, height) * 0.56;
    const layerStates = Array.from({ length: ribbonCount }, (_, idx) =>
      computeRibbonProgress(frame, durationInFrames, idx, ribbonCount)
    );
    const solidProgress = computeRibbonProgress(
      frame,
      durationInFrames,
      ribbonCount - 1,
      ribbonCount
    ).coverFraction;

    return (
      <AbsoluteFill
        style={{
          backgroundColor: getOverlayBackground(bgMode),
        }}
      >
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          style={{ display: 'block', width: '100%', height: '100%' }}
        >
          {layerStates.map((state, idx) => {
            const r =
              state.coverFraction *
              maxRadius *
              (1 + (ribbonCount - 1 - idx) * 0.08);
            const fillColor = ribbonColors[idx % ribbonColors.length];
            return (
              <circle
                key={idx}
                cx={width / 2}
                cy={height / 2}
                r={Math.max(0, r)}
                fill={fillColor}
              />
            );
          })}
          {/* Inner solid disc seals full-screen cut at peak frame */}
          <circle
            cx={width / 2}
            cy={height / 2}
            r={Math.max(0, solidProgress * maxRadius)}
            fill={palette.hex.background}
          />
          {shimmer && solidProgress > 0.02 && solidProgress < 0.99 && (
            <circle
              cx={width / 2}
              cy={height / 2}
              r={Math.max(0, solidProgress * maxRadius)}
              fill="none"
              stroke={palette.hex.highlight}
              strokeWidth={minDim * 0.008}
            />
          )}
        </svg>
      </AbsoluteFill>
    );
  }

  const isDiagonal = direction === 'diagonal';
  const spanW = isDiagonal ? Math.ceil(Math.hypot(width, height) * 1.15) : width + 40;
  const spanH = isDiagonal ? Math.ceil(Math.hypot(width, height) * 1.15) : height + 40;
  const bandHeight = spanH / ribbonCount;
  const shimmerWidth = spanW * 0.07;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: getOverlayBackground(bgMode),
      }}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ display: 'block', width: '100%', height: '100%' }}
      >
        <defs>
          <linearGradient id="wipeShimmerGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={palette.hex.highlight} stopOpacity="0" />
            <stop
              offset="50%"
              stopColor={palette.hex.highlight}
              stopOpacity={isGreenScreen ? '0.95' : '0.82'}
            />
            <stop offset="100%" stopColor={palette.hex.highlight} stopOpacity="0" />
          </linearGradient>
        </defs>

        <g
          transform={
            isDiagonal
              ? `translate(${width / 2}, ${height / 2}) rotate(-28)`
              : `translate(${width / 2}, ${height / 2})`
          }
        >
          {Array.from({ length: ribbonCount }, (_, idx) => {
            const { coverFraction, isExitPhase } = computeRibbonProgress(
              frame,
              durationInFrames,
              idx,
              ribbonCount
            );
            const xOffset = isExitPhase
              ? (1 - coverFraction) * spanW
              : -(1 - coverFraction) * spanW;
            const rectX = -spanW / 2 + xOffset;
            const rectY = -spanH / 2 + idx * bandHeight - 3;
            const rectH = bandHeight + 6;
            const color = ribbonColors[idx % ribbonColors.length];
            const shimmerOpacity = Math.sin(coverFraction * Math.PI);
            const shimmerX = isExitPhase
              ? rectX
              : rectX + spanW - shimmerWidth;

            return (
              <g key={idx}>
                <rect
                  x={rectX}
                  y={rectY}
                  width={spanW + 4}
                  height={rectH}
                  fill={color}
                />
                {shimmer && shimmerOpacity > 0.01 && (
                  <rect
                    x={shimmerX}
                    y={rectY}
                    width={shimmerWidth}
                    height={rectH}
                    fill="url(#wipeShimmerGrad)"
                    opacity={shimmerOpacity}
                  />
                )}
              </g>
            );
          })}
        </g>
      </svg>
    </AbsoluteFill>
  );
};
