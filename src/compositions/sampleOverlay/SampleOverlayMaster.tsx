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
import { oklchToRgba } from '../../utils/colorMath';
import {
  easeOutSwiss,
  getOverlayBackground,
} from '../../utils/loopMath';

export const sampleOverlaySchema = masterCompositionSchema.extend({
  accentWidth: z.number().min(200).max(1600).default(520),
  cornerRadius: z.number().min(0).max(80).default(28),
});

export type SampleOverlayProps = z.infer<typeof sampleOverlaySchema>;

export const SampleOverlayMaster: React.FC<SampleOverlayProps> = ({
  theme,
  bgMode = 'alpha',
  accentWidth,
  cornerRadius,
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const palette = THEMES[theme];
  const scaleFactor = Math.min(width / 3840, height / 2160);

  const inFrames = Math.min(24, Math.floor(durationInFrames * 0.2));
  const outStart = Math.max(inFrames + 1, durationInFrames - inFrames);

  const reveal =
    frame < inFrames
      ? easeOutSwiss(interpolate(frame, [0, inFrames], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
      : frame > outStart
        ? easeOutSwiss(interpolate(frame, [outStart, durationInFrames - 1], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
        : 1;

  const boxWidth = accentWidth * scaleFactor * reveal;
  const boxHeight = 148 * scaleFactor;
  const marginX = 180 * scaleFactor;
  const marginY = 160 * scaleFactor;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: getOverlayBackground(bgMode),
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: marginX,
          bottom: marginY,
          width: Math.max(0, boxWidth),
          height: boxHeight,
          borderRadius: cornerRadius * scaleFactor,
          backgroundColor: oklchToRgba(palette.oklch.surface, 0.92),
          border: `${3 * scaleFactor}px solid ${oklchToRgba(palette.oklch.accent, 0.9)}`,
          opacity: reveal,
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          paddingLeft: 28 * scaleFactor,
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            width: 12 * scaleFactor,
            height: 76 * scaleFactor,
            borderRadius: 6 * scaleFactor,
            backgroundColor: palette.hex.accent,
            marginRight: 28 * scaleFactor,
            flexShrink: 0,
          }}
        />
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 12 * scaleFactor,
            opacity: interpolate(reveal, [0.35, 1], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }),
          }}
        >
          <div
            style={{
              width: 220 * scaleFactor,
              height: 18 * scaleFactor,
              borderRadius: 9 * scaleFactor,
              backgroundColor: palette.hex.textPrimary,
            }}
          />
          <div
            style={{
              width: 140 * scaleFactor,
              height: 12 * scaleFactor,
              borderRadius: 6 * scaleFactor,
              backgroundColor: oklchToRgba(palette.oklch.secondary, 0.8),
            }}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};

