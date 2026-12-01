import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { masterCompositionSchema } from '../../config/masterRegistry';
import { THEMES } from '../../config/themes';
import { oklchToHex, oklchToRgba } from '../../utils/colorMath';
import { getCircularPhase } from '../../utils/loopMath';
import { createSeededRandom } from '../../utils/noiseAndRandom';
import { Sparkle } from './decor';

export const goldenSpiralTreeSchema = masterCompositionSchema.extend({
  treeAlign: z.enum(['right', 'center', 'left']).default('right'),
  ribbonStyle: z
    .enum(['goldRibbon', 'crimsonSpark', 'frostCrystal'])
    .default('goldRibbon'),
  particleCount: z.number().int().min(120).max(320).default(240),
  glowIntensity: z.number().min(0.5).max(1.5).default(1.1),
});

export type GoldenSpiralTreeProps = z.infer<typeof goldenSpiralTreeSchema>;

interface HelixSample {
  x: number;
  y: number;
  z: number;
}

interface TreeParticleSeed {
  t: number;
  angleOffset: number;
  radiusJitter: number;
  size: number;
  speedMul: 1 | 2;
  phase: number;
  isStarGlint: boolean;
  isAccent: boolean;
}

const splitRibbonSegments = (
  samples: HelixSample[]
): { d: string; isFront: boolean }[] => {
  const segments: { d: string; isFront: boolean }[] = [];
  if (samples.length < 2) return segments;

  let curFront = samples[0].z >= 0;
  let pts: string[] = [`${samples[0].x.toFixed(2)},${samples[0].y.toFixed(2)}`];

  for (let i = 1; i < samples.length; i += 1) {
    const pt = samples[i];
    const nextFront = pt.z >= 0;
    const coord = `${pt.x.toFixed(2)},${pt.y.toFixed(2)}`;
    pts.push(coord);

    if (nextFront !== curFront) {
      segments.push({
        d: `M ${pts.join(' L ')}`,
        isFront: curFront,
      });
      curFront = nextFront;
      pts = [coord];
    }
  }

  if (pts.length >= 2) {
    segments.push({
      d: `M ${pts.join(' L ')}`,
      isFront: curFront,
    });
  }

  return segments;
};

