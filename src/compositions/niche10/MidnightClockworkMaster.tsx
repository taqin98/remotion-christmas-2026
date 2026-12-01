import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { masterCompositionSchema } from '../../config/masterRegistry';
import { THEMES } from '../../config/themes';
import { oklchToHex, oklchToRgba } from '../../utils/colorMath';
import { getCircularPhase } from '../../utils/loopMath';
import { createSeededRandom } from '../../utils/noiseAndRandom';

export const midnightClockworkSchema = masterCompositionSchema.extend({
  dialAlign: z.enum(['right', 'center', 'left']).default('right'),
  gearDensity: z.enum(['minimal', 'skeleton', 'ornate']).default('skeleton'),
  handMotion: z.enum(['ticking', 'sweep']).default('sweep'),
  glowIntensity: z.number().min(0.6).max(1.4).default(1.0),
});

export type MidnightClockworkProps = z.infer<typeof midnightClockworkSchema>;

const ROMAN_NUMERALS = [
  'XII',
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI',
] as const;

const buildGearPath = (
  teeth: number,
  outerR: number,
  rootR: number
): string => {
  const pts: string[] = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i += 1) {
    const a0 = i * step;
    const a1 = a0 + step * 0.18;
    const a2 = a0 + step * 0.32;
    const a3 = a0 + step * 0.68;
    const a4 = a0 + step * 0.82;
    pts.push(
      `${(Math.cos(a0) * rootR).toFixed(2)},${(Math.sin(a0) * rootR).toFixed(2)}`,
      `${(Math.cos(a1) * rootR).toFixed(2)},${(Math.sin(a1) * rootR).toFixed(2)}`,
      `${(Math.cos(a2) * outerR).toFixed(2)},${(Math.sin(a2) * outerR).toFixed(2)}`,
      `${(Math.cos(a3) * outerR).toFixed(2)},${(Math.sin(a3) * outerR).toFixed(2)}`,
      `${(Math.cos(a4) * rootR).toFixed(2)},${(Math.sin(a4) * rootR).toFixed(2)}`
    );
  }
  return `M ${pts.join(' L ')} Z`;
};

