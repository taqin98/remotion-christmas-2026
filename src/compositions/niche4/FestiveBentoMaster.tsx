import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { masterCompositionSchema } from '../../config/masterRegistry';
import { THEMES } from '../../config/themes';
import { oklchToRgba } from '../../utils/colorMath';
import { getCircularPhase } from '../../utils/loopMath';

export const festiveBentoSchema = masterCompositionSchema.extend({
  columns: z.number().int().min(3).max(8).default(6),
  rows: z.number().int().min(2).max(6).default(4),
  cornerRadius: z.number().min(4).max(48).default(20),
  centerClear: z.boolean().default(true),
});

export type FestiveBentoProps = z.infer<typeof festiveBentoSchema>;

const StarMotif: React.FC<{ size: number; color: string }> = ({
  size,
  color,
}) => (
  <svg width={size} height={size} viewBox="0 0 40 40">
    <path
      d="M20 2 L23.5 16.5 L38 20 L23.5 23.5 L20 38 L16.5 23.5 L2 20 L16.5 16.5 Z"
      fill={color}
    />
  </svg>
);

export const FestiveBentoMaster: React.FC<FestiveBentoProps> = ({
  theme,
  columns,
  rows,
  cornerRadius,
  centerClear,
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const palette = THEMES[theme];
  const minDim = Math.min(width, height);
  const { theta, cosTheta } = getCircularPhase(frame, durationInFrames);

  const isVertical = height > width;
  const effCols = isVertical ? Math.max(3, rows) : columns;
  const effRows = isVertical ? Math.max(4, columns) : rows;

  const outerPad = minDim * 0.055;
  const gap = minDim * 0.016;
  const gridW = width - outerPad * 2;
  const gridH = height - outerPad * 2;
  const cardW = (gridW - gap * (effCols - 1)) / effCols;
  const cardH = (gridH - gap * (effRows - 1)) / effRows;
  const radius = cornerRadius * (minDim / 1080);

  const centerColMin = Math.floor((effCols - 2) / 2);
  const centerColMax = Math.ceil(effCols / 2);
  const centerRowMin = Math.floor((effRows - 2) / 2);
  const centerRowMax = Math.ceil(effRows / 2);

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at ${50 + cosTheta * 10}% 45%, ${oklchToRgba(palette.oklch.surface, 1)} 0%, ${oklchToRgba(palette.oklch.background, 1)} 76%)`,
        padding: outerPad,
      }}
    >
      <div
        style={{
          position: 'relative',
          width: gridW,
          height: gridH,
          display: 'grid',
          gridTemplateColumns: `repeat(${effCols}, 1fr)`,
          gridTemplateRows: `repeat(${effRows}, 1fr)`,
          gap,
        }}
      >
        {Array.from({ length: effRows }, (_, r) =>
          Array.from({ length: effCols }, (__, c) => {
            const isCenterZone =
              centerClear &&
              c >= centerColMin &&
              c <= centerColMax &&
              r >= centerRowMin &&
              r <= centerRowMax;

            const phaseOffset = r * 0.75 + c * 0.55;
            const pulse = 0.5 + 0.5 * Math.sin(theta * 2 + phaseOffset);
            const scaleVal = isCenterZone ? 1 : 0.96 + 0.04 * pulse;
            const borderAlpha = isCenterZone ? 0.14 : 0.2 + 0.35 * pulse;
            const fillAlpha = isCenterZone ? 0.08 : 0.28 + 0.28 * pulse;
            const isAccentTile = !isCenterZone && (r * effCols + c) % 5 === 0;

            return (
              <div
                key={`${r}-${c}`}
                style={{
                  borderRadius: radius,
                  backgroundColor: isAccentTile
                    ? oklchToRgba(palette.oklch.primary, fillAlpha * 0.95)
                    : oklchToRgba(palette.oklch.surface, fillAlpha),
                  border: `${Math.max(1.5, minDim * 0.0014)}px solid ${oklchToRgba(palette.oklch.accent, borderAlpha)}`,
                  transform: `scale(${scaleVal.toFixed(4)})`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                {isAccentTile && (
                  <div style={{ opacity: 0.45 + 0.45 * pulse }}>
                    <StarMotif
                      size={Math.min(cardW, cardH) * 0.24}
                      color={palette.hex.accent}
                    />
                  </div>
                )}
              </div>
            );
          })
        )}

        {/* Unified clean central copy-space hero panel */}
        {centerClear && (
          <div
            style={{
              position: 'absolute',
              left: centerColMin * (cardW + gap),
              top: centerRowMin * (cardH + gap),
              width:
                (centerColMax - centerColMin + 1) * cardW +
                (centerColMax - centerColMin) * gap,
              height:
                (centerRowMax - centerRowMin + 1) * cardH +
                (centerRowMax - centerRowMin) * gap,
              borderRadius: radius * 1.2,
              backgroundColor: oklchToRgba(palette.oklch.background, 0.72),
              border: `${Math.max(2, minDim * 0.0018)}px solid ${oklchToRgba(palette.oklch.accent, 0.52)}`,
              boxShadow: `0 0 ${minDim * 0.04}px ${oklchToRgba(palette.oklch.accent, 0.14)}`,
            }}
          />
        )}
      </div>
    </AbsoluteFill>
  );
};

