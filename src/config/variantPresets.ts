import variantPresetsJson from './variant-presets.json';
import { ThemeKey } from './themes';

export type VariantKey = keyof typeof variantPresetsJson;

export interface VariantPresetBase {
  masterId: string;
  theme: ThemeKey;
  [key: string]: unknown;
}

export const VARIANT_PRESETS = variantPresetsJson as Record<
  VariantKey,
  VariantPresetBase
>;

export const getVariantPreset = (variantKey: string): VariantPresetBase => {
  if (!(variantKey in VARIANT_PRESETS)) {
    throw new Error(`Unknown variant preset key: "${variantKey}"`);
  }
  return VARIANT_PRESETS[variantKey as VariantKey];
};

