import React from 'react';

/**
 * Original, hand-built SVG decor primitives (holly, candy cane, gift box,
 * paper-cut snowflake, sparkle). No third-party artwork is used or traced,
 * so clips stay safe for microstock submission.
 * Every component draws in its own local unit space; scale/rotate from the parent.
 */

// ---------- Holly -------------------------------------------------------

export const buildHollyLeafPath = (
  length = 100,
  halfWidth = 26,
  spikes = 3
): string => {
  const steps = 72;
  const upper: string[] = [];
  const lower: string[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const envelope = Math.pow(Math.sin(Math.PI * t), 0.8);
    // 1 - |sin| has sharp peaks -> pointed holly spikes, soft valleys between.
    const tipU = 1 - Math.abs(Math.sin(spikes * Math.PI * t));
    const tipL = 1 - Math.abs(Math.sin(spikes * Math.PI * t + Math.PI / 2));
    const wU = halfWidth * envelope * (0.5 + 0.5 * tipU);
    const wL = halfWidth * envelope * (0.5 + 0.5 * tipL);
    upper.push(`${(t * length).toFixed(2)} ${(-wU).toFixed(2)}`);
    lower.push(`${(t * length).toFixed(2)} ${wL.toFixed(2)}`);
  }
  return `M ${upper.join(' L ')} L ${lower.reverse().join(' L ')} Z`;
};

const HOLLY_LEAF = buildHollyLeafPath(100, 27, 3);

const BACK_LEAVES = [
  { angle: -58, len: 0.82 },
  { angle: -30, len: 0.95 },
  { angle: 0, len: 1.05 },
  { angle: 30, len: 0.95 },
  { angle: 58, len: 0.82 },
];
const FRONT_LEAVES = [
  { angle: -44, len: 0.7 },
  { angle: -15, len: 0.82 },
  { angle: 15, len: 0.82 },
  { angle: 44, len: 0.7 },
];

export interface HollySprigProps {
  uid: string;
  /** Pixel length of the longest leaf. */
  size: number;
  /** Extra rotation in degrees (used for sway). */
  sway?: number;
  mirror?: boolean;
}

