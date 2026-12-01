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
import { easeOutSwiss, getOverlayBackground } from '../../utils/loopMath';

export const holidayLowerThirdSchema = masterCompositionSchema.extend({
  layout: z.enum(['pillBar', 'splitCard', 'sleekLine']).default('pillBar'),
  accentDot: z.boolean().default(true),
  barWidth: z.number().min(500).max(1600).default(960),
});

export type HolidayLowerThirdProps = z.infer<typeof holidayLowerThirdSchema>;

export const HolidayLowerThirdMaster: React.FC<HolidayLowerThirdProps> = ({
  theme,
  bgMode = 'alpha',
  layout,
  accentDot,
  barWidth,
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const palette = THEMES[theme];
  const minDim = Math.min(width, height);
  const scale = minDim / 1080;
  const isGreenScreen = bgMode === 'greenScreen';

  const enterEnd = 28;
  const exitStart = durationInFrames - 30;
  const reveal =
    frame < enterEnd
      ? easeOutSwiss(
          interpolate(frame, [0, enterEnd], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })
        )
      : frame > exitStart
        ? easeOutSwiss(
            interpolate(frame, [exitStart, durationInFrames - 1], [1, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })
          )
        : 1;

  const holdSheen = interpolate(
    frame,
    [enterEnd, durationInFrames - enterEnd],
    [-40, 140],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  const scaledW = (barWidth / 2) * scale;
  const barH = 128 * scale;
  const leftMargin = width * 0.06;
  const bottomMargin = height * 0.09;

  const plateColor = isGreenScreen
    ? palette.hex.surface
    : oklchToRgba(palette.oklch.surface, 0.94);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: getOverlayBackground(bgMode),
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: leftMargin,
          bottom: bottomMargin,
          opacity: reveal < 0.02 ? 0 : 1,
        }}
      >
        {layout === 'pillBar' && (
          <div
            style={{
              width: Math.max(0, scaledW * reveal),
              height: barH,
              borderRadius: barH / 2,
              backgroundColor: plateColor,
              border: `${3 * scale}px solid ${palette.hex.accent}`,
              overflow: 'hidden',
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              paddingLeft: 26 * scale,
              boxSizing: 'border-box',
            }}
          >
            {accentDot && (
              <svg
                width={52 * scale}
                height={52 * scale}
                viewBox="0 0 64 64"
                style={{
                  flexShrink: 0,
                  opacity: interpolate(reveal, [0.3, 1], [0, 1], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  }),
                }}
              >
                <circle cx="32" cy="32" r="28" fill={palette.hex.primary} />
                <path
                  d="M32 10 L36.5 27.5 L54 32 L36.5 36.5 L32 54 L27.5 36.5 L10 32 L27.5 27.5 Z"
                  fill={palette.hex.highlight}
                />
              </svg>
            )}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: `linear-gradient(110deg, transparent ${holdSheen - 18}%, ${oklchToRgba(palette.oklch.highlight, 0.16)} ${holdSheen}%, transparent ${holdSheen + 18}%)`,
                pointerEvents: 'none',
              }}
            />
          </div>
        )}

        {layout === 'splitCard' && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 8 * scale,
            }}
          >
            <div
              style={{
                width: Math.max(0, scaledW * 0.48 * reveal),
                height: 44 * scale,
                borderRadius: 10 * scale,
                backgroundColor: palette.hex.accent,
                display: 'flex',
                alignItems: 'center',
                paddingLeft: 18 * scale,
                overflow: 'hidden',
              }}
            >
              {accentDot && (
                <div
                  style={{
                    width: 14 * scale,
                    height: 14 * scale,
                    borderRadius: '50%',
                    backgroundColor: palette.hex.background,
                  }}
                />
              )}
            </div>
            <div
              style={{
                width: Math.max(0, scaledW * reveal),
                height: 92 * scale,
                borderRadius: 14 * scale,
                backgroundColor: plateColor,
                borderLeft: `${8 * scale}px solid ${palette.hex.primary}`,
                borderTop: `${2 * scale}px solid ${palette.hex.secondary}`,
                borderRight: `${2 * scale}px solid ${palette.hex.secondary}`,
                borderBottom: `${2 * scale}px solid ${palette.hex.secondary}`,
                boxSizing: 'border-box',
              }}
            />
          </div>
        )}

        {layout === 'sleekLine' && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 18 * scale,
            }}
          >
            <div
              style={{
                width: 8 * scale,
                height: barH * 1.05 * reveal,
                borderRadius: 4 * scale,
                backgroundColor: palette.hex.accent,
              }}
            />
            <div
              style={{
                width: Math.max(0, scaledW * reveal),
                height: barH,
                backgroundColor: plateColor,
                borderTop: `${2.5 * scale}px solid ${palette.hex.accent}`,
                borderBottom: `${2.5 * scale}px solid ${palette.hex.secondary}`,
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: `linear-gradient(105deg, transparent ${holdSheen - 15}%, ${oklchToRgba(palette.oklch.accent, 0.18)} ${holdSheen}%, transparent ${holdSheen + 15}%)`,
                }}
              />
            </div>
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

