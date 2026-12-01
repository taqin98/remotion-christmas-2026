import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const PROJECT_CONFIG_PATH = path.join(ROOT_DIR, 'project.config.json');
const CLIPS_JSON_PATH = path.join(ROOT_DIR, 'src/data/clips-metadata.json');
const OUTPUT_DIR = path.join(ROOT_DIR, 'dist/metadata');
const ADOBE_CSV_PATH = path.join(OUTPUT_DIR, 'adobe_stock_upload.csv');
const SHUTTERSTOCK_CSV_PATH = path.join(OUTPUT_DIR, 'shutterstock_upload.csv');

const OFFICIAL_SHUTTERSTOCK_VIDEO_CATEGORIES = new Set([
  'Animals/Wildlife',
  'Arts',
  'Backgrounds/Textures',
  'Buildings/Landmarks',
  'Business/Finance',
  'Education',
  'Food and Drink',
  'Healthcare/Medical',
  'Holidays',
  'Industrial',
  'Nature',
  'Objects',
  'People',
  'Religion',
  'Science',
  'Signs/Symbols',
  'Sports/Recreation',
  'Technology',
  'Transportation',
]);

const FORBIDDEN_SHUTTERSTOCK_PHOTO_CATEGORIES = new Set([
  'Abstract',
  'Beauty/Fashion',
  'Celebrities',
  'Interiors',
  'Miscellaneous',
  'Parks/Outdoor',
  'Vintage',
]);

const FORBIDDEN_ADOBE_TITLE_TERMS = /\b(4k|hd|uhd|1080p|60fps|30fps|prores)\b/i;

const escapeCsvField = (value) => {
  const stringValue = String(value ?? '');
  if (
    stringValue.includes(',') ||
    stringValue.includes('"') ||
    stringValue.includes('\n') ||
    stringValue.includes('\r')
  ) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }
  return stringValue;
};

const toCsvRow = (fields) => fields.map(escapeCsvField).join(',');

const getExpectedClipCount = () => {
  if (!fs.existsSync(PROJECT_CONFIG_PATH)) {
    return null;
  }
  const config = JSON.parse(fs.readFileSync(PROJECT_CONFIG_PATH, 'utf8'));
  const parsed = Number(config.expectedClipCount);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

const validateClips = (clips, expectedClipCount) => {
  const errors = [];
  const seenFilenames = new Set();

  if (expectedClipCount !== null) {
    if (clips.length !== expectedClipCount) {
      errors.push(`Expected ${expectedClipCount} clips, found ${clips.length}.`);
    }
  } else if (clips.length === 0) {
    errors.push('Expected at least 1 clip, found 0.');
  }

  for (const clip of clips) {
    const prefix = `Clip ${clip.clipNumber} (${clip.filename})`;

    if (seenFilenames.has(clip.filename)) {
      errors.push(`${prefix}: Duplicate filename.`);
    }
    seenFilenames.add(clip.filename);

    if (clip.filename.length > 30) {
      errors.push(`${prefix}: Filename exceeds 30 chars (${clip.filename.length}).`);
    }
    if (clip.filename !== clip.filename.toLowerCase() || /\s/.test(clip.filename)) {
      errors.push(`${prefix}: Filename must be lowercase with no whitespace.`);
    }

    const { title, categoryId, keywords } = clip.adobeStock;
    if (title.length > 70) {
      errors.push(`${prefix}: Adobe title exceeds 70 chars (${title.length}).`);
    }
    if (title.includes(',')) {
      errors.push(`${prefix}: Adobe title contains forbidden comma: "${title}".`);
    }
    if (FORBIDDEN_ADOBE_TITLE_TERMS.test(title)) {
      errors.push(`${prefix}: Adobe title contains forbidden tech spec: "${title}".`);
    }
    if (!Number.isInteger(categoryId) || categoryId < 1 || categoryId > 21) {
      errors.push(`${prefix}: Invalid Adobe category ID (${categoryId}).`);
    }
    if (keywords.length < 15 || keywords.length > 49) {
      errors.push(`${prefix}: Adobe keyword count ${keywords.length} out of 15-49 range.`);
    }

    const { description, categories, keywords: ssKeywords } = clip.shutterstock;
    if (description.length > 200) {
      errors.push(
        `${prefix}: Shutterstock description exceeds 200 chars (${description.length}).`
      );
    }
    if (categories.length < 1 || categories.length > 2) {
      errors.push(
        `${prefix}: Shutterstock must have 1-2 categories, got ${categories.length}.`
      );
    }
    for (const category of categories) {
      if (FORBIDDEN_SHUTTERSTOCK_PHOTO_CATEGORIES.has(category)) {
        errors.push(
          `${prefix}: Forbidden photo-only Shutterstock category "${category}".`
        );
      } else if (!OFFICIAL_SHUTTERSTOCK_VIDEO_CATEGORIES.has(category)) {
        errors.push(
          `${prefix}: Unrecognized Shutterstock Video category "${category}".`
        );
      }
    }
    if (ssKeywords.length < 7 || ssKeywords.length > 50) {
      errors.push(
        `${prefix}: Shutterstock keyword count ${ssKeywords.length} out of 7-50 range.`
      );
    }
  }

  if (errors.length > 0) {
    throw new Error(`CSV validation failed:\n- ${errors.join('\n- ')}`);
  }
};

const main = () => {
  const expectedClipCount = getExpectedClipCount();
  const clips = JSON.parse(fs.readFileSync(CLIPS_JSON_PATH, 'utf8'));
  validateClips(clips, expectedClipCount);

  const adobeRows = [
    toCsvRow(['Filename', 'Title', 'Keywords', 'Category', 'Releases']),
    ...clips.map((clip) =>
      toCsvRow([
        clip.adobeStock.filename,
        clip.adobeStock.title,
        clip.adobeStock.keywords.join(', '),
        clip.adobeStock.categoryId,
        clip.adobeStock.releases,
      ])
    ),
  ];

  const shutterstockRows = [
    toCsvRow([
      'Filename',
      'Description',
      'Keywords',
      'Categories',
      'Mature Content',
      'Editorial',
    ]),
    ...clips.map((clip) =>
      toCsvRow([
        clip.shutterstock.filename,
        clip.shutterstock.description,
        clip.shutterstock.keywords.join(', '),
        clip.shutterstock.categories.join(', '),
        clip.shutterstock.matureContent,
        clip.shutterstock.editorial,
      ])
    ),
  ];

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(ADOBE_CSV_PATH, `${adobeRows.join('\n')}\n`, 'utf8');
  fs.writeFileSync(SHUTTERSTOCK_CSV_PATH, `${shutterstockRows.join('\n')}\n`, 'utf8');

  console.log(
    `Validated ${clips.length} clips (${clips.length * 2} platform listings) with 0 errors.`
  );
  console.log(`Exported: ${path.relative(ROOT_DIR, ADOBE_CSV_PATH)} (${adobeRows.length} lines)`);
  console.log(
    `Exported: ${path.relative(ROOT_DIR, SHUTTERSTOCK_CSV_PATH)} (${shutterstockRows.length} lines)`
  );
};

main();

