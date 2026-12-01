import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { masterCompositionSchema } from '../../config/masterRegistry';
import { THEMES } from '../../config/themes';
import { getCircularPhase, getOverlayBackground } from '../../utils/loopMath';
import { createSeededRandom } from '../../utils/noiseAndRandom';

export const sparkleDustSchema = masterCompositionSchema.extend({
  particleCount: z.number().int().min(30).max(280).default(160),
  direction: z.enum(['upward', 'ambient', 'swirl']).default('upward'),
  twinkleSpeed: z.number().min(0.5).max(6).default(2.0),
});

export type SparkleDustProps = z.infer<typeof sparkleDustSchema>;

interface SparkleSeed {
  baseX: number;
  baseY: number;
  size: number;
  riseCycles: number;
  phaseOffset: number;
  isStarburst: boolean;
  orbitRadius: number;
  swirlRadius: number;
  tintMix: number;
}

const STARBURST_PATH =
  'M 0 -1 L 0.18 -0.18 L 1 0 L 0.18 0.18 L 0 1 L -0.18 0.18 L -1 0 L -0.18 -0.18 Z';

export const SparkleDustMaster: React.FC<SparkleDustProps> = ({
  theme,
  bgMode = 'alpha',
  particleCount,
  direction,
  twinkleSpeed,
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const palette = THEMES[theme];
  const minDim = Math.min(width, height);
  const isGreenScreen = bgMode === 'greenScreen';
  const { progress, theta } = getCircularPhase(frame, durationInFrames);

  const particles = useMemo<SparkleSeed[]>(() => {
    const rng = createSeededRandom(20261205 + particleCount * 19);
    return Array.from({ length: particleCount }, (_, idx) => {
      const isStarburst =
        direction === 'ambient' ? idx % 2 === 0 : idx % 4 === 0;
      return {
        baseX: rng(),
        baseY: rng(),
        size: isStarburst ? 0.008 + rng() * 0.014 : 0.0022 + rng() * 0.0045,
        riseCycles: rng() > 0.45 ? 1 : 2,
        phaseOffset: rng() * Math.PI * 2,
        isStarburst,
        orbitRadius: 0.015 + rng() * 0.035,
        swirlRadius: 0.12 + rng() * 0.28,
        tintMix: rng(),
      };
    });
  }, [particleCount, direction]);

  const intTwinkle = Math.max(1, Math.round(twinkleSpeed));
  const pad = minDim * 0.06;
  const spanW = width + pad * 2;
  const spanH = height + pad * 2;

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
          <radialGradient id="sparkleGlowGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={palette.hex.highlight} stopOpacity="1" />
            <stop offset="55%" stopColor={palette.hex.accent} stopOpacity="0.85" />
            <stop offset="100%" stopColor={palette.hex.accent} stopOpacity="0" />
          </radialGradient>
        </defs>

        {particles.map((particle, idx) => {
          let nx = particle.baseX;
          let ny = particle.baseY;

          if (direction === 'upward') {
            ny = (((particle.baseY - progress * particle.riseCycles) % 1) + 1) % 1;
            nx =
              (((particle.baseX + Math.sin(theta + particle.phaseOffset) * 0.025) %
                1) +
                1) %
              1;
          } else if (direction === 'ambient') {
            nx =
              particle.baseX +
              Math.cos(theta + particle.phaseOffset) * particle.orbitRadius;
            ny =
              particle.baseY +
              Math.sin(theta + particle.phaseOffset) * particle.orbitRadius;
          } else {
            // Closed Lissajous ribbon path repeats seamlessly at theta = 2*PI.
            const tLoop = theta + particle.phaseOffset;
            nx =
              0.5 +
              Math.sin(tLoop) * particle.swirlRadius * 1.15 +
              Math.cos(tLoop * 2) * 0.06;
            ny =
              0.5 +
              Math.sin(tLoop * 2 + 0.6) * particle.swirlRadius * 0.65 +
              (particle.baseY - 0.5) * 0.25;
          }

          const cx = nx * spanW - pad;
          const cy = ny * spanH - pad;
          const twinkleWave =
            0.5 + 0.5 * Math.sin(theta * intTwinkle + particle.phaseOffset);
          const minOpacity = isGreenScreen ? 0.45 : 0.2;
          const opacity = minOpacity + (1 - minOpacity) * twinkleWave;
          const radius = particle.size * minDim * (0.65 + 0.45 * twinkleWave);
          const color =
            particle.tintMix > 0.55 ? palette.hex.highlight : palette.hex.accent;

          if (particle.isStarburst) {
            const rotDeg = Math.sin(theta + particle.phaseOffset) * 28;
            return (
              <g
                key={idx}
                transform={`translate(${cx.toFixed(2)}, ${cy.toFixed(2)}) rotate(${rotDeg.toFixed(2)}) scale(${radius.toFixed(2)})`}
                opacity={opacity}
              >
                <path d={STARBURST_PATH} fill={color} />
              </g>
            );
          }

          return (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r={radius}
              fill={isGreenScreen ? color : 'url(#sparkleGlowGrad)'}
              opacity={opacity}
            />
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