export const HollySprig: React.FC<HollySprigProps> = ({
  uid,
  size,
  sway = 0,
  mirror = false,
}) => {
  const k = size / 120;
  return (
    <g transform={`scale(${mirror ? -k : k}, ${k}) rotate(${sway})`}>
      <defs>
        <linearGradient id={`${uid}-leafBack`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1f6b34" />
          <stop offset="100%" stopColor="#0d3d1d" />
        </linearGradient>
        <linearGradient id={`${uid}-leafFront`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3fae57" />
          <stop offset="100%" stopColor="#1a6a31" />
        </linearGradient>
        <radialGradient id={`${uid}-berry`} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#ff7b6e" />
          <stop offset="45%" stopColor="#d3202c" />
          <stop offset="100%" stopColor="#7a0c16" />
        </radialGradient>
      </defs>
      {BACK_LEAVES.map((leaf, idx) => (
        <g key={`b${idx}`} transform={`rotate(${leaf.angle}) scale(${leaf.len})`}>
          <path
            d={HOLLY_LEAF}
            fill={`url(#${uid}-leafBack)`}
            stroke="#082a14"
            strokeWidth={1.4}
            strokeLinejoin="round"
          />
          <path d="M 4 0 L 92 0" stroke="#8be09b" strokeOpacity={0.35} strokeWidth={1.2} />
        </g>
      ))}
      {FRONT_LEAVES.map((leaf, idx) => (
        <g key={`f${idx}`} transform={`rotate(${leaf.angle}) scale(${leaf.len})`}>
          <path
            d={HOLLY_LEAF}
            fill={`url(#${uid}-leafFront)`}
            stroke="#0d3d1d"
            strokeWidth={1.4}
            strokeLinejoin="round"
          />
          <path d="M 4 0 L 92 0" stroke="#b9f2c3" strokeOpacity={0.45} strokeWidth={1.2} />
        </g>
      ))}
      {[
        { x: 0, y: 0, r: 12 },
        { x: -4, y: 17, r: 11 },
        { x: 14, y: 9, r: 11.5 },
      ].map((b, idx) => (
        <g key={idx}>
          <circle cx={b.x} cy={b.y} r={b.r} fill={`url(#${uid}-berry)`} />
          <circle cx={b.x - b.r * 0.32} cy={b.y - b.r * 0.34} r={b.r * 0.22} fill="#fff" opacity={0.75} />
        </g>
      ))}
    </g>
  );
};

// ---------- Candy cane --------------------------------------------------

export interface CandyCaneProps {
  length: number;
  thickness: number;
  sway?: number;
  mirror?: boolean;
}

export const CandyCane: React.FC<CandyCaneProps> = ({
  length,
  thickness,
  sway = 0,
  mirror = false,
}) => {
  const hook = length * 0.24;
  const d = `M 0 ${length} L 0 ${hook} A ${hook / 2} ${hook / 2} 0 0 1 ${hook} ${hook}`;
  return (
    <g transform={`scale(${mirror ? -1 : 1}, 1) rotate(${sway} 0 ${length})`}>
      <path d={d} fill="none" stroke="#6d0f18" strokeOpacity={0.55} strokeWidth={thickness + 4} strokeLinecap="round" />
      <path d={d} fill="none" stroke="#f4ede4" strokeWidth={thickness} strokeLinecap="round" />
      <path
        d={d}
        fill="none"
        stroke="#d3202c"
        strokeWidth={thickness}
        strokeDasharray={`${thickness * 0.72} ${thickness * 0.95}`}
      />
      <path d={d} fill="none" stroke="#ffffff" strokeOpacity={0.5} strokeWidth={thickness * 0.18} transform={`translate(${-thickness * 0.22} 0)`} />
    </g>
  );
};

// ---------- Gift box ----------------------------------------------------

export type GiftTone = 'red' | 'emerald' | 'royalBlue';

const GIFT_TONES: Record<GiftTone, [string, string, string]> = {
  red: ['#e2323d', '#9c0f1c', '#c11f2b'],
  emerald: ['#2f9a55', '#10502b', '#1f7a41'],
  royalBlue: ['#3b6fe0', '#14307f', '#274fb5'],
};

export interface GiftBoxProps {
  uid: string;
  /** Pixel width of the box. */
  size: number;
  tone?: GiftTone;
  ribbonLight: string;
  ribbonDark: string;
  rotate?: number;
}

export const GiftBox: React.FC<GiftBoxProps> = ({
  uid,
  size,
  tone = 'red',
  ribbonLight,
  ribbonDark,
  rotate = 0,
}) => {
  const k = size / 200;
  const [c1, c2, lid] = GIFT_TONES[tone];
  return (
    <g transform={`rotate(${rotate} ${size / 2} ${size * 0.95}) scale(${k})`}>
      <defs>
        <linearGradient id={`${uid}-body`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={c1} />
          <stop offset="100%" stopColor={c2} />
        </linearGradient>
        <linearGradient id={`${uid}-rib`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={ribbonDark} />
          <stop offset="45%" stopColor={ribbonLight} />
          <stop offset="100%" stopColor={ribbonDark} />
        </linearGradient>
      </defs>
      <rect x="10" y="74" width="180" height="108" rx="6" fill={`url(#${uid}-body)`} />
      <rect x="0" y="52" width="200" height="34" rx="6" fill={lid} />
      <rect x="0" y="52" width="200" height="8" rx="4" fill="#fff" opacity={0.18} />
      <rect x="84" y="52" width="32" height="130" fill={`url(#${uid}-rib)`} />
      {/* bow */}
      <path d="M100 52 C 58 -6, 14 8, 38 42 C 54 62, 90 56, 100 52 Z" fill={`url(#${uid}-rib)`} stroke={ribbonDark} strokeWidth="1.5" />
      <path d="M100 52 C 142 -6, 186 8, 162 42 C 146 62, 110 56, 100 52 Z" fill={`url(#${uid}-rib)`} stroke={ribbonDark} strokeWidth="1.5" />
      <path d="M100 56 L 74 96 L 90 92 Z" fill={ribbonDark} />
      <path d="M100 56 L 126 96 L 110 92 Z" fill={ribbonDark} />
      <circle cx="100" cy="52" r="13" fill={`url(#${uid}-rib)`} stroke={ribbonDark} strokeWidth="1.5" />
    </g>
  );
};

// ---------- Sparkle (4-point star) -------------------------------------

export const Sparkle: React.FC<{
  x: number;
  y: number;
  size: number;
  color: string;
  opacity: number;
  rotate?: number;
}> = ({ x, y, size, color, opacity, rotate = 0 }) => (
  <path
    transform={`translate(${x} ${y}) rotate(${rotate})`}
    d={`M 0 ${-size} Q 0 0 ${size} 0 Q 0 0 0 ${size} Q 0 0 ${-size} 0 Q 0 0 0 ${-size} Z`}
    fill={color}
    opacity={opacity}
  />
);

// ---------- Paper-cut snowflake ----------------------------------------

export type FlakeVariant = 0 | 1 | 2;

const FLAKE_ARMS: Record<FlakeVariant, string> = {
  // simple twig
  0: 'M 0 0 L 0 -50 M 0 -24 L -13 -37 M 0 -24 L 13 -37 M 0 -38 L -9 -47 M 0 -38 L 9 -47',
  // bold broad
  1: 'M 0 0 L 0 -52 M 0 -18 L -17 -35 M 0 -18 L 17 -35 M 0 -32 L -13 -47 M 0 -32 L 13 -47 M -6 -52 L 0 -58 L 6 -52',
  // lace
  2: 'M 0 0 L 0 -48 M 0 -16 L -9 -28 M 0 -16 L 9 -28 M 0 -30 L -15 -40 M 0 -30 L 15 -40 M 0 -42 L -6 -52 M 0 -42 L 6 -52',
};

export const Snowflake: React.FC<{
  size: number;
  variant: FlakeVariant;
  color?: string;
  rotate?: number;
}> = ({ size, variant, color = '#ffffff', rotate = 0 }) => {
  const k = size / 120;
  return (
    <g transform={`rotate(${rotate}) scale(${k})`}>
      <g
        fill="none"
        stroke={color}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={variant === 1 ? 7.5 : 5.5}
      >
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <path key={deg} d={FLAKE_ARMS[variant]} transform={`rotate(${deg})`} />
        ))}
      </g>
      <circle r={variant === 2 ? 9 : 6.5} fill={color} />
    </g>
  );
};
