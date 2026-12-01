import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { masterCompositionSchema } from '../../config/masterRegistry';
import { THEMES } from '../../config/themes';
import { getCircularPhase, getOverlayBackground } from '../../utils/loopMath';
import { createSeededRandom } from '../../utils/noiseAndRandom';

export const snowfallOverlaySchema = masterCompositionSchema.extend({
  flakeCount: z.number().int().min(30).max(320).default(140),
  windDrift: z.number().min(-1.5).max(1.5).default(0.25),
  bokehBlur: z.number().min(0).max(1).default(0.65),
});

export type SnowfallOverlayProps = z.infer<typeof snowfallOverlaySchema>;

interface SnowFlakeSeed {
  baseX: number;
  baseY: number;
  radius: number;
  fallCycles: number;
  swayAmp: number;
  swayFreq: number;
  phaseOffset: number;
  opacity: number;
  layer: 'far' | 'mid' | 'near';
  isCrystal: boolean;
  spinCycles: number;
}

const CRYSTAL_PATHS = [
  'M 0 -1 L 0 1 M -0.866 -0.5 L 0.866 0.5 M -0.866 0.5 L 0.866 -0.5',
  'M -0.22 -0.68 L 0 -0.45 L 0.22 -0.68 M -0.22 0.68 L 0 0.45 L 0.22 0.68',
].join(' ');

export const SnowfallOverlayMaster: React.FC<SnowfallOverlayProps> = ({
  theme,
  bgMode = 'alpha',
  flakeCount,
  windDrift,
  bokehBlur,
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const palette = THEMES[theme];
  const minDim = Math.min(width, height);
  const isGreenScreen = bgMode === 'greenScreen';
  const { progress, theta } = getCircularPhase(frame, durationInFrames);

  const flakes = useMemo<SnowFlakeSeed[]>(() => {
    const rng = createSeededRandom(20261204 + flakeCount * 13);
    return Array.from({ length: flakeCount }, (_, idx) => {
      const bucket = idx % 10;
      const layer: SnowFlakeSeed['layer'] =
        bucket < 4 ? 'far' : bucket < 8 ? 'mid' : 'near';
      const fallCycles = layer === 'far' ? 1 : layer === 'mid' ? 2 : 3;
      const baseRadius =
        layer === 'far'
          ? 0.0022 + rng() * 0.002
          : layer === 'mid'
            ? 0.0042 + rng() * 0.0038
            : 0.0085 + rng() * 0.0085;

      return {
        baseX: rng(),
        baseY: rng(),
        radius: baseRadius,
        fallCycles,
        swayAmp: (0.008 + rng() * 0.022) * (layer === 'near' ? 1.35 : 0.9),
        swayFreq: layer === 'far' ? 1 : 2,
        phaseOffset: rng() * Math.PI * 2,
        opacity:
          layer === 'far'
            ? 0.42 + rng() * 0.25
            : layer === 'mid'
              ? 0.62 + rng() * 0.25
              : 0.8 + rng() * 0.2,
        layer,
        isCrystal: bokehBlur < 0.4 && layer === 'near',
        spinCycles: rng() > 0.5 ? 1 : -1,
      };
    });
  }, [flakeCount, bokehBlur]);

  // Integer cycle multiplier keeps start and end frames mathematically identical.
  const windCycles = Math.round(windDrift * 2);
  const pad = minDim * 0.08;
  const spanW = width + pad * 2;
  const spanH = height + pad * 2;
  const snowColor = palette.hex.highlight;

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
          <radialGradient id="snowSoftGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={snowColor} stopOpacity="1" />
            <stop
              offset={isGreenScreen ? '62%' : '42%'}
              stopColor={snowColor}
              stopOpacity={isGreenScreen ? '0.92' : '0.68'}
            />
            <stop offset="100%" stopColor={snowColor} stopOpacity="0" />
          </radialGradient>
        </defs>

        {flakes.map((flake, idx) => {
          const sway =
            Math.sin(theta * flake.swayFreq + flake.phaseOffset) * flake.swayAmp;
          const wrappedX = (((flake.baseX + progress * windCycles + sway) % 1) + 1) % 1;
          const wrappedY = (((flake.baseY + progress * flake.fallCycles) % 1) + 1) % 1;

          const cx = wrappedX * spanW - pad;
          const cy = wrappedY * spanH - pad;
          const r = flake.radius * minDim;
          const drawRadius =
            !isGreenScreen && bokehBlur > 0.35
              ? r * (1 + bokehBlur * 0.65)
              : r;
          const effectiveOpacity = isGreenScreen
            ? Math.min(1, flake.opacity + 0.14)
            : flake.opacity;

          if (flake.isCrystal) {
            const rotDeg = progress * 360 * flake.spinCycles;
            const cSize = r * 1.45;
            return (
              <g
                key={idx}
                transform={`translate(${cx.toFixed(2)}, ${cy.toFixed(2)}) rotate(${rotDeg.toFixed(2)}) scale(${cSize.toFixed(2)})`}
                opacity={effectiveOpacity}
              >
                <path
                  d={CRYSTAL_PATHS}
                  stroke={snowColor}
                  strokeWidth={0.14}
                  strokeLinecap="round"
                  fill="none"
                />
              </g>
            );
          }

          return (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r={drawRadius}
              fill={
                isGreenScreen || bokehBlur < 0.28
                  ? snowColor
                  : 'url(#snowSoftGrad)'
              }
              opacity={effectiveOpacity}
            />
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