export const GoldenSpiralTreeMaster: React.FC<GoldenSpiralTreeProps> = ({
  theme,
  treeAlign,
  ribbonStyle,
  particleCount,
  glowIntensity,
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const palette = THEMES[theme];
  const minDim = Math.min(width, height);
  const isPortrait = height > width;
  const { progress, theta } = getCircularPhase(frame, durationInFrames);

  const goldDark = oklchToHex({
    l: palette.oklch.secondary.l * 0.56,
    c: palette.oklch.secondary.c * 0.92,
    h: palette.oklch.secondary.h,
  });
  const goldMid = palette.hex.secondary;
  const goldLight = palette.hex.highlight;

  const ribbonPrimary =
    ribbonStyle === 'frostCrystal'
      ? '#bde7ff'
      : ribbonStyle === 'crimsonSpark'
        ? '#ffd382'
        : goldLight;
  const ribbonAccent =
    ribbonStyle === 'crimsonSpark'
      ? '#ff4d5a'
      : ribbonStyle === 'frostCrystal'
        ? '#6cc0ff'
        : goldMid;

  const treeCx = isPortrait
    ? width * 0.5
    : treeAlign === 'right'
      ? width * 0.72
      : treeAlign === 'left'
        ? width * 0.28
        : width * 0.5;
  const treeTopY = height * (isPortrait ? 0.3 : 0.14);
  const treeBottomY = height * (isPortrait ? 0.87 : 0.88);
  const treeH = treeBottomY - treeTopY;
  const maxRadius = minDim * (isPortrait ? 0.265 : 0.235);
  const tiltY = 0.22;
  const turns = 5.5;

  // Two interlocking continuous 3D conical helical ribbons rotating 1 cycle per loop
  const { backRibbons, frontRibbons } = useMemo(() => {
    const steps = 180;
    const allBack: string[] = [];
    const allFront: string[] = [];

    for (const phaseOffset of [0, Math.PI]) {
      const pts: HelixSample[] = [];
      for (let i = 0; i <= steps; i += 1) {
        const t = i / steps;
        const r = maxRadius * Math.pow(t, 0.94);
        const angle = t * turns * Math.PI * 2 + phaseOffset - theta;
        pts.push({
          x: treeCx + Math.cos(angle) * r,
          y: treeTopY + t * treeH + Math.sin(angle) * r * tiltY,
          z: Math.sin(angle),
        });
      }
      for (const seg of splitRibbonSegments(pts)) {
        if (seg.isFront) {
          allFront.push(seg.d);
        } else {
          allBack.push(seg.d);
        }
      }
    }
    return { backRibbons: allBack, frontRibbons: allFront };
  }, [maxRadius, theta, treeCx, treeH, treeTopY]);

  const particleSeeds = useMemo<TreeParticleSeed[]>(() => {
    const rng = createSeededRandom(20261229 + particleCount * 17);
    return Array.from({ length: particleCount }, (_, idx) => ({
      t: Math.pow(rng(), 0.72),
      angleOffset: rng() * Math.PI * 2,
      radiusJitter: 0.82 + rng() * 0.34,
      size: minDim * (0.0022 + rng() * 0.0048),
      speedMul: rng() > 0.65 ? 2 : 1,
      phase: rng() * Math.PI * 2,
      isStarGlint: idx % 9 === 0,
      isAccent: idx % 4 === 0,
    }));
  }, [minDim, particleCount]);

  // Project and split orbiting cone particles cleanly by front/back Z depth
  const { backParticles, frontParticles } = useMemo(() => {
    const back: {
      x: number;
      y: number;
      r: number;
      opacity: number;
      isGlint: boolean;
      isAccent: boolean;
    }[] = [];
    const front: {
      x: number;
      y: number;
      r: number;
      opacity: number;
      isGlint: boolean;
      isAccent: boolean;
    }[] = [];

    for (const p of particleSeeds) {
      const rCone = maxRadius * Math.pow(p.t, 0.94) * p.radiusJitter;
      const angle = p.t * turns * Math.PI * 2 + p.angleOffset - theta * p.speedMul;
      const z = Math.sin(angle);
      const pulse = 0.45 + 0.55 * Math.sin(theta * 2 + p.phase);
      const projected = {
        x: treeCx + Math.cos(angle) * rCone,
        y: treeTopY + p.t * treeH + z * rCone * tiltY,
        r: p.size * (0.82 + pulse * 0.35),
        opacity: (z >= 0 ? 0.58 : 0.25) + pulse * 0.35,
        isGlint: p.isStarGlint,
        isAccent: p.isAccent,
      };
      if (z >= 0) {
        front.push(projected);
      } else {
        back.push(projected);
      }
    }
    return { backParticles: back, frontParticles: front };
  }, [maxRadius, particleSeeds, theta, treeCx, treeH, treeTopY]);

  const ambientDust = useMemo(() => {
    const rng = createSeededRandom(20261230);
    return Array.from({ length: 48 }, () => ({
      x: rng(),
      y: rng(),
      r: 0.0012 + rng() * 0.0024,
      speed: rng() > 0.65 ? 2 : 1,
      phase: rng() * Math.PI * 2,
      alpha: 0.2 + rng() * 0.4,
    }));
  }, []);

  const topStarPulse = 0.72 + 0.28 * Math.sin(theta * 2);
  const starSize = minDim * 0.048;

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse at ${((treeCx / width) * 100).toFixed(1)}% 52%, ${oklchToRgba(palette.oklch.surface, 1)} 0%, ${oklchToRgba(palette.oklch.background, 1)} 82%)`,
      }}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ display: 'block', width: '100%', height: '100%' }}
      >
        <defs>
          <radialGradient id="m29-tree-halo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity={0.95} />
            <stop offset="28%" stopColor={ribbonPrimary} stopOpacity={0.65} />
            <stop offset="65%" stopColor={ribbonAccent} stopOpacity={0.18} />
            <stop offset="100%" stopColor={ribbonAccent} stopOpacity={0} />
          </radialGradient>

          <radialGradient id="m29-floor-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={ribbonPrimary} stopOpacity={0.32 * glowIntensity} />
            <stop offset="55%" stopColor={ribbonAccent} stopOpacity={0.12 * glowIntensity} />
            <stop offset="100%" stopColor={ribbonAccent} stopOpacity={0} />
          </radialGradient>

          <filter id="m29-ribbon-blur" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation={minDim * 0.0065} />
          </filter>
        </defs>

        {/* Ambient floating stardust across entire canvas */}
        {ambientDust.map((d, idx) => {
          const yNorm = (d.y + progress * d.speed * 0.5) % 1;
          const xDrift = Math.sin(theta + d.phase) * minDim * 0.01;
          return (
            <circle
              key={`ad-${idx}`}
              cx={d.x * width + xDrift}
              cy={yNorm * height}
              r={d.r * minDim}
              fill={idx % 3 === 0 ? ribbonPrimary : '#ffffff'}
              opacity={d.alpha * (0.6 + 0.4 * Math.sin(theta * 2 + d.phase))}
            />
          );
        })}

        {/* Soft luminous reflection pool beneath the spiral cone */}
        <ellipse
          cx={treeCx}
          cy={treeBottomY + minDim * 0.018}
          rx={maxRadius * 1.25}
          ry={maxRadius * 0.22}
          fill="url(#m29-floor-glow)"
        />

        {/* Back-facing helical ribbons (behind tree center) */}
        {backRibbons.map((d, idx) => (
          <g key={`br-${idx}`} opacity={0.42}>
            <path
              d={d}
              fill="none"
              stroke={ribbonAccent}
              strokeWidth={minDim * 0.012}
              strokeLinecap="round"
              filter="url(#m29-ribbon-blur)"
            />
            <path
              d={d}
              fill="none"
              stroke={goldDark}
              strokeWidth={minDim * 0.0036}
              strokeLinecap="round"
            />
          </g>
        ))}

        {/* Back-facing cone particles */}
        {backParticles.map((p, idx) => (
          <circle
            key={`bp-${idx}`}
            cx={p.x}
            cy={p.y}
            r={p.r}
            fill={p.isAccent ? ribbonAccent : ribbonPrimary}
            opacity={p.opacity}
          />
        ))}

        {/* Front-facing helical ribbons (vivid golden glow + white-gold core) */}
        {frontRibbons.map((d, idx) => (
          <g key={`fr-${idx}`}>
            <path
              d={d}
              fill="none"
              stroke={ribbonAccent}
              strokeOpacity={0.55 * glowIntensity}
              strokeWidth={minDim * 0.018}
              strokeLinecap="round"
              filter="url(#m29-ribbon-blur)"
            />
            <path
              d={d}
              fill="none"
              stroke={ribbonPrimary}
              strokeOpacity={0.92}
              strokeWidth={minDim * 0.0052}
              strokeLinecap="round"
            />
            <path
              d={d}
              fill="none"
              stroke="#ffffff"
              strokeOpacity={0.78}
              strokeWidth={minDim * 0.002}
              strokeLinecap="round"
            />
          </g>
        ))}

        {/* Front-facing cone particles + micro-glints */}
        {frontParticles.map((p, idx) => (
          <g key={`fp-${idx}`}>
            {p.isGlint ? (
              <Sparkle
                x={p.x}
                y={p.y}
                size={p.r * 2.7}
                color="#ffffff"
                opacity={Math.min(1, p.opacity * 1.05)}
              />
            ) : (
              <>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={p.r * 2.4}
                  fill="url(#m29-tree-halo)"
                  opacity={p.opacity * 0.65 * glowIntensity}
                />
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={p.r}
                  fill={p.isAccent ? ribbonAccent : '#ffffff'}
                  opacity={Math.min(1, p.opacity)}
                />
              </>
            )}
          </g>
        ))}

        {/* Radiant pulsing apex star topper */}
        <g transform={`translate(${treeCx} ${treeTopY - minDim * 0.014})`}>
          <circle
            cx={0}
            cy={0}
            r={starSize * 2.35 * glowIntensity * topStarPulse}
            fill="url(#m29-tree-halo)"
            opacity={0.9}
          />
          <Sparkle
            x={0}
            y={0}
            size={starSize * 0.72}
            color={ribbonPrimary}
            opacity={0.92}
            rotate={45 + Math.sin(theta) * 8}
          />
          <Sparkle
            x={0}
            y={0}
            size={starSize * 1.08 * topStarPulse}
            color="#ffffff"
            opacity={0.98}
            rotate={Math.sin(theta) * 5}
          />
          <circle
            cx={0}
            cy={0}
            r={starSize * 0.14}
            fill="#ffffff"
          />
        </g>
      </svg>
    </AbsoluteFill>
  );
};

