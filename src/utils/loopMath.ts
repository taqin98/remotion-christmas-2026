import { Easing } from 'remotion';
import { z } from 'zod';

export const CHROMA_GREEN_HEX = '#00FF00';

export const bgModeSchema = z.enum(['alpha', 'greenScreen']);
export type BgMode = z.infer<typeof bgModeSchema>;

export interface CircularPhase {
  progress: number;
  theta: number;
  cosTheta: number;
  sinTheta: number;
}

export const getCircularPhase = (
  frame: number,
  durationInFrames: number
): CircularPhase => {
  const safeDuration = Math.max(1, durationInFrames);
  const wrappedFrame =
    ((frame % safeDuration) + safeDuration) % safeDuration;
  const progress = wrappedFrame / safeDuration;
  const theta = progress * Math.PI * 2;

  return {
    progress,
    theta,
    cosTheta: Math.cos(theta),
    sinTheta: Math.sin(theta),
  };
};

export const easeOutExpo = (t: number): number => {
  const clamped = Math.min(1, Math.max(0, t));
  return clamped === 1 ? 1 : 1 - Math.pow(2, -10 * clamped);
};

export const easeOutSwiss = Easing.bezier(0.16, 1, 0.3, 1);

export const easeWipeSymmetric = Easing.bezier(0.83, 0, 0.17, 1);

export const getOverlayBackground = (bgMode?: BgMode): string =>
  bgMode === 'greenScreen' ? CHROMA_GREEN_HEX : 'transparent';

export const easeInOutQuint = (t: number): number => {
  const clamped = Math.min(1, Math.max(0, t));
  return clamped < 0.5
    ? 16 * Math.pow(clamped, 5)
    : 1 - Math.pow(-2 * clamped + 2, 5) / 2;
};

