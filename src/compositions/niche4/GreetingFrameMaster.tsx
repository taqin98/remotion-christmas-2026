import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { masterCompositionSchema } from '../../config/masterRegistry';
import { THEMES } from '../../config/themes';
import { oklchToRgba } from '../../utils/colorMath';
import { getCircularPhase } from '../../utils/loopMath';
import { createSeededRandom } from '../../utils/noiseAndRandom';

export const greetingFrameSchema = masterCompositionSchema.extend({
  borderStyle: z
    .enum(['doubleGold', 'cornerLeaf', 'artDeco'])
    .default('doubleGold'),
  ornamentDensity: z.enum(['low', 'medium', 'high']).default('low'),
  marginRatio: z.number().min(0.06).max(0.24).default(0.14),
});

export type GreetingFrameProps = z.infer<typeof greetingFrameSchema>;

const renderCornerOrnament = (
  borderStyle: GreetingFrameProps['borderStyle'],
  size: number,
  strokeW: number,
  accentHex: string,
  secondaryHex: string
) => {
  if (borderStyle === 'doubleGold') {
    return (
      <g>
        <path
          d={`M 0 ${size * 0.9} L 0 0 L ${size * 0.9} 0`}
          fill="none"
          stroke={accentHex}
          strokeWidth={strokeW * 1.4}
        />
        <path
          d={`M ${size * 0.14} ${size * 0.68} L ${size * 0.14} ${size * 0.14} L ${size * 0.68} ${size * 0.14}`}
          fill="none"
          stroke={secondaryHex}
          strokeWidth={strokeW * 0.85}
        />
        <path
          d={`M ${size * 0.14} 0 L ${size * 0.175} ${size * 0.105} L ${size * 0.28} ${size * 0.14} L ${size * 0.175} ${size * 0.175} L ${size * 0.14} ${size * 0.28} L ${size * 0.105} ${size * 0.175} L 0 ${size * 0.14} L ${size * 0.105} ${size * 0.105} Z`}
          fill={accentHex}
        />
      </g>
    );
  }

  if (borderStyle === 'cornerLeaf') {
    return (
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path
          d={`M 0 ${size * 0.85} Q ${size * 0.06} ${size * 0.15} ${size * 0.85} 0`}
          stroke={accentHex}
          strokeWidth={strokeW * 1.3}
        />
        <path
          d={`M ${size * 0.08} ${size * 0.42} L ${size * 0.22} ${size * 0.34} M ${size * 0.18} ${size * 0.24} L ${size * 0.36} ${size * 0.19} M ${size * 0.42} ${size * 0.08} L ${size * 0.34} ${size * 0.22}`}
          stroke={secondaryHex}
          strokeWidth={strokeW}
        />
        <circle cx={size * 0.09} cy={size * 0.09} r={strokeW * 2.2} fill={accentHex} />
      </g>
    );
  }

  return (
    <g fill="none" stroke={accentHex}>
      <polyline
        points={`0,${size * 0.78} 0,${size * 0.24} ${size * 0.24},${size * 0.24} ${size * 0.24},0 ${size * 0.78},0`}
        strokeWidth={strokeW * 1.35}
      />
      <line x1={0} y1={0} x2={size * 0.45} y2={size * 0.45} strokeWidth={strokeW * 0.8} stroke={secondaryHex} />
      <line x1={0} y1={0} x2={size * 0.56} y2={size * 0.22} strokeWidth={strokeW * 0.7} stroke={secondaryHex} />
      <line x1={0} y1={0} x2={size * 0.22} y2={size * 0.56} strokeWidth={strokeW * 0.7} stroke={secondaryHex} />
    </g>
  );
};

