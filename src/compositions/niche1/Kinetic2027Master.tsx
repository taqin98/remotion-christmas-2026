import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { masterCompositionSchema } from '../../config/masterRegistry';
import { THEMES } from '../../config/themes';
import { oklchToRgba } from '../../utils/colorMath';
import { getCircularPhase } from '../../utils/loopMath';

export const kinetic2027Schema = masterCompositionSchema.extend({
  rows: z.number().int().min(3).max(8).default(5),
  slantAngle: z.number().min(-20).max(20).default(-6),
  shimmerStrength: z.number().min(0).max(1).default(0.7),
});

export type Kinetic2027Props = z.infer<typeof kinetic2027Schema>;

const FourPointStar: React.FC<{ size: number; color: string }> = ({
  size,
  color,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    style={{ flexShrink: 0, display: 'block' }}
  >
    <path
      d="M32 2 L38.5 25.5 L62 32 L38.5 38.5 L32 62 L25.5 38.5 L2 32 L25.5 25.5 Z"
      fill={color}
    />
  </svg>
);

export const Kinetic2027Master: React.FC<Kinetic2027Props> = ({
  theme,
  rows,
  slantAngle,
  shimmerStrength,
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const palette = THEMES[theme];
  const minDim = Math.min(width, height);
  const maxDim = Math.max(width, height);
  const { progress, theta, cosTheta, sinTheta } = getCircularPhase(
    frame,
    durationInFrames
  );

  // Oversized container covers 16:9 and 9:16 corners under rotation.
  const canvasSpan = maxDim * 1.55;
  const rowHeight = canvasSpan / Math.max(4, rows + 1.2);
  const fontSize = Math.round(rowHeight * 0.66);
  const tileWidth = Math.round(fontSize * 3.15);
  const starSize = Math.round(fontSize * 0.34);
  const tileCount = Math.ceil(canvasSpan / tileWidth) + 6;
  const isWaveMode = Math.abs(slantAngle) < 0.01;

  const shimmerShift = cosTheta * 28;
  const shimmerElevation = sinTheta * 14;

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at ${50 + shimmerShift * 0.4}% ${50 + shimmerElevation * 0.4}%, ${oklchToRgba(palette.oklch.surface, 1)} 0%, ${oklchToRgba(palette.oklch.background, 1)} 75%)`,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        fontFamily: '"Helvetica Neue", Arial, system-ui, sans-serif',
      }}
    >
      {/* Soft ambient background shimmer layer */}
      <div
        style={{
          position: 'absolute',
          inset: '-25%',
          background: `linear-gradient(120deg, transparent 35%, ${oklchToRgba(palette.oklch.accent, 0.14 * shimmerStrength)} 50%, transparent 65%)`,
          transform: `translateX(${shimmerShift}%)`,
          pointerEvents: 'none',
        }}
      />

      <div
        style={{
          width: canvasSpan,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: rowHeight * 0.14,
          transform: `rotate(${slantAngle}deg)`,
        }}
      >
        {Array.from({ length: rows }, (_, rowIndex) => {
          const isFilled = rowIndex % 2 === 0;
          const direction = rowIndex % 2 === 0 ? -1 : 1;
          const cyclesPerLoop = rowIndex % 3 === 0 ? 2 : 1;
          // Exact integer tile multiples guarantee pixel-identical seamless loops.
          const baseOffset = -tileWidth * 2;
          const loopOffset = direction * progress * tileWidth * cyclesPerLoop;
          const waveY = isWaveMode
            ? Math.sin(theta + rowIndex * 0.9) * (minDim * 0.012)
            : 0;

          return (
            <div
              key={rowIndex}
              style={{
                width: '100%',
                height: rowHeight,
                display: 'flex',
                alignItems: 'center',
                transform: `translate3d(${(baseOffset + loopOffset).toFixed(3)}px, ${waveY.toFixed(3)}px, 0)`,
              }}
            >
              {Array.from({ length: tileCount }, (_, tileIdx) => (
                <div
                  key={tileIdx}
                  style={{
                    width: tileWidth,
                    flexShrink: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-around',
                  }}
                >
                  <span
                    style={{
                      fontSize,
                      fontWeight: 800,
                      lineHeight: 0.95,
                      letterSpacing: '0.03em',
                      fontVariantNumeric: 'tabular-nums',
                      ...(isFilled
                        ? {
                            backgroundImage: `linear-gradient(115deg, ${palette.hex.highlight} 0%, ${palette.hex.accent} 45%, ${palette.hex.primary} 100%)`,
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent',
                            filter: `drop-shadow(0 0 ${minDim * 0.012}px ${oklchToRgba(palette.oklch.accent, 0.35 * shimmerStrength)})`,
                          }
                        : {
                            color: 'transparent',
                            WebkitTextStroke: `${Math.max(2, minDim * 0.0024)}px ${oklchToRgba(palette.oklch.secondary, 0.72)}`,
                          }),
                    }}
                  >
                    2027
                  </span>
                  <FourPointStar
                    size={starSize}
                    color={
                      isFilled
                        ? palette.hex.accent
                        : oklchToRgba(palette.oklch.secondary, 0.65)
                    }
                  />
                </div>
              ))}
            </div>
          );
        })}
      </div>

      {/* Edge contrast vignette */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 50% 50%, transparent 48%, ${oklchToRgba(palette.oklch.background, 0.72)} 100%)`,
          pointerEvents: 'none',
        }}
      />
    </AbsoluteFill>
  );
};