export const MidnightClockworkMaster: React.FC<MidnightClockworkProps> = ({
  theme,
  dialAlign,
  gearDensity,
  handMotion,
  glowIntensity,
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const palette = THEMES[theme];
  const minDim = Math.min(width, height);
  const isPortrait = height > width;
  const { progress, theta, cosTheta, sinTheta } = getCircularPhase(
    frame,
    durationInFrames
  );

  const goldDark = oklchToHex({
    l: palette.oklch.secondary.l * 0.54,
    c: palette.oklch.secondary.c * 0.92,
    h: palette.oklch.secondary.h,
  });
  const goldMid = palette.hex.secondary;
  const goldLight = palette.hex.highlight;

  const dialCx = isPortrait
    ? width * 0.5
    : dialAlign === 'right'
      ? width * 0.69
      : dialAlign === 'left'
        ? width * 0.31
        : width * 0.5;
  const dialCy = height * (isPortrait ? 0.54 : 0.5);
  const dialR = minDim * (isPortrait ? 0.335 : 0.355);

  const gears = useMemo(() => {
    const base = [
      {
        dx: -0.26,
        dy: -0.18,
        teeth: 18,
        outerR: dialR * 0.28,
        rootR: dialR * 0.23,
        rotSpeed: 1,
        opacity: 0.85,
      },
      {
        dx: 0.24,
        dy: 0.2,
        teeth: 14,
        outerR: dialR * 0.22,
        rootR: dialR * 0.175,
        rotSpeed: -2,
        opacity: 0.82,
      },
      {
        dx: -0.2,
        dy: 0.24,
        teeth: 12,
        outerR: dialR * 0.18,
        rootR: dialR * 0.145,
        rotSpeed: 3,
        opacity: 0.78,
      },
    ];
    if (gearDensity === 'minimal') return base.slice(0, 1);
    if (gearDensity === 'ornate') {
      return [
        ...base,
        {
          dx: 0.27,
          dy: -0.22,
          teeth: 10,
          outerR: dialR * 0.15,
          rootR: dialR * 0.12,
          rotSpeed: -3,
          opacity: 0.76,
        },
      ];
    }
    return base;
  }, [dialR, gearDensity]);

  const dust = useMemo(() => {
    const rng = createSeededRandom(3101);
    return Array.from({ length: 42 }, () => ({
      x: rng(),
      y: rng(),
      r: 0.0012 + rng() * 0.0024,
      speed: rng() > 0.65 ? 2 : 1,
      phase: rng() * Math.PI * 2,
      alpha: 0.22 + rng() * 0.44,
    }));
  }, []);

  // Second hand runs 1 full seamless revolution per loop; minute & hour hands hover near midnight
  const totalTicks = 15;
  const tickProgress =
    handMotion === 'ticking'
      ? (Math.floor(progress * totalTicks) +
          Math.pow((progress * totalTicks) % 1, 3)) /
        totalTicks
      : progress;
  const secondDeg = tickProgress * 360;
  const minuteDeg = -10 + Math.sin(theta) * 2.5;
  const hourDeg = -3 + Math.sin(theta) * 0.8;

  const gx1 = `${50 + cosTheta * 50}%`;
  const gy1 = `${50 + sinTheta * 50}%`;
  const gx2 = `${50 - cosTheta * 50}%`;
  const gy2 = `${50 - sinTheta * 50}%`;

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse at ${((dialCx / width) * 100).toFixed(1)}% 50%, ${oklchToRgba(palette.oklch.surface, 1)} 0%, ${oklchToRgba(palette.oklch.background, 1)} 82%)`,
      }}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ display: 'block', width: '100%', height: '100%' }}
      >
        <defs>
          <radialGradient id="m31-dial-aura" cx="50%" cy="50%" r="50%">
            <stop offset="52%" stopColor={goldLight} stopOpacity={0} />
            <stop offset="82%" stopColor={goldMid} stopOpacity={0.2 * glowIntensity} />
            <stop offset="100%" stopColor={goldMid} stopOpacity={0} />
          </radialGradient>

          <linearGradient id="m31-gold-metal" x1={gx1} y1={gy1} x2={gx2} y2={gy2}>
            <stop offset="0%" stopColor={goldDark} />
            <stop offset="32%" stopColor={goldMid} />
            <stop offset="50%" stopColor={goldLight} />
            <stop offset="68%" stopColor={goldMid} />
            <stop offset="100%" stopColor={goldDark} />
          </linearGradient>

          <radialGradient id="m31-dial-face" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={palette.hex.surface} stopOpacity={0.92} />
            <stop offset="82%" stopColor={palette.hex.background} stopOpacity={0.96} />
            <stop offset="100%" stopColor="#000000" stopOpacity={0.98} />
          </radialGradient>
        </defs>

        {/* Floating golden particles */}
        {dust.map((d, idx) => {
          const yNorm = (d.y + progress * d.speed * 0.5) % 1;
          return (
            <circle
              key={`dt-${idx}`}
              cx={d.x * width + Math.sin(theta + d.phase) * minDim * 0.008}
              cy={yNorm * height}
              r={d.r * minDim}
              fill={idx % 3 === 0 ? goldLight : '#ffffff'}
              opacity={d.alpha * (0.65 + 0.35 * Math.sin(theta * 2 + d.phase))}
            />
          );
        })}

        {/* Warm aura around watchmaker bezel */}
        <circle cx={dialCx} cy={dialCy} r={dialR * 1.28} fill="url(#m31-dial-aura)" />

        {/* Clock dial recessed plate */}
        <circle cx={dialCx} cy={dialCy} r={dialR} fill="url(#m31-dial-face)" />

        {/* Exposed meshing skeleton gears rotating in exact integer ratios */}
        {gears.map((g, idx) => {
          const gPath = buildGearPath(g.teeth, g.outerR, g.rootR);
          const angle = progress * 360 * g.rotSpeed;
          return (
            <g
              key={`gr-${idx}`}
              transform={`translate(${dialCx + g.dx * dialR} ${dialCy + g.dy * dialR}) rotate(${angle})`}
              opacity={g.opacity}
            >
              <path
                d={gPath}
                fill="none"
                stroke="url(#m31-gold-metal)"
                strokeWidth={Math.max(1.8, dialR * 0.011)}
                strokeLinejoin="round"
              />
              <circle
                cx={0}
                cy={0}
                r={g.rootR * 0.72}
                fill="none"
                stroke={goldDark}
                strokeWidth={Math.max(1.4, dialR * 0.008)}
              />
              {[0, 90, 180, 270].map((sp) => (
                <line
                  key={sp}
                  x1={0}
                  y1={0}
                  x2={Math.cos((sp * Math.PI) / 180) * g.rootR * 0.72}
                  y2={Math.sin((sp * Math.PI) / 180) * g.rootR * 0.72}
                  stroke="url(#m31-gold-metal)"
                  strokeWidth={Math.max(1.4, dialR * 0.009)}
                />
              ))}
              <circle cx={0} cy={0} r={g.rootR * 0.16} fill={goldMid} />
            </g>
          );
        })}

        {/* Outer metallic watch bezel + minute track */}
        <circle
          cx={dialCx}
          cy={dialCy}
          r={dialR}
          fill="none"
          stroke="url(#m31-gold-metal)"
          strokeWidth={Math.max(3, dialR * 0.028)}
        />
        <circle
          cx={dialCx}
          cy={dialCy}
          r={dialR * 0.92}
          fill="none"
          stroke="url(#m31-gold-metal)"
          strokeOpacity={0.7}
          strokeWidth={Math.max(1.5, dialR * 0.008)}
        />

        {/* 60 precision minute ticks */}
        {Array.from({ length: 60 }, (_, idx) => {
          const rad = (idx * 6 * Math.PI) / 180 - Math.PI / 2;
          const isHour = idx % 5 === 0;
          const rOuter = dialR * 0.9;
          const rInner = dialR * (isHour ? 0.84 : 0.875);
          return (
            <line
              key={`tk-${idx}`}
              x1={dialCx + Math.cos(rad) * rInner}
              y1={dialCy + Math.sin(rad) * rInner}
              x2={dialCx + Math.cos(rad) * rOuter}
              y2={dialCy + Math.sin(rad) * rOuter}
              stroke={isHour ? goldLight : goldMid}
              strokeOpacity={isHour ? 0.95 : 0.45}
              strokeWidth={Math.max(1.2, dialR * (isHour ? 0.011 : 0.005))}
            />
          );
        })}

        {/* Roman numeral indices */}
        {ROMAN_NUMERALS.map((label, idx) => {
          const rad = (idx * 30 * Math.PI) / 180 - Math.PI / 2;
          const rNum = dialR * 0.73;
          return (
            <text
              key={label}
              x={dialCx + Math.cos(rad) * rNum}
              y={dialCy + Math.sin(rad) * rNum}
              textAnchor="middle"
              dominantBaseline="central"
              fill={idx === 0 ? goldLight : goldMid}
              fontSize={dialR * 0.1}
              fontFamily="Georgia, serif"
              fontWeight="bold"
              opacity={idx === 0 ? 1 : 0.88}
            >
              {label}
            </text>
          );
        })}

        {/* Hour hand */}
        <g transform={`translate(${dialCx} ${dialCy}) rotate(${hourDeg})`}>
          <polygon
            points={`0,${-dialR * 0.48} ${dialR * 0.022},0 0,${dialR * 0.08} ${-dialR * 0.022},0`}
            fill="url(#m31-gold-metal)"
            stroke={goldDark}
            strokeWidth={1.2}
          />
        </g>

        {/* Minute hand */}
        <g transform={`translate(${dialCx} ${dialCy}) rotate(${minuteDeg})`}>
          <polygon
            points={`0,${-dialR * 0.7} ${dialR * 0.016},0 0,${dialR * 0.11} ${-dialR * 0.016},0`}
            fill={goldLight}
            stroke={goldDark}
            strokeWidth={1.1}
          />
        </g>

        {/* Fine sweeping second hand */}
        <g transform={`translate(${dialCx} ${dialCy}) rotate(${secondDeg})`}>
          <line
            x1={0}
            y1={dialR * 0.16}
            x2={0}
            y2={-dialR * 0.78}
            stroke="#ffffff"
            strokeWidth={Math.max(1.5, dialR * 0.007)}
            strokeLinecap="round"
          />
          <circle cx={0} cy={0} r={dialR * 0.036} fill={goldLight} stroke={goldDark} strokeWidth={1.4} />
        </g>
      </svg>
    </AbsoluteFill>
  );
};

