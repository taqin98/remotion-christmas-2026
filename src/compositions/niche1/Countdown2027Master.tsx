import React, { useMemo } from 'react';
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
import { easeOutSwiss, getCircularPhase } from '../../utils/loopMath';
import { createSeededRandom } from '../../utils/noiseAndRandom';

export const countdown2027Schema = masterCompositionSchema.extend({
  startNumber: z.number().int().min(3).max(10).default(10),
  ringStyle: z.enum(['thinArc', 'tickDial', 'doubleHalo']).default('thinArc'),
  showProgressRing: z.boolean().default(true),
});

export type Countdown2027Props = z.infer<typeof countdown2027Schema>;

interface StarSeed {
  xPct: number;
  yPct: number;
  size: number;
  phaseOffset: number;
  orbit: number;
}

export const Countdown2027Master: React.FC<Countdown2027Props> = ({
  theme,
  startNumber,
  ringStyle,
  showProgressRing,
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const palette = THEMES[theme];
  const minDim = Math.min(width, height);
  const { theta } = getCircularPhase(frame, durationInFrames);

  const stars = useMemo<StarSeed[]>(() => {
    const rng = createSeededRandom(20270101);
    return Array.from({ length: 48 }, () => ({
      xPct: rng() * 100,
      yPct: rng() * 100,
      size: 2 + rng() * 4.5,
      phaseOffset: rng() * Math.PI * 2,
      orbit: 6 + rng() * 16,
    }));
  }, []);

  const finaleFrames = startNumber <= 5 ? 60 : 30;
  const countdownFrames = Math.max(startNumber, durationInFrames - finaleFrames);
  const isFinale = frame >= countdownFrames;

  const stepFrames = countdownFrames / startNumber;
  const stepIndex = Math.min(startNumber - 1, Math.floor(frame / stepFrames));
  const currentDigit = Math.max(1, startNumber - stepIndex);
  const localProgress = isFinale ? 1 : (frame % stepFrames) / stepFrames;

  const digitEnter = easeOutSwiss(
    interpolate(localProgress, [0, 0.28], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
  );
  const digitExit = interpolate(localProgress, [0.78, 1], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const digitOpacity = isFinale ? 0 : Math.min(digitEnter, digitExit);
  const digitScale = 0.84 + 0.16 * digitEnter - (1 - digitExit) * 0.08;

  const overallProgress = Math.min(1, frame / countdownFrames);
  const finaleProgress = isFinale
    ? Math.min(1, (frame - countdownFrames) / Math.max(1, finaleFrames - 1))
    : 0;
  const finaleEase = easeOutSwiss(
    interpolate(finaleProgress, [0, 0.38], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
  );

  const dialSize = minDim * 0.62;
  const center = dialSize / 2;
  const outerRadius = dialSize * 0.44;
  const innerRadius = dialSize * 0.37;
  const circumference = 2 * Math.PI * outerRadius;
  const ringSweep = isFinale ? 1 : 1 - localProgress;

  const shockwaveRadius = outerRadius + finaleEase * minDim * 0.22;
  const shockwaveOpacity = isFinale
    ? interpolate(finaleProgress, [0, 0.2, 0.9], [0, 0.65, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 0;

  const beadAngle = (1 - ringSweep) * Math.PI * 2 - Math.PI / 2;
  const beadX = center + Math.cos(beadAngle) * outerRadius;
  const beadY = center + Math.sin(beadAngle) * outerRadius;

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 50% 48%, ${oklchToRgba(palette.oklch.surface, 1)} 0%, ${oklchToRgba(palette.oklch.background, 1)} 68%)`,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        fontFamily: '"Helvetica Neue", Arial, system-ui, sans-serif',
      }}
    >
      {/* Ambient seamless starlight */}
      {stars.map((star, idx) => {
        const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(theta * 2 + star.phaseOffset));
        const dx = Math.cos(theta + star.phaseOffset) * star.orbit * (minDim / 2160);
        const dy = Math.sin(theta + star.phaseOffset) * star.orbit * (minDim / 2160);
        return (
          <div
            key={idx}
            style={{
              position: 'absolute',
              left: `${star.xPct}%`,
              top: `${star.yPct}%`,
              width: star.size * (minDim / 1080),
              height: star.size * (minDim / 1080),
              borderRadius: '50%',
              backgroundColor: palette.hex.highlight,
              opacity: twinkle * 0.45,
              transform: `translate(${dx}px, ${dy}px)`,
            }}
          />
        );
      })}

      {/* Central glow halo */}
      <div
        style={{
          position: 'absolute',
          width: dialSize * 1.15,
          height: dialSize * 1.15,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${oklchToRgba(palette.oklch.accent, isFinale ? 0.24 : 0.14)} 0%, transparent 66%)`,
          pointerEvents: 'none',
        }}
      />

      {showProgressRing && (
        <svg
          width={dialSize}
          height={dialSize}
          viewBox={`0 0 ${dialSize} ${dialSize}`}
          style={{ position: 'absolute', overflow: 'visible' }}
        >
          <defs>
            <linearGradient id="dialGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={palette.hex.highlight} />
              <stop offset="50%" stopColor={palette.hex.accent} />
              <stop offset="100%" stopColor={palette.hex.primary} />
            </linearGradient>
          </defs>

          {ringStyle === 'thinArc' && (
            <>
              <circle
                cx={center}
                cy={center}
                r={outerRadius}
                fill="none"
                stroke={oklchToRgba(palette.oklch.gridLine, 0.28)}
                strokeWidth={minDim * 0.0025}
              />
              <circle
                cx={center}
                cy={center}
                r={innerRadius * 0.94}
                fill="none"
                stroke={oklchToRgba(palette.oklch.secondary, 0.14)}
                strokeWidth={minDim * 0.0014}
                strokeDasharray={`${minDim * 0.006} ${minDim * 0.012}`}
              />
              {!isFinale && (
                <>
                  <circle
                    cx={center}
                    cy={center}
                    r={outerRadius}
                    fill="none"
                    stroke="url(#dialGrad)"
                    strokeWidth={minDim * 0.007}
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={circumference * (1 - ringSweep)}
                    transform={`rotate(-90 ${center} ${center})`}
                  />
                  <circle
                    cx={beadX}
                    cy={beadY}
                    r={minDim * 0.01}
                    fill={palette.hex.highlight}
                  />
                </>
              )}
            </>
          )}

          {ringStyle === 'tickDial' && (
            <>
              <circle
                cx={center}
                cy={center}
                r={innerRadius * 0.92}
                fill="none"
                stroke={oklchToRgba(palette.oklch.accent, 0.3)}
                strokeWidth={minDim * 0.002}
              />
              {Array.from({ length: 60 }, (_, tickIdx) => {
                const tickFrac = tickIdx / 60;
                const angle = tickFrac * Math.PI * 2 - Math.PI / 2;
                const isMajor = tickIdx % 5 === 0;
                const rStart = outerRadius * (isMajor ? 0.9 : 0.94);
                const rEnd = outerRadius * 1.02;
                const active = isFinale || tickFrac <= 1 - localProgress;
                return (
                  <line
                    key={tickIdx}
                    x1={center + Math.cos(angle) * rStart}
                    y1={center + Math.sin(angle) * rStart}
                    x2={center + Math.cos(angle) * rEnd}
                    y2={center + Math.sin(angle) * rEnd}
                    stroke={
                      active
                        ? palette.hex.accent
                        : oklchToRgba(palette.oklch.gridLine, 0.24)
                    }
                    strokeWidth={minDim * (isMajor ? 0.0045 : 0.0022)}
                    strokeLinecap="round"
                  />
                );
              })}
            </>
          )}

          {ringStyle === 'doubleHalo' && (
            <>
              <circle
                cx={center}
                cy={center}
                r={innerRadius}
                fill={oklchToRgba(palette.oklch.surface, 0.35)}
                stroke={oklchToRgba(palette.oklch.accent, 0.45)}
                strokeWidth={minDim * 0.0025}
              />
              <circle
                cx={center}
                cy={center}
                r={outerRadius}
                fill="none"
                stroke="url(#dialGrad)"
                strokeWidth={minDim * 0.005}
                strokeDasharray={`${circumference * 0.2} ${circumference * 0.05}`}
                transform={`rotate(${(overallProgress * 360).toFixed(2)} ${center} ${center})`}
              />
              <circle
                cx={center}
                cy={center}
                r={outerRadius * 1.07}
                fill="none"
                stroke={oklchToRgba(palette.oklch.secondary, 0.55)}
                strokeWidth={minDim * 0.0022}
                strokeDasharray={`${circumference * 0.08} ${circumference * 0.086}`}
                transform={`rotate(${(-overallProgress * 270).toFixed(2)} ${center} ${center})`}
              />
            </>
          )}

          {/* Finale shockwave + golden radial bursts */}
          {isFinale && (
            <>
              <circle
                cx={center}
                cy={center}
                r={shockwaveRadius}
                fill="none"
                stroke={palette.hex.highlight}
                strokeWidth={minDim * 0.004}
                opacity={shockwaveOpacity}
              />
              {Array.from({ length: 16 }, (_, rayIdx) => {
                const rayAngle = (rayIdx / 16) * Math.PI * 2;
                const r0 = outerRadius * (0.72 + finaleEase * 0.16);
                const r1 = outerRadius * (0.86 + finaleEase * 0.38);
                return (
                  <line
                    key={rayIdx}
                    x1={center + Math.cos(rayAngle) * r0}
                    y1={center + Math.sin(rayAngle) * r0}
                    x2={center + Math.cos(rayAngle) * r1}
                    y2={center + Math.sin(rayAngle) * r1}
                    stroke={palette.hex.accent}
                    strokeWidth={minDim * 0.003}
                    strokeLinecap="round"
                    opacity={shockwaveOpacity * 0.9}
                  />
                );
              })}
            </>
          )}
        </svg>
      )}

      {/* Countdown Numeral */}
      {!isFinale && (
        <div
          style={{
            position: 'relative',
            fontSize: minDim * 0.34,
            fontWeight: 700,
            lineHeight: 1,
            letterSpacing: '-0.04em',
            fontVariantNumeric: 'tabular-nums',
            color: palette.hex.textPrimary,
            textShadow: `0 0 ${minDim * 0.04}px ${oklchToRgba(palette.oklch.accent, 0.45)}`,
            opacity: digitOpacity,
            transform: `scale(${digitScale.toFixed(4)})`,
          }}
        >
          {currentDigit}
        </div>
      )}

      {/* 2027 Finale Reveal */}
      {isFinale && (
        <div
          style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: minDim * 0.015,
            opacity: finaleEase,
            transform: `scale(${(0.76 + 0.24 * finaleEase).toFixed(4)})`,
          }}
        >
          <div
            style={{
              fontSize: minDim * 0.23,
              fontWeight: 800,
              lineHeight: 1,
              letterSpacing: '0.06em',
              fontVariantNumeric: 'tabular-nums',
              backgroundImage: `linear-gradient(135deg, ${palette.hex.highlight} 0%, ${palette.hex.accent} 48%, ${palette.hex.primary} 100%)`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter: `drop-shadow(0 0 ${minDim * 0.025}px ${oklchToRgba(palette.oklch.accent, 0.55)})`,
            }}
          >
            2027
          </div>
          <div
            style={{
              width: minDim * 0.16 * finaleEase,
              height: minDim * 0.0035,
              borderRadius: minDim * 0.002,
              backgroundColor: palette.hex.accent,
            }}
          />
        </div>
      )}
    </AbsoluteFill>
  );
};

