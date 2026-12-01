export interface OklchColor {
  l: number;
  c: number;
  h: number;
}

export type LinearRgbTuple = [number, number, number];

export type ThemeColorSlot =
  | 'background'
  | 'surface'
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'highlight'
  | 'gridLine'
  | 'textPrimary';

export interface ThemeDefinition<TKey extends string = string> {
  key: TKey;
  label: string;
  isDark: boolean;
  oklch: Record<ThemeColorSlot, OklchColor>;
  linear: Record<ThemeColorSlot, LinearRgbTuple>;
  hex: Record<ThemeColorSlot, string>;
}

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

export const oklchToLinearRgb = (color: OklchColor): LinearRgbTuple => {
  const hueRadians = (color.h * Math.PI) / 180;
  const a = color.c * Math.cos(hueRadians);
  const b = color.c * Math.sin(hueRadians);

  const lPrime = color.l + 0.3963377774 * a + 0.2158037573 * b;
  const mPrime = color.l - 0.1055613458 * a - 0.0638541728 * b;
  const sPrime = color.l - 0.0894841775 * a - 1.291485548 * b;

  const l = lPrime * lPrime * lPrime;
  const m = mPrime * mPrime * mPrime;
  const s = sPrime * sPrime * sPrime;

  const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const blue = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;

  return [clamp01(r), clamp01(g), clamp01(blue)];
};

export const linearChannelToSrgb = (channel: number): number => {
  const clamped = clamp01(channel);
  return clamped <= 0.0031308
    ? 12.92 * clamped
    : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
};

export const linearRgbToHex = (rgb: LinearRgbTuple): string => {
  const toHexByte = (linearValue: number): string =>
    Math.round(linearChannelToSrgb(linearValue) * 255)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();

  return `#${toHexByte(rgb[0])}${toHexByte(rgb[1])}${toHexByte(rgb[2])}`;
};

export const oklchToHex = (color: OklchColor): string =>
  linearRgbToHex(oklchToLinearRgb(color));

export const oklchToRgba = (color: OklchColor, alpha = 1): string => {
  const linear = oklchToLinearRgb(color);
  const r = Math.round(linearChannelToSrgb(linear[0]) * 255);
  const g = Math.round(linearChannelToSrgb(linear[1]) * 255);
  const b = Math.round(linearChannelToSrgb(linear[2]) * 255);
  const clampedAlpha = clamp01(alpha);
  return clampedAlpha < 1
    ? `rgba(${r}, ${g}, ${b}, ${clampedAlpha.toFixed(3)})`
    : `rgb(${r}, ${g}, ${b})`;
};

export const oklchToCss = (color: OklchColor, alpha = 1): string => {
  const lPercent = (color.l * 100).toFixed(2);
  const cVal = color.c.toFixed(4);
  const hDeg = color.h.toFixed(2);
  return alpha < 1
    ? `oklch(${lPercent}% ${cVal} ${hDeg} / ${alpha})`
    : `oklch(${lPercent}% ${cVal} ${hDeg})`;
};

export const mixOklch = (
  from: OklchColor,
  to: OklchColor,
  t: number
): OklchColor => {
  const factor = clamp01(t);
  // Shortest-arc hue interpolation prevents muddy gray midpoints across opposing hues.
  const hueDelta = ((to.h - from.h + 540) % 360) - 180;
  const hue = (from.h + hueDelta * factor + 360) % 360;

  return {
    l: from.l + (to.l - from.l) * factor,
    c: from.c + (to.c - from.c) * factor,
    h: hue,
  };
};

export const mixOklchToLinearRgb = (
  from: OklchColor,
  to: OklchColor,
  t: number
): LinearRgbTuple => oklchToLinearRgb(mixOklch(from, to, t));

export const OKLCH_GLSL_SNIPPET = /* glsl */ `
vec3 oklchToLinearSrgb(vec3 lch) {
  float hRad = radians(lch.z);
  float a = lch.y * cos(hRad);
  float b = lch.y * sin(hRad);

  float l_ = lch.x + 0.3963377774 * a + 0.2158037573 * b;
  float m_ = lch.x - 0.1055613458 * a - 0.0638541728 * b;
  float s_ = lch.x - 0.0894841775 * a - 1.2914855480 * b;

  float l = l_ * l_ * l_;
  float m = m_ * m_ * m_;
  float s = s_ * s_ * s_;

  vec3 rgb = vec3(
    +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
  );

  return clamp(rgb, 0.0, 1.0);
}

vec3 mixOklchLinear(vec3 lchA, vec3 lchB, float t) {
  float factor = clamp(t, 0.0, 1.0);
  float hueDelta = mod(lchB.z - lchA.z + 540.0, 360.0) - 180.0;
  vec3 mixed = vec3(
    mix(lchA.x, lchB.x, factor),
    mix(lchA.y, lchB.y, factor),
    mod(lchA.z + hueDelta * factor + 360.0, 360.0)
  );
  return oklchToLinearSrgb(mixed);
}
`.trim();

export const buildThemeDefinition = <TKey extends string>(
  key: TKey,
  label: string,
  isDark: boolean,
  oklch: Record<ThemeColorSlot, OklchColor>
): ThemeDefinition<TKey> => {
  const slots = Object.keys(oklch) as ThemeColorSlot[];
  const linear = {} as Record<ThemeColorSlot, LinearRgbTuple>;
  const hex = {} as Record<ThemeColorSlot, string>;

  for (const slot of slots) {
    const linearRgb = oklchToLinearRgb(oklch[slot]);
    linear[slot] = linearRgb;
    hex[slot] = linearRgbToHex(linearRgb);
  }

  return {
    key,
    label,
    isDark,
    oklch,
    linear,
    hex,
  };
};

