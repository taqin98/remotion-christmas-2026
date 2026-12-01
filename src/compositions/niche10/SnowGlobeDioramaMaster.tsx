import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { masterCompositionSchema } from '../../config/masterRegistry';
import { THEMES } from '../../config/themes';
import { oklchToHex, oklchToRgba } from '../../utils/colorMath';
import { getCircularPhase } from '../../utils/loopMath';
import { createSeededRandom } from '../../utils/noiseAndRandom';

export const snowGlobeDioramaSchema = masterCompositionSchema.extend({
  globeAlign: z.enum(['right', 'center', 'left']).default('right'),
  sceneStyle: z
    .enum(['pineCabin', 'starSpire', 'nordicVillage'])
    .default('pineCabin'),
  snowDensity: z.number().int().min(40).max(120).default(80),
  glassGlow: z.number().min(0.6).max(1.4).default(1.0),
});

export type SnowGlobeDioramaProps = z.infer<typeof snowGlobeDioramaSchema>;

export const SnowGlobeDioramaMaster: React.FC<SnowGlobeDioramaProps> = ({
  theme,
  globeAlign,
  sceneStyle,
  snowDensity,
  glassGlow,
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

  // Darken strictly in-hue
  const goldDark = oklchToHex({
    l: palette.oklch.secondary.l * 0.52,
    c: palette.oklch.secondary.c * 0.9,
    h: palette.oklch.secondary.h,
  });
  const goldMid = palette.hex.secondary;
  const goldLight = palette.hex.highlight;

  const globeCx = isPortrait
    ? width * 0.5
    : globeAlign === 'right'
      ? width * 0.71
      : globeAlign === 'left'
        ? width * 0.29
        : width * 0.5;
  const globeCy = height * (isPortrait ? 0.56 : 0.45);
  const globeR = minDim * (isPortrait ? 0.31 : 0.285);

  // Interior snow particles orbiting/falling seamlessly inside the globe clip
  const innerFlakes = useMemo(() => {
    const rng = createSeededRandom(3001 + snowDensity * 13);
    return Array.from({ length: snowDensity }, () => ({
      xNorm: rng() * 2 - 1,
      yNorm: rng() * 2 - 1,
      r: minDim * (0.0018 + rng() * 0.0032),
      speed: rng() > 0.65 ? 2 : 1,
      swirlPhase: rng() * Math.PI * 2,
      swirlAmp: globeR * (0.04 + rng() * 0.08),
      alpha: 0.42 + rng() * 0.5,
    }));
  }, [globeR, minDim, snowDensity]);

  const outerBokeh = useMemo(() => {
    const rng = createSeededRandom(3002);
    return Array.from({ length: 16 }, () => ({
      x: rng(),
      y: rng(),
      r: 0.02 + rng() * 0.055,
      alpha: 0.045 + rng() * 0.085,
      phase: rng() * Math.PI * 2,
      drift: rng() > 0.5 ? 1 : -1,
    }));
  }, []);

  const outerDust = useMemo(() => {
    const rng = createSeededRandom(3003);
    return Array.from({ length: 36 }, () => ({
      x: rng(),
      y: rng(),
      r: 0.0012 + rng() * 0.0022,
      speed: rng() > 0.65 ? 2 : 1,
      phase: rng() * Math.PI * 2,
      alpha: 0.2 + rng() * 0.38,
    }));
  }, []);

  const gx1 = `${50 + cosTheta * 50}%`;
  const gy1 = `${50 + sinTheta * 50}%`;
  const gx2 = `${50 - cosTheta * 50}%`;
  const gy2 = `${50 - sinTheta * 50}%`;

  const moundY = globeCy + globeR * 0.38;
  const baseTopY = globeCy + globeR * 0.82;
  const baseW = globeR * 1.18;
  const baseH = globeR * 0.38;
  const windowPulse = 0.72 + 0.28 * Math.sin(theta * 2);

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse at ${((globeCx / width) * 100).toFixed(1)}% 50%, ${oklchToRgba(palette.oklch.surface, 1)} 0%, ${oklchToRgba(palette.oklch.background, 1)} 82%)`,
      }}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ display: 'block', width: '100%', height: '100%' }}
      >
        <defs>
          <clipPath id="m30-globe-clip">
            <circle cx={globeCx} cy={globeCy} r={globeR * 0.98} />
          </clipPath>

          <radialGradient id="m30-sky-grad" cx="50%" cy="38%" r="68%">
            <stop offset="0%" stopColor={palette.hex.primary} />
            <stop offset="65%" stopColor={palette.hex.surface} />
            <stop offset="100%" stopColor={palette.hex.background} />
          </radialGradient>

          <radialGradient id="m30-glass-aura" cx="50%" cy="50%" r="50%">
            <stop offset="55%" stopColor={goldLight} stopOpacity={0} />
            <stop offset="82%" stopColor={goldLight} stopOpacity={0.22 * glassGlow} />
            <stop offset="100%" stopColor={goldLight} stopOpacity={0} />
          </radialGradient>

          <radialGradient id="m30-snow-bank" cx="50%" cy="20%" r="75%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="65%" stopColor="#dceaf8" />
            <stop offset="100%" stopColor="#9db8d4" />
          </radialGradient>

          <linearGradient id="m30-pedestal-metal" x1={gx1} y1={gy1} x2={gx2} y2={gy2}>
            <stop offset="0%" stopColor={goldDark} />
            <stop offset="30%" stopColor={goldMid} />
            <stop offset="52%" stopColor={goldLight} />
            <stop offset="75%" stopColor={goldMid} />
            <stop offset="100%" stopColor={goldDark} />
          </linearGradient>

          <linearGradient id="m30-glass-sheen" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity={0.44} />
            <stop offset="45%" stopColor="#ffffff" stopOpacity={0.08} />
            <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
          </linearGradient>

          <radialGradient id="m30-floor-shadow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#000000" stopOpacity={0.62} />
            <stop offset="55%" stopColor={goldMid} stopOpacity={0.14} />
            <stop offset="100%" stopColor="#000000" stopOpacity={0} />
          </radialGradient>
        </defs>

        {/* Outer soft bokeh */}
        {outerBokeh.map((b, idx) => (
          <circle
            key={`bk-${idx}`}
            cx={b.x * width + Math.sin(theta + b.phase) * minDim * 0.01}
            cy={b.y * height + b.drift * Math.cos(theta + b.phase) * minDim * 0.015}
            r={b.r * minDim}
            fill={idx % 2 === 0 ? goldLight : palette.hex.accent}
            opacity={b.alpha * (0.7 + 0.3 * Math.sin(theta * 2 + b.phase))}
          />
        ))}

        {/* Drifting ambient stardust */}
        {outerDust.map((d, idx) => {
          const yNorm = (d.y + progress * d.speed * 0.5) % 1;
          return (
            <circle
              key={`od-${idx}`}
              cx={d.x * width + Math.sin(theta + d.phase) * minDim * 0.008}
              cy={yNorm * height}
              r={d.r * minDim}
              fill={idx % 3 === 0 ? goldLight : '#ffffff'}
              opacity={d.alpha * (0.6 + 0.4 * Math.sin(theta * 2 + d.phase))}
            />
          );
        })}

        {/* Soft halo behind the globe */}
        <circle
          cx={globeCx}
          cy={globeCy}
          r={globeR * 1.32}
          fill="url(#m30-glass-aura)"
        />

        {/* Grounded pedestal reflection ellipse */}
        <ellipse
          cx={globeCx}
          cy={baseTopY + baseH * 0.98}
          rx={baseW * 0.92}
          ry={baseH * 0.36}
          fill="url(#m30-floor-shadow)"
        />

        {/* Glass interior scene clipped tightly to sphere */}
        <circle cx={globeCx} cy={globeCy} r={globeR * 0.98} fill="url(#m30-sky-grad)" />

        <g clipPath="url(#m30-globe-clip)">
          {/* Subtle winter stars inside the dome */}
          {[
            { dx: -0.45, dy: -0.52, r: 0.012 },
            { dx: 0.38, dy: -0.46, r: 0.015 },
            { dx: -0.15, dy: -0.66, r: 0.01 },
            { dx: 0.52, dy: -0.22, r: 0.011 },
            { dx: -0.58, dy: -0.18, r: 0.01 },
          ].map((st, idx) => (
            <circle
              key={`gs-${idx}`}
              cx={globeCx + st.dx * globeR}
              cy={globeCy + st.dy * globeR}
              r={st.r * globeR}
              fill="#ffffff"
              opacity={0.45 + 0.45 * Math.sin(theta * 2 + idx * 1.4)}
            />
          ))}

          {/* Distant miniature ridge */}
          <path
            d={`M ${globeCx - globeR} ${moundY} Q ${globeCx - globeR * 0.35} ${moundY - globeR * 0.22} ${globeCx + globeR * 0.15} ${moundY - globeR * 0.08} Q ${globeCx + globeR * 0.65} ${moundY - globeR * 0.24} ${globeCx + globeR} ${moundY} L ${globeCx + globeR} ${globeCy + globeR} L ${globeCx - globeR} ${globeCy + globeR} Z`}
            fill="#1f3b5c"
            opacity={0.65}
          />

          {/* Procedural pine trees inside diorama */}
          {[
            { dx: -0.54, dy: 0.28, h: 0.44, col: '#114328' },
            { dx: -0.34, dy: 0.22, h: 0.56, col: '#185c37' },
            { dx: 0.42, dy: 0.25, h: 0.52, col: '#185c37' },
            { dx: 0.58, dy: 0.3, h: 0.4, col: '#0f3922' },
          ].map((tr, idx) => {
            const tx = globeCx + tr.dx * globeR;
            const ty = globeCy + tr.dy * globeR;
            const th = tr.h * globeR;
            const tw = th * 0.56;
            return (
              <g key={`pt-${idx}`}>
                <polygon
                  points={`${tx},${ty - th} ${tx - tw * 0.46},${ty - th * 0.42} ${tx + tw * 0.46},${ty - th * 0.42}`}
                  fill={tr.col}
                />
                <polygon
                  points={`${tx},${ty - th * 0.66} ${tx - tw * 0.58},${ty} ${tx + tw * 0.58},${ty}`}
                  fill={tr.col}
                />
              </g>
            );
          })}

          {/* Hero centerpiece per sceneStyle */}
          {sceneStyle === 'pineCabin' && (
            <g transform={`translate(${globeCx} ${globeCy + globeR * 0.34})`}>
              {/* Cozy Nordic winter cabin */}
              <rect
                x={-globeR * 0.24}
                y={-globeR * 0.26}
                width={globeR * 0.48}
                height={globeR * 0.3}
                rx={globeR * 0.015}
                fill="#5a2e22"
              />
              {/* Snow-covered pitched roof */}
              <polygon
                points={`${0},${-globeR * 0.48} ${-globeR * 0.3},${-globeR * 0.24} ${globeR * 0.3},${-globeR * 0.24}`}
                fill="#d82b36"
              />
              <path
                d={`M ${-globeR * 0.31} ${-globeR * 0.23} L 0 ${-globeR * 0.49} L ${globeR * 0.31} ${-globeR * 0.23}`}
                fill="none"
                stroke="#ffffff"
                strokeWidth={globeR * 0.036}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Glowing warm cabin windows */}
              <rect
                x={-globeR * 0.16}
                y={-globeR * 0.18}
                width={globeR * 0.11}
                height={globeR * 0.11}
                rx={globeR * 0.012}
                fill="#ffd36b"
                opacity={windowPulse}
              />
              <rect
                x={globeR * 0.05}
                y={-globeR * 0.18}
                width={globeR * 0.11}
                height={globeR * 0.11}
                rx={globeR * 0.012}
                fill="#ffd36b"
                opacity={windowPulse}
              />
            </g>
          )}

          {sceneStyle === 'starSpire' && (
            <g transform={`translate(${globeCx} ${globeCy + globeR * 0.34})`}>
              {/* Tall stylized holiday tree with golden star inside dome */}
              <polygon
                points={`0,${-globeR * 0.72} ${-globeR * 0.28},${-globeR * 0.14} ${globeR * 0.28},${-globeR * 0.14}`}
                fill="#1d7443"
              />
              <polygon
                points={`0,${-globeR * 0.48} ${-globeR * 0.36},${globeR * 0.04} ${globeR * 0.36},${globeR * 0.04}`}
                fill="#155732"
              />
              <circle
                cx={0}
                cy={-globeR * 0.75}
                r={globeR * 0.075}
                fill={goldLight}
                opacity={windowPulse}
              />
            </g>
          )}

          {sceneStyle === 'nordicVillage' && (
            <g transform={`translate(${globeCx} ${globeCy + globeR * 0.34})`}>
              {/* Pair of steep-gable Nordic townhouses */}
              <rect x={-globeR * 0.28} y={-globeR * 0.32} width={globeR * 0.22} height={globeR * 0.34} fill="#35577d" />
              <polygon points={`${-globeR * 0.17},${-globeR * 0.52} ${-globeR * 0.3},${-globeR * 0.32} ${-globeR * 0.04},${-globeR * 0.32}`} fill="#ffffff" />
              <rect x={0} y={-globeR * 0.4} width={globeR * 0.26} height={globeR * 0.42} fill="#7d2b38" />
              <polygon points={`${globeR * 0.13},${-globeR * 0.62} ${-globeR * 0.02},${-globeR * 0.4} ${globeR * 0.28},${-globeR * 0.4}`} fill="#ffffff" />
              <rect x={-globeR * 0.21} y={-globeR * 0.22} width={globeR * 0.08} height={globeR * 0.1} fill="#ffd87a" opacity={windowPulse} />
              <rect x={globeR * 0.08} y={-globeR * 0.28} width={globeR * 0.1} height={globeR * 0.12} fill="#ffd87a" opacity={windowPulse} />
            </g>
          )}

          {/* Foreground sculpted snowy mound */}
          <path
            d={`M ${globeCx - globeR} ${globeCy + globeR * 0.38} Q ${globeCx - globeR * 0.35} ${globeCy + globeR * 0.24} ${globeCx} ${globeCy + globeR * 0.32} Q ${globeCx + globeR * 0.45} ${globeCy + globeR * 0.4} ${globeCx + globeR} ${globeCy + globeR * 0.3} L ${globeCx + globeR} ${globeCy + globeR} L ${globeCx - globeR} ${globeCy + globeR} Z`}
            fill="url(#m30-snow-bank)"
          />

          {/* Seamless interior swirling snow */}
          {innerFlakes.map((f, idx) => {
            const fallT = (((f.yNorm + 1) * 0.5 + progress * f.speed) % 1) * 2 - 1;
            const fy = globeCy + fallT * globeR * 0.92;
            const fx =
              globeCx +
              f.xNorm * globeR * 0.88 +
              Math.sin(theta + f.swirlPhase) * f.swirlAmp;
            return (
              <circle
                key={`if-${idx}`}
                cx={fx}
                cy={fy}
                r={f.r}
                fill="#ffffff"
                opacity={f.alpha}
              />
            );
          })}
        </g>

        {/* Glass specular crescent + subtle rim highlight */}
        <path
          d={`M ${globeCx - globeR * 0.72} ${globeCy - globeR * 0.15} A ${globeR * 0.84} ${globeR * 0.84} 0 0 1 ${globeCx + globeR * 0.22} ${globeCy - globeR * 0.84} A ${globeR * 0.92} ${globeR * 0.92} 0 0 0 ${globeCx - globeR * 0.56} ${globeCy + globeR * 0.22} Z`}
          fill="url(#m30-glass-sheen)"
        />
        <circle
          cx={globeCx}
          cy={globeCy}
          r={globeR * 0.985}
          fill="none"
          stroke="#ffffff"
          strokeOpacity={0.34}
          strokeWidth={Math.max(2, globeR * 0.012)}
        />

        {/* Metallic tiered pedestal base */}
        <rect
          x={globeCx - baseW * 0.46}
          y={baseTopY - baseH * 0.1}
          width={baseW * 0.92}
          height={baseH * 0.24}
          rx={baseH * 0.09}
          fill="url(#m30-pedestal-metal)"
          stroke={goldDark}
          strokeWidth={1.5}
        />
        <path
          d={`M ${globeCx - baseW * 0.44} ${baseTopY + baseH * 0.12} L ${globeCx + baseW * 0.44} ${baseTopY + baseH * 0.12} L ${globeCx + baseW * 0.56} ${baseTopY + baseH * 0.72} L ${globeCx - baseW * 0.56} ${baseTopY + baseH * 0.72} Z`}
          fill="url(#m30-pedestal-metal)"
          stroke={goldDark}
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
        <rect
          x={globeCx - baseW * 0.6}
          y={baseTopY + baseH * 0.7}
          width={baseW * 1.2}
          height={baseH * 0.22}
          rx={baseH * 0.08}
          fill="url(#m30-pedestal-metal)"
          stroke={goldDark}
          strokeWidth={1.5}
        />
      </svg>
    </AbsoluteFill>
  );
};

