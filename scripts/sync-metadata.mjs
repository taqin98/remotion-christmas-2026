import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const PROJECT_CONFIG_PATH = path.join(ROOT_DIR, 'project.config.json');
const PRESETS_PATH = path.join(ROOT_DIR, 'src/config/variant-presets.json');
const OUTPUT_JSON_PATH = path.join(ROOT_DIR, 'src/data/clips-metadata.json');

const CLIP_PATTERN =
  /\*\s+\*\*Clip\s+(\d+)\s+\(`([^`]+)`\)\s+—\s+`([^`]+)`\*\*\s*\n\s*\*\s+\*\*Adobe Stock:\*\*\s+Title:\s+`([^`]+)`\s+\|\s+Category:\s+`([^`]+)\(ID:\s*(\d+)\)`\s+\|\s+Keywords:\s+`([^`]+)`\s*\n\s*\*\s+\*\*Shutterstock:\*\*\s+Description:\s+`([^`]+)`\s+\|\s+Categories:\s+`([^`]+)`\s+\|\s+Keywords:\s+`([^`]+)`/g;

const loadProjectConfig = () => {
  if (!fs.existsSync(PROJECT_CONFIG_PATH)) {
    throw new Error(`Missing project.config.json at ${PROJECT_CONFIG_PATH}`);
  }
  const config = JSON.parse(fs.readFileSync(PROJECT_CONFIG_PATH, 'utf8'));
  if (!config.catalogFile || !config.masters || typeof config.masters !== 'object') {
    throw new Error('project.config.json must define "catalogFile" and "masters".');
  }
  return config;
};

const splitKeywords = (raw) =>
  raw
    .split(',')
    .map((kw) => kw.trim())
    .filter(Boolean);

const main = () => {
  const projectConfig = loadProjectConfig();
  const catalogPath = path.resolve(ROOT_DIR, projectConfig.catalogFile);
  if (!fs.existsSync(catalogPath)) {
    throw new Error(`Missing catalog file: ${catalogPath}`);
  }

  const markdown = fs.readFileSync(catalogPath, 'utf8');
  const presets = JSON.parse(fs.readFileSync(PRESETS_PATH, 'utf8'));
  const masterSpecs = projectConfig.masters;
  const expectedClipCount = Number(projectConfig.expectedClipCount);

  const matches = [...markdown.matchAll(CLIP_PATTERN)];
  if (Number.isInteger(expectedClipCount) && expectedClipCount > 0) {
    if (matches.length !== expectedClipCount) {
      throw new Error(
        `Expected ${expectedClipCount} clips in ${projectConfig.catalogFile}, but parsed ${matches.length}.`
      );
    }
  } else if (matches.length === 0) {
    throw new Error(`No clips parsed from ${projectConfig.catalogFile}.`);
  }

  const clips = matches.map((match) => {
    const [
      ,
      clipNumberRaw,
      formatLabel,
      filename,
      adobeTitle,
      adobeCategoryName,
      adobeCategoryIdRaw,
      adobeKeywordsRaw,
      shutterstockDescription,
      shutterstockCategoriesRaw,
      shutterstockKeywordsRaw,
    ] = match;

    const clipNumber = Number(clipNumberRaw);
    const variantKey = filename.split('_')[0];
    const preset = presets[variantKey];
    if (!preset) {
      throw new Error(
        `Missing variant preset "${variantKey}" for clip ${clipNumber} (${filename}).`
      );
    }

    const masterSpec = masterSpecs[preset.masterId];
    if (!masterSpec) {
      throw new Error(
        `Missing master spec "${preset.masterId}" in project.config.json for variant "${variantKey}".`
      );
    }

    const isVertical = filename.includes('_916.');
    const defaultWidth = Number.isInteger(masterSpec.defaultWidth)
      ? masterSpec.defaultWidth
      : 3840;
    const defaultHeight = Number.isInteger(masterSpec.defaultHeight)
      ? masterSpec.defaultHeight
      : 2160;
    const width = isVertical ? 2160 : defaultWidth;
    const height = isVertical ? 3840 : defaultHeight;

    const isAlpha = filename.endsWith('_alp.mov');
    const isGreenScreen = filename.endsWith('_gs.mp4');

    const codec = isAlpha ? 'prores' : 'h264';
    const proresProfile = isAlpha ? '4444' : null;
    const pixelFormat = isAlpha ? 'yuva444p10le' : 'yuv420p';
    const crf = isAlpha ? null : 14;
    const imageFormat = isAlpha ? 'png' : 'jpeg';

    const { masterId: _ignoredMasterId, ...variantProps } = preset;
    const inputProps = {
      masterId: preset.masterId,
      variantKey,
      width,
      height,
      fps: masterSpec.fps,
      durationInFrames: masterSpec.durationInFrames,
      ...(Boolean(masterSpec.isOverlayNiche)
        ? { bgMode: isAlpha ? 'alpha' : isGreenScreen ? 'greenScreen' : 'alpha' }
        : {}),
      ...variantProps,
    };

    return {
      clipNumber,
      filename,
      formatLabel,
      niche: masterSpec.niche,
      masterId: preset.masterId,
      variantKey,
      compositionId: masterSpec.compositionId,
      width,
      height,
      fps: masterSpec.fps,
      durationInFrames: masterSpec.durationInFrames,
      codec,
      proresProfile,
      pixelFormat,
      crf,
      imageFormat,
      inputProps,
      adobeStock: {
        filename,
        title: adobeTitle.trim(),
        categoryName: adobeCategoryName.trim(),
        categoryId: Number(adobeCategoryIdRaw),
        keywords: splitKeywords(adobeKeywordsRaw),
        releases: '',
      },
      shutterstock: {
        filename,
        description: shutterstockDescription.trim(),
        categories: shutterstockCategoriesRaw
          .split(',')
          .map((cat) => cat.trim())
          .filter(Boolean),
        keywords: splitKeywords(shutterstockKeywordsRaw),
        matureContent: 'No',
        editorial: 'No',
      },
    };
  });

  const nicheCounts = clips.reduce((acc, clip) => {
    acc[clip.niche] = (acc[clip.niche] || 0) + 1;
    return acc;
  }, {});

  const nicheBreakdown = Object.keys(nicheCounts)
    .sort((a, b) => Number(a) - Number(b))
    .map((nicheKey) => `N${nicheKey}=${nicheCounts[nicheKey]}`)
    .join(', ');

  fs.mkdirSync(path.dirname(OUTPUT_JSON_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_JSON_PATH, `${JSON.stringify(clips, null, 2)}\n`, 'utf8');

  console.log(
    `Synced ${clips.length} clips -> ${path.relative(ROOT_DIR, OUTPUT_JSON_PATH)}`
  );
  console.log(`Breakdown by Niche: ${nicheBreakdown}`);
};

main();

