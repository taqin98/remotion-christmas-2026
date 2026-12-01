import { z } from 'zod';
import { buildThemeDefinition, ThemeDefinition } from '../utils/colorMath';

export const themeKeySchema = z.enum([
  'primaryLight',
  'midnightDark',
  'glassAccent',
  'warmEditorial',
]);

export type ThemeKey = z.infer<typeof themeKeySchema>;

export const THEMES: Record<ThemeKey, ThemeDefinition<ThemeKey>> = {
  primaryLight: buildThemeDefinition(
    'primaryLight',
    'Primary Light',
    false,
    {
      background: { l: 0.982, c: 0.006, h: 245 },
      surface: { l: 0.945, c: 0.012, h: 245 },
      primary: { l: 0.875, c: 0.024, h: 245 },
      secondary: { l: 0.76, c: 0.045, h: 242 },
      accent: { l: 0.62, c: 0.085, h: 244 },
      highlight: { l: 0.995, c: 0.003, h: 240 },
      gridLine: { l: 0.84, c: 0.015, h: 245 },
      textPrimary: { l: 0.25, c: 0.025, h: 250 },
    }
  ),
  midnightDark: buildThemeDefinition(
    'midnightDark',
    'Midnight Dark',
    true,
    {
      background: { l: 0.155, c: 0.014, h: 255 },
      surface: { l: 0.21, c: 0.022, h: 250 },
      primary: { l: 0.76, c: 0.135, h: 198 },
      secondary: { l: 0.78, c: 0.165, h: 160 },
      accent: { l: 0.84, c: 0.145, h: 175 },
      highlight: { l: 0.92, c: 0.06, h: 195 },
      gridLine: { l: 0.34, c: 0.045, h: 215 },
      textPrimary: { l: 0.94, c: 0.015, h: 210 },
    }
  ),
  glassAccent: buildThemeDefinition(
    'glassAccent',
    'Glass Accent',
    true,
    {
      background: { l: 0.24, c: 0.085, h: 268 },
      surface: { l: 0.34, c: 0.115, h: 266 },
      primary: { l: 0.56, c: 0.165, h: 262 },
      secondary: { l: 0.71, c: 0.135, h: 245 },
      accent: { l: 0.82, c: 0.125, h: 205 },
      highlight: { l: 0.975, c: 0.015, h: 230 },
      gridLine: { l: 0.58, c: 0.08, h: 255 },
      textPrimary: { l: 0.97, c: 0.012, h: 245 },
    }
  ),
  warmEditorial: buildThemeDefinition(
    'warmEditorial',
    'Warm Editorial',
    false,
    {
      background: { l: 0.955, c: 0.018, h: 72 },
      surface: { l: 0.91, c: 0.028, h: 66 },
      primary: { l: 0.78, c: 0.075, h: 42 },
      secondary: { l: 0.67, c: 0.095, h: 35 },
      accent: { l: 0.56, c: 0.068, h: 335 },
      highlight: { l: 0.985, c: 0.01, h: 75 },
      gridLine: { l: 0.76, c: 0.045, h: 45 },
      textPrimary: { l: 0.28, c: 0.03, h: 45 },
    }
  ),
};

