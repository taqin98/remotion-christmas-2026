import { z } from 'zod';
import projectConfig from '../../project.config.json';
import { bgModeSchema } from '../utils/loopMath';
import { ThemeKey, themeKeySchema } from './themes';
import { getVariantPreset, VariantKey } from './variantPresets';

export type NicheId = number;

export interface MasterDefinition {
  masterId: string;
  compositionId: string;
  displayName: string;
  niche: NicheId;
  folderName: string;
  defaultVariantKey: VariantKey;
  defaultWidth: number;
  defaultHeight: number;
  defaultFps: number;
  defaultDurationInFrames: number;
  isOverlayNiche: boolean;
}

export const masterCompositionSchema = z
  .object({
    masterId: z.string(),
    variantKey: z.string(),
    theme: themeKeySchema,
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    fps: z.number().int().positive(),
    durationInFrames: z.number().int().positive(),
    bgMode: bgModeSchema.optional(),
  })
  .passthrough();

export type MasterCompositionProps = z.infer<typeof masterCompositionSchema>;

interface ProjectMasterSpec {
  compositionId: string;
  displayName?: string;
  niche: number;
  fps: number;
  durationInFrames: number;
  defaultVariantKey?: string;
  defaultWidth?: number;
  defaultHeight?: number;
  isOverlayNiche?: boolean;
}

export const NICHE_FOLDERS: Record<number, string> = Object.fromEntries(
  Object.entries(projectConfig.niches).map(([key, folder]) => [Number(key), folder])
);

export const MASTER_REGISTRY: MasterDefinition[] = Object.entries(
  projectConfig.masters as Record<string, ProjectMasterSpec>
).map(([masterId, spec]) => {
  const defaultVariantKey = (spec.defaultVariantKey ??
    `${masterId.toLowerCase()}a`) as VariantKey;

  return {
    masterId,
    compositionId: spec.compositionId,
    displayName: spec.displayName ?? spec.compositionId,
    niche: spec.niche,
    folderName: NICHE_FOLDERS[spec.niche] ?? `Niche-${spec.niche}`,
    defaultVariantKey,
    defaultWidth: spec.defaultWidth ?? 3840,
    defaultHeight: spec.defaultHeight ?? 2160,
    defaultFps: spec.fps,
    defaultDurationInFrames: spec.durationInFrames,
    isOverlayNiche: Boolean(spec.isOverlayNiche),
  };
});

export const getMasterDefaultProps = (
  master: MasterDefinition
): MasterCompositionProps => {
  const preset = getVariantPreset(master.defaultVariantKey);
  const { masterId: _ignored, theme, ...variantProps } = preset;

  return {
    masterId: master.masterId,
    variantKey: master.defaultVariantKey,
    theme: theme as ThemeKey,
    width: master.defaultWidth,
    height: master.defaultHeight,
    fps: master.defaultFps,
    durationInFrames: master.defaultDurationInFrames,
    ...(master.isOverlayNiche ? { bgMode: 'alpha' as const } : {}),
    ...variantProps,
  };
};

