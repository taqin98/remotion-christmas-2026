import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { masterCompositionSchema } from '../../config/masterRegistry';
import { THEMES } from '../../config/themes';
import { oklchToRgba } from '../../utils/colorMath';
import { getCircularPhase } from '../../utils/loopMath';

export const snowflakeGridSchema = masterCompositionSchema.extend({
  gridDensity: z.number().int().min(3).max(10).default(6),
  strokeWeight: z.number().min(0.8).max(5).default(2),
  rotationStep: z.number().min(15).max(90).default(30),
});

export type SnowflakeGridProps = z.infer<typeof snowflakeGridSchema>;

const SnowflakeGlyph: React.FC<{ strokeWidth: number; accentColor: string }> = ({
  strokeWidth,
  accentColor,
}) => (
  <g stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" fill="none">
    {[0, 60, 120, 180, 240, 300].map((angle) => (
      <g key={angle} transform={`rotate(${angle})`}>
        <line x1={0} y1={0} x2={0} y2={-42} />
        <polyline points="-9,-26 0,-18 9,-26" />
        <polyline points="-6,-36 0,-30 6,-36" />
      </g>
    ))}
    <polygon
      points="0,-10 8.66,-5 8.66,5 0,10 -8.66,5 -8.66,-5"
      stroke={accentColor}
      strokeWidth={strokeWidth * 0.85}
    />
  </g>
);

export const SnowflakeGridMaster: React.FC<SnowflakeGridProps> = ({
  theme,
  gridDensity,
  strokeWeight,
  rotationStep,
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const palette = THEMES[theme];
  const minDim = Math.min(width, height);
  const { progress, theta } = getCircularPhase(frame, durationInFrames);

  const isVertical = height > width;
  const cols = isVertical ? Math.max(3, Math.round(gridDensity * 0.65)) : gridDensity;
  const rows = isVertical
    ? Math.round(gridDensity * 1.15)
    : Math.max(3, Math.round(gridDensity * 0.62));

  const cellW = width / cols;
  const cellH = height / rows;
  const glyphRadius = Math.min(cellW, cellH) * 0.34;
  const normStroke = Math.max(1.2, strokeWeight * 1.45);

  const nodes: Array<{
    cx: number;
    cy: number;
    col: number;
    row: number;
    isAlt: boolean;
  }> = [];

  for (let r = 0; r <= rows; r += 1) {
    const staggerX = r % 2 === 1 ? cellW * 0.5 : 0;
    for (let c = -1; c <= cols; c += 1) {
      nodes.push({
        cx: c * cellW + staggerX + cellW * 0.5,
        cy: r * cellH + cellH * 0.5,
        col: c,
        row: r,
        isAlt: (r + c) % 2 === 0,
      });
    }
  }

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 50% 50%, ${oklchToRgba(palette.oklch.surface, 1)} 0%, ${oklchToRgba(palette.oklch.background, 1)} 78%)`,
      }}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ display: 'block', width: '100%', height: '100%' }}
      >
        {/* Subtle Nordic connecting diamond lattice */}
        <g
          stroke={oklchToRgba(palette.oklch.gridLine, 0.16)}
          strokeWidth={minDim * 0.0012}
          fill="none"
        >
          {nodes.map((node, idx) => (
            <polygon
              key={`lat-${idx}`}
              points={`${node.cx},${node.cy - cellH * 0.5} ${node.cx + cellW * 0.5},${node.cy} ${node.cx},${node.cy + cellH * 0.5} ${node.cx - cellW * 0.5},${node.cy}`}
            />
          ))}
        </g>

        {/* Rotating 6-fold symmetric snowflakes */}
        {nodes.map((node, idx) => {
          const phaseWave =
            Math.sin(theta + node.col * 0.65 + node.row * 0.55) * 0.5 + 0.5;
          const rotDir = node.isAlt ? 1 : -1;
          // 60deg rotation aligns 6-fold geometry identically between frame 0 and end
          const rotDeg =
            (node.col + node.row) * rotationStep + progress * 60 * rotDir;
          const scaleFactor = (glyphRadius / 44) * (0.86 + 0.24 * phaseWave);
          const opacity = 0.42 + 0.48 * phaseWave;
          const color = node.isAlt ? palette.hex.highlight : palette.hex.secondary;

          return (
            <g
              key={`flk-${idx}`}
              transform={`translate(${node.cx.toFixed(2)}, ${node.cy.toFixed(2)}) rotate(${rotDeg.toFixed(2)}) scale(${scaleFactor.toFixed(4)})`}
              color={color}
              opacity={opacity}
            >
              <SnowflakeGlyph
                strokeWidth={normStroke}
                accentColor={palette.hex.accent}
              />
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