export const GreetingFrameMaster: React.FC<GreetingFrameProps> = ({
  theme,
  borderStyle,
  ornamentDensity,
  marginRatio,
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const palette = THEMES[theme];
  const minDim = Math.min(width, height);
  const { theta, cosTheta, sinTheta } = getCircularPhase(frame, durationInFrames);

  const starCount =
    ornamentDensity === 'low' ? 18 : ornamentDensity === 'medium' ? 34 : 52;

  const perimeterStars = useMemo(() => {
    const rng = createSeededRandom(20261211 + starCount * 7);
    return Array.from({ length: starCount }, (_, idx) => {
      // Concentrate ambient dots around the outer frame so center copy-space stays clean.
      const edge = idx % 4;
      const along = 0.06 + rng() * 0.88;
      const depth = 0.02 + rng() * (marginRatio * 0.75);
      const x =
        edge === 0 ? along : edge === 1 ? 1 - depth : edge === 2 ? along : depth;
      const y =
        edge === 0 ? depth : edge === 1 ? along : edge === 2 ? 1 - depth : along;
      return {
        x,
        y,
        r: 2 + rng() * 4,
        phase: rng() * Math.PI * 2,
      };
    });
  }, [starCount, marginRatio]);

  const pad = minDim * marginRatio;
  const innerPad = pad + minDim * 0.016;
  const frameW = width - pad * 2;
  const frameH = height - pad * 2;
  const innerW = width - innerPad * 2;
  const innerH = height - innerPad * 2;
  const strokeW = Math.max(2, minDim * 0.0022);
  const ornamentSize = minDim * 0.14;

  const gradX1 = `${50 + cosTheta * 45}%`;
  const gradY1 = `${50 + sinTheta * 45}%`;
  const gradX2 = `${50 - cosTheta * 45}%`;
  const gradY2 = `${50 - sinTheta * 45}%`;

  const corners = [
    { x: pad, y: pad, sx: 1, sy: 1 },
    { x: width - pad, y: pad, sx: -1, sy: 1 },
    { x: width - pad, y: height - pad, sx: -1, sy: -1 },
    { x: pad, y: height - pad, sx: 1, sy: -1 },
  ];

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 50% 50%, ${oklchToRgba(palette.oklch.surface, 1)} 0%, ${oklchToRgba(palette.oklch.background, 1)} 75%)`,
      }}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ display: 'block', width: '100%', height: '100%' }}
      >
        <defs>
          <linearGradient id="frameSheenGrad" x1={gradX1} y1={gradY1} x2={gradX2} y2={gradY2}>
            <stop offset="0%" stopColor={palette.hex.secondary} stopOpacity="0.55" />
            <stop offset="50%" stopColor={palette.hex.highlight} stopOpacity="0.98" />
            <stop offset="100%" stopColor={palette.hex.accent} stopOpacity="0.6" />
          </linearGradient>
        </defs>

        {/* Perimeter starlight dust */}
        {perimeterStars.map((star, idx) => {
          const alpha =
            0.25 + 0.65 * (0.5 + 0.5 * Math.sin(theta * 2 + star.phase));
          return (
            <circle
              key={idx}
              cx={star.x * width}
              cy={star.y * height}
              r={star.r * (minDim / 1080)}
              fill={palette.hex.highlight}
              opacity={alpha}
            />
          );
        })}

        {/* Primary framing hairlines */}
        <rect
          x={pad}
          y={pad}
          width={frameW}
          height={frameH}
          fill="none"
          stroke="url(#frameSheenGrad)"
          strokeWidth={strokeW * 1.3}
        />
        <rect
          x={innerPad}
          y={innerPad}
          width={innerW}
          height={innerH}
          fill="none"
          stroke={oklchToRgba(palette.oklch.secondary, 0.42)}
          strokeWidth={strokeW * 0.75}
        />

        {/* Mirrored corner ornaments */}
        {corners.map((corner, idx) => (
          <g
            key={idx}
            transform={`translate(${corner.x}, ${corner.y}) scale(${corner.sx}, ${corner.sy})`}
          >
            {renderCornerOrnament(
              borderStyle,
              ornamentSize,
              strokeW,
              palette.hex.accent,
              palette.hex.secondary
            )}
          </g>
        ))}
      </svg>
    </AbsoluteFill>
  );
};

