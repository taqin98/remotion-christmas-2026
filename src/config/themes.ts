import { z } from 'zod';
import { buildThemeDefinition, ThemeDefinition } from '../utils/colorMath';

export const themeKeySchema = z.enum([
  'crimsonGold',
  'nordicFrost',
  'emeraldPine',
  'midnight2027',
]);

export type ThemeKey = z.infer<typeof themeKeySchema>;

export const THEMES: Record<ThemeKey, ThemeDefinition<ThemeKey>> = {
  crimsonGold: buildThemeDefinition(
    'crimsonGold',
    'Crimson Velvet & Champagne Gold',
    true,
    {
      background: { l: 0.165, c: 0.068, h: 18 },
      surface: { l: 0.245, c: 0.092, h: 19 },
      primary: { l: 0.44, c: 0.155, h: 22 },
      secondary: { l: 0.78, c: 0.135, h: 82 },
      accent: { l: 0.85, c: 0.145, h: 86 },
      highlight: { l: 0.965, c: 0.025, h: 85 },
      gridLine: { l: 0.56, c: 0.085, h: 76 },
      textPrimary: { l: 0.97, c: 0.014, h: 82 },
    }
  ),
  nordicFrost: buildThemeDefinition(
    'nordicFrost',
    'Nordic Frost & Glacier Ice',
    true,
    {
      background: { l: 0.175, c: 0.042, h: 248 },
      surface: { l: 0.255, c: 0.058, h: 244 },
      primary: { l: 0.62, c: 0.095, h: 228 },
      secondary: { l: 0.82, c: 0.085, h: 212 },
      accent: { l: 0.9, c: 0.055, h: 205 },
      highlight: { l: 0.985, c: 0.012, h: 215 },
      gridLine: { l: 0.54, c: 0.048, h: 230 },
      textPrimary: { l: 0.975, c: 0.008, h: 220 },
    }
  ),
  emeraldPine: buildThemeDefinition(
    'emeraldPine',
    'Emerald Pine & Soft Gold',
    true,
    {
      background: { l: 0.17, c: 0.048, h: 158 },
      surface: { l: 0.245, c: 0.065, h: 156 },
      primary: { l: 0.42, c: 0.098, h: 152 },
      secondary: { l: 0.77, c: 0.125, h: 84 },
      accent: { l: 0.86, c: 0.135, h: 88 },
      highlight: { l: 0.965, c: 0.022, h: 86 },
      gridLine: { l: 0.52, c: 0.072, h: 146 },
      textPrimary: { l: 0.965, c: 0.015, h: 88 },
    }
  ),
  midnight2027: buildThemeDefinition(
    'midnight2027',
    'Midnight 2027 Obsidian Gold',
    true,
    {
      background: { l: 0.125, c: 0.015, h: 262 },
      surface: { l: 0.195, c: 0.026, h: 258 },
      primary: { l: 0.72, c: 0.138, h: 80 },
      secondary: { l: 0.84, c: 0.155, h: 88 },
      accent: { l: 0.91, c: 0.115, h: 92 },
      highlight: { l: 0.98, c: 0.028, h: 90 },
      gridLine: { l: 0.48, c: 0.085, h: 82 },
      textPrimary: { l: 0.98, c: 0.012, h: 88 },
    }
  ),
};
