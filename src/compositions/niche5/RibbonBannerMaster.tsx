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
import { easeOutSwiss, getOverlayBackground } from '../../utils/loopMath';

export const ribbonBannerSchema = masterCompositionSchema.extend({
  bannerWidth: z.number().min(800).max(2400).default(1680),
  trimThickness: z.number().min(1).max(10).default(4),
  foldEnds: z.boolean().default(true),
});

export type RibbonBannerProps = z.infer<typeof ribbonBannerSchema>;

export const RibbonBannerMaster: React.FC<RibbonBannerProps> = ({
  theme,
  bgMode = 'alpha',
  bannerWidth,
  trimThickness,
  foldEnds,
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const palette = THEMES[theme];
  const scale = Math.min(width, height) / 1080;

  const inFrames = 30;
  const outStart = durationInFrames - 30;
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

  const tailReveal =
    frame < inFrames + 12
      ? easeOutSwiss(
          interpolate(frame, [10, inFrames + 12], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })
        )
      : frame > outStart - 8
        ? easeOutSwiss(
            interpolate(frame, [outStart - 8, durationInFrames - 6], [1, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })
          )
        : 1;

  const sheenCenter = interpolate(
    frame,
    [inFrames, durationInFrames - inFrames],
    [-20, 120],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  const cx = width / 2;
  const cy = height * 0.84;
  const mainW = Math.min(width * 0.82, bannerWidth * 0.85 * scale) * reveal;
  const mainH = 128 * scale;
  const trim = trimThickness * scale;
  const halfW = mainW / 2;
  const halfH = mainH / 2;

  const tailSpan = 140 * scale * tailReveal;
  const dropOffset = 26 * scale;
  const foldBackW = 44 * scale;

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
          <linearGradient id="ribbonSheenGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset={`${sheenCenter - 14}%`} stopColor={palette.hex.highlight} stopOpacity="0" />
            <stop offset={`${sheenCenter}%`} stopColor={palette.hex.highlight} stopOpacity="0.24" />
            <stop offset={`${sheenCenter + 14}%`} stopColor={palette.hex.highlight} stopOpacity="0" />
          </linearGradient>
        </defs>

        {reveal > 0.01 && (
          <g transform={`translate(${cx}, ${cy})`}>
            {/* 3D Swallowtail folded end ribbons behind main banner */}
            {foldEnds && tailReveal > 0.02 && (
              <g>
                {/* Left swallowtail & under-fold shadow */}
                <polygon
                  points={`${-halfW + foldBackW},${-halfH + dropOffset} ${-halfW - tailSpan},${-halfH + dropOffset} ${-halfW - tailSpan + 40 * scale},${dropOffset} ${-halfW - tailSpan},${halfH + dropOffset} ${-halfW + foldBackW},${halfH + dropOffset}`}
                  fill={palette.hex.surface}
                  stroke={palette.hex.accent}
                  strokeWidth={trim}
                  strokeLinejoin="round"
                />
                <polygon
                  points={`${-halfW},${halfH} ${-halfW + foldBackW},${halfH + dropOffset} ${-halfW + foldBackW},${halfH}`}
                  fill={palette.hex.background}
                />

                {/* Right swallowtail & under-fold shadow */}
                <polygon
                  points={`${halfW - foldBackW},${-halfH + dropOffset} ${halfW + tailSpan},${-halfH + dropOffset} ${halfW + tailSpan - 40 * scale},${dropOffset} ${halfW + tailSpan},${halfH + dropOffset} ${halfW - foldBackW},${halfH + dropOffset}`}
                  fill={palette.hex.surface}
                  stroke={palette.hex.accent}
                  strokeWidth={trim}
                  strokeLinejoin="round"
                />
                <polygon
                  points={`${halfW},${halfH} ${halfW - foldBackW},${halfH + dropOffset} ${halfW - foldBackW},${halfH}`}
                  fill={palette.hex.background}
                />
              </g>
            )}

            {/* Main center ribbon strip */}
            {foldEnds ? (
              <g>
                <rect
                  x={-halfW}
                  y={-halfH}
                  width={mainW}
                  height={mainH}
                  rx={6 * scale}
                  fill={palette.hex.primary}
                />
                <rect
                  x={-halfW}
                  y={-halfH}
                  width={mainW}
                  height={mainH}
                  rx={6 * scale}
                  fill="url(#ribbonSheenGrad)"
                />
                <line
                  x1={-halfW}
                  y1={-halfH + trim * 2.2}
                  x2={halfW}
                  y2={-halfH + trim * 2.2}
                  stroke={palette.hex.accent}
                  strokeWidth={trim}
                />
                <line
                  x1={-halfW}
                  y1={halfH - trim * 2.2}
                  x2={halfW}
                  y2={halfH - trim * 2.2}
                  stroke={palette.hex.accent}
                  strokeWidth={trim}
                />
              </g>
            ) : (
              /* Architectural slanted ribbon bar for foldEnds: false */
              <g>
                <polygon
                  points={`${-halfW + 32 * scale},${-halfH} ${halfW + 32 * scale},${-halfH} ${halfW - 32 * scale},${halfH} ${-halfW - 32 * scale},${halfH}`}
                  fill={palette.hex.surface}
                  stroke={palette.hex.accent}
                  strokeWidth={trim}
                />
                <polygon
                  points={`${-halfW + 32 * scale},${-halfH} ${halfW + 32 * scale},${-halfH} ${halfW - 32 * scale},${halfH} ${-halfW - 32 * scale},${halfH}`}
                  fill="url(#ribbonSheenGrad)"
                />
              </g>
            )}
          </g>
        )}
      </svg>
    </AbsoluteFill>
  );
};

