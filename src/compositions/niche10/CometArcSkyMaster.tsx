import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { masterCompositionSchema } from '../../config/masterRegistry';
import { THEMES } from '../../config/themes';
import { oklchToRgba } from '../../utils/colorMath';
import { getCircularPhase } from '../../utils/loopMath';
import { createSeededRandom } from '../../utils/noiseAndRandom';

export const cometArcSkySchema = masterCompositionSchema.extend({
  arcCount: z.number().int().min(2).max(5).default(3),
  starPosition: z
    .enum(['topRight', 'topLeft', 'topCenter'])
    .default('topRight'),
  trailStyle: z
    .enum(['goldComet', 'frostMeteor', 'crimsonRibbon'])
    .default('goldComet'),
  sparkleDensity: z.number().int().min(24).max(72).default(48),
});

export type CometArcSkyProps = z.infer<typeof cometArcSkySchema>;

interface ArcDef {
  p0: [number, number];
  p1: [number, number];
  p2: [number, number];
  speed: 1 | 2;
  phaseOffset: number;
}

const evalBezier = (
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  t: number
): [number, number] => {
  const u = 1 - t;
  return [
    u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
    u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
  ];
};

export const CometArcSkyMaster: React.FC<CometArcSkyProps> = ({
  theme,
  arcCount,
  starPosition,
  trailStyle,
  sparkleDensity,
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const palette = THEMES[theme];
  const minDim = Math.min(width, height);
  const isPortrait = height > width;
  const { progress, theta } = getCircularPhase(frame, durationInFrames);

  const primaryTrail =
    trailStyle === 'frostMeteor'
      ? '#bde8ff'
      : trailStyle === 'crimsonRibbon'
        ? '#ffd38c'
        : palette.hex.highlight;
  const glowColor =
    trailStyle === 'frostMeteor'
      ? '#62b8ff'
      : trailStyle === 'crimsonRibbon'
        ? '#f24e5d'
        : palette.hex.secondary;

  const starX =
    isPortrait || starPosition === 'topCenter'
      ? width * 0.5
      : starPosition === 'topRight'
        ? width * 0.78
        : width * 0.22;
  const starY = height * (isPortrait ? 0.18 : 0.24);
  const starR = minDim * (isPortrait ? 0.068 : 0.075);

  // Gracefully sweeping peripheral arcs leaving ~60% clean middle canvas
  const arcs = useMemo<ArcDef[]>(() => {
    const baseArcs: ArcDef[] = [
      {
        p0: [-width * 0.08, height * 0.16],
        p1: [width * 0.42, height * 0.05],
        p2: [width * 1.08, height * 0.25],
        speed: 1,
        phaseOffset: 0.1,
      },
      {
        p0: [-width * 0.08, height * 0.88],
        p1: [width * 0.48, height * 0.76],
        p2: [width * 1.08, height * 0.92],
        speed: 1,
        phaseOffset: 0.55,
      },
      {
        p0: [width * 1.08, height * 0.1],
        p1: [width * 0.55, height * 0.22],
        p2: [-width * 0.08, height * 0.28],
        speed: 2,
        phaseOffset: 0.28,
      },
      {
        p0: [width * 1.08, height * 0.82],
        p1: [width * 0.52, height * 0.94],
        p2: [-width * 0.08, height * 0.78],
        speed: 1,
        phaseOffset: 0.78,
      },
      {
        p0: [-width * 0.08, height * 0.08],
        p1: [width * 0.62, height * 0.12],
        p2: [width * 1.08, height * 0.18],
        speed: 2,
        phaseOffset: 0.42,
      },
    ];
    return baseArcs.slice(0, arcCount);
  }, [arcCount, height, width]);

  const skyStars = useMemo(() => {
    const rng = createSeededRandom(3401);
    return Array.from({ length: 42 }, () => ({
      x: 0.04 + rng() * 0.92,
      y: 0.04 + rng() * 0.92,
      r: minDim * (0.0012 + rng() * 0.0022),
      phase: rng() * Math.PI * 2,
      freq: rng() > 0.5 ? 2 : 3,
    }));
  }, [minDim]);

  const trailSparks = useMemo(() => {
    const rng = createSeededRandom(3402 + sparkleDensity * 13);
    return Array.from({ length: sparkleDensity }, (_, idx) => ({
      arcIdx: idx % arcCount,
      lag: rng() * 0.22,
      spreadX: (rng() - 0.5) * minDim * 0.025,
      spreadY: (rng() - 0.5) * minDim * 0.025,
      size: minDim * (0.0025 + rng() * 0.0045),
      phase: rng() * Math.PI * 2,
    }));
  }, [arcCount, minDim, sparkleDensity]);

  const heroPulse = 0.78 + 0.22 * Math.sin(theta * 2);

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse at ${((starX / width) * 100).toFixed(1)}% ${((starY / height) * 100).toFixed(1)}%, ${oklchToRgba(palette.oklch.surface, 1)} 0%, ${oklchToRgba(palette.oklch.background, 1)} 82%)`,
      }}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ display: 'block', width: '100%', height: '100%' }}
      >
        <defs>
          <radialGradient id="m34-star-bloom" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity={0.96} />
            <stop offset="28%" stopColor={primaryTrail} stopOpacity={0.62} />
            <stop offset="62%" stopColor={glowColor} stopOpacity={0.22} />
            <stop offset="100%" stopColor={glowColor} stopOpacity={0} />
          </radialGradient>

          <filter id="m34-soft-glow" x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur stdDeviation={minDim * 0.006} />
          </filter>
        </defs>

        {/* Distant quiet sky stars */}
        {skyStars.map((s, idx) => (
          <circle
            key={`ss-${idx}`}
            cx={s.x * width}
            cy={s.y * height}
            r={s.r}
            fill="#ffffff"
            opacity={0.22 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(theta * s.freq + s.phase), 2)}
          />
        ))}

        {/* Luminous traveling comet heads and lush tapered tails (no static wireframe track) */}
        {arcs.map((arc, idx) => {
          const headT = (progress * arc.speed + arc.phaseOffset) % 1;
          const tailSegments = 22;
          const headPos = evalBezier(arc.p0, arc.p1, arc.p2, headT);

          return (
            <g key={`arc-${idx}`}>
              {/* Tapered trailing comet ribbon behind head */}
              {Array.from({ length: tailSegments }, (_, sIdx) => {
                const segStartT = Math.max(0, headT - ((sIdx + 1) * 0.28) / tailSegments);
                const segEndT = Math.max(0, headT - (sIdx * 0.28) / tailSegments);
                if (segEndT <= segStartT) return null;
                const ptA = evalBezier(arc.p0, arc.p1, arc.p2, segStartT);
                const ptB = evalBezier(arc.p0, arc.p1, arc.p2, segEndT);
                const fade = Math.pow(1 - sIdx / tailSegments, 1.35);
                return (
                  <g key={`ts-${sIdx}`}>
                    <line
                      x1={ptA[0]}
                      y1={ptA[1]}
                      x2={ptB[0]}
                      y2={ptB[1]}
                      stroke={glowColor}
                      strokeOpacity={fade * 0.65}
                      strokeWidth={minDim * 0.019 * fade}
                      strokeLinecap="round"
                      filter="url(#m34-soft-glow)"
                    />
                    <line
                      x1={ptA[0]}
                      y1={ptA[1]}
                      x2={ptB[0]}
                      y2={ptB[1]}
                      stroke={primaryTrail}
                      strokeOpacity={fade * 0.96}
                      strokeWidth={minDim * 0.0052 * fade}
                      strokeLinecap="round"
                    />
                  </g>
                );
              })}

              {/* Travelling radiant comet head */}
              <circle
                cx={headPos[0]}
                cy={headPos[1]}
                r={minDim * 0.032}
                fill="url(#m34-star-bloom)"
              />
              <circle
                cx={headPos[0]}
                cy={headPos[1]}
                r={minDim * 0.0068}
                fill="#ffffff"
              />
            </g>
          );
        })}

        {/* Glittering dust particles trailing behind each comet */}
        {trailSparks.map((sp, idx) => {
          const arc = arcs[sp.arcIdx];
          const headT = (progress * arc.speed + arc.phaseOffset) % 1;
          const sampleT = headT - sp.lag;
          if (sampleT < 0 || sampleT > 1) return null;
          const pos = evalBezier(arc.p0, arc.p1, arc.p2, sampleT);
          const fade = Math.max(0, 1 - sp.lag / 0.22);
          const twinkle = 0.45 + 0.55 * Math.sin(theta * 3 + sp.phase);
          return (
            <circle
              key={`tsp-${idx}`}
              cx={pos[0] + sp.spreadX}
              cy={pos[1] + sp.spreadY}
              r={sp.size * fade}
              fill={idx % 2 === 0 ? '#ffffff' : primaryTrail}
              opacity={fade * twinkle}
            />
          );
        })}

        {/* Hero pulsing wish star anchored at starPosition */}
        <g transform={`translate(${starX} ${starY})`}>
          <circle
            cx={0}
            cy={0}
            r={starR * 2.4 * heroPulse}
            fill="url(#m34-star-bloom)"
            opacity={0.9}
          />
          <path
            d={`M 0 ${-starR * 1.1} Q 0 0 ${starR * 0.68} 0 Q 0 0 0 ${starR * 1.35} Q 0 0 ${-starR * 0.68} 0 Q 0 0 0 ${-starR * 1.1} Z`}
            fill="#ffffff"
            opacity={0.95}
          />
          <path
            transform={`rotate(${45 + Math.sin(theta) * 6})`}
            d={`M 0 ${-starR * 0.58} Q 0 0 ${starR * 0.58} 0 Q 0 0 0 ${starR * 0.58} Q 0 0 ${-starR * 0.58} 0 Q 0 0 0 ${-starR * 0.58} Z`}
            fill={primaryTrail}
            opacity={0.82 * heroPulse}
          />
          <circle cx={0} cy={0} r={starR * 0.14} fill="#ffffff" />
        </g>
      </svg>
    </AbsoluteFill>
  );
};

