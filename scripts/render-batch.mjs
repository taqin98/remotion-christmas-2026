import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const CLIPS_JSON_PATH = path.join(ROOT_DIR, 'src/data/clips-metadata.json');
const ENTRY_POINT = path.join(ROOT_DIR, 'src/index.ts');
const DEFAULT_OUT_DIR = path.join(ROOT_DIR, 'dist/renders');

const HOST_ARCH = os.arch();
const IS_APPLE_SILICON = HOST_ARCH === 'arm64';

const getDefaultConcurrency = () => {
  if (IS_APPLE_SILICON) {
    const cpuCount = os.cpus().length || 8;
    return Math.min(6, Math.max(4, Math.floor(cpuCount / 2)));
  }
  return 1;
};

const resolveBrowserExecutable = (cliValue) =>
  cliValue || process.env.REMOTION_BROWSER_EXECUTABLE || null;

const toEvenInt = (value) => Math.max(2, Math.round(value / 2) * 2);

const parseCliArgs = (argv) => {
  const options = {
    dryRun: false,
    niche: null,
    master: null,
    clips: null,
    limit: null,
    scale: 1,
    concurrency: getDefaultConcurrency(),
    concurrencySource: 'auto',
    gl: 'angle',
    outDir: DEFAULT_OUT_DIR,
    skipExisting: false,
    browserExecutable: null,
  };

  for (const arg of argv) {
    if (arg === '--dry-run') {
      options.dryRun = true;
    } else if (arg === '--skip-existing') {
      options.skipExisting = true;
    } else if (arg.startsWith('--niche=')) {
      options.niche = Number(arg.slice('--niche='.length));
    } else if (arg.startsWith('--master=')) {
      options.master = arg.slice('--master='.length).toUpperCase();
    } else if (arg.startsWith('--clip=')) {
      options.clips = new Set(
        arg
          .slice('--clip='.length)
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean)
      );
    } else if (arg.startsWith('--limit=')) {
      options.limit = Number(arg.slice('--limit='.length));
    } else if (arg.startsWith('--scale=')) {
      options.scale = Number(arg.slice('--scale='.length));
    } else if (arg.startsWith('--concurrency=')) {
      options.concurrency = Number(arg.slice('--concurrency='.length));
      options.concurrencySource = 'cli';
    } else if (arg.startsWith('--gl=')) {
      options.gl = arg.slice('--gl='.length);
    } else if (arg.startsWith('--out-dir=')) {
      options.outDir = path.resolve(ROOT_DIR, arg.slice('--out-dir='.length));
    } else if (arg.startsWith('--browser-executable=')) {
      options.browserExecutable = arg.slice('--browser-executable='.length);
    }
  }

  return options;
};

const loadBatchMatrix = () => {
  const clips = JSON.parse(fs.readFileSync(CLIPS_JSON_PATH, 'utf8'));
  return clips.map((clip) => ({
    clipNumber: clip.clipNumber,
    niche: clip.niche,
    masterId: clip.masterId,
    filename: clip.filename,
    compositionId: clip.compositionId,
    width: clip.width,
    height: clip.height,
    fps: clip.fps,
    durationInFrames: clip.durationInFrames,
    codec: clip.codec,
    proresProfile: clip.proresProfile,
    pixelFormat: clip.pixelFormat,
    crf: clip.crf,
    imageFormat: clip.imageFormat,
    inputProps: clip.inputProps,
  }));
};

const filterJobs = (matrix, options) => {
  let jobs = matrix;

  if (options.niche !== null) {
    jobs = jobs.filter((job) => job.niche === options.niche);
  }
  if (options.master !== null) {
    jobs = jobs.filter((job) => job.masterId === options.master);
  }
  if (options.clips !== null) {
    jobs = jobs.filter((job) => options.clips.has(job.filename));
  }
  if (options.limit !== null && options.limit > 0) {
    jobs = jobs.slice(0, options.limit);
  }

  return jobs;
};

const formatDuration = (ms) => `${(ms / 1000).toFixed(2)}s`;

const run = async () => {
  const options = parseCliArgs(process.argv.slice(2));
  const BATCH_MATRIX = loadBatchMatrix();
  const jobs = filterJobs(BATCH_MATRIX, options);

  if (jobs.length === 0) {
    console.log('No clips matched the provided filter criteria.');
    return;
  }

  const h264LoopCount = jobs.filter(
    (j) => j.codec === 'h264' && !j.filename.endsWith('_gs.mp4')
  ).length;
  const proresAlphaCount = jobs.filter((j) => j.codec === 'prores').length;
  const greenScreenCount = jobs.filter((j) => j.filename.endsWith('_gs.mp4')).length;

  console.log(
    `Host: ${os.platform()}-${HOST_ARCH} (${IS_APPLE_SILICON ? 'Apple Silicon' : 'Intel/x64'}) | Concurrency: ${options.concurrency} (${options.concurrencySource}) | GL: ${options.gl}`
  );
  console.log(
    `BATCH_MATRIX selected ${jobs.length} clip(s) | H.264 loops: ${h264LoopCount} | ProRes 4444 Alpha: ${proresAlphaCount} | Green Screen H.264: ${greenScreenCount}`
  );

  if (options.dryRun) {
    for (const job of jobs) {
      const encodingLabel =
        job.codec === 'prores'
          ? `prores/${job.proresProfile} (${job.pixelFormat}, ${job.imageFormat})`
          : `h264 crf=${job.crf} (${job.pixelFormat}, ${job.imageFormat})`;
      console.log(
        `[${String(job.clipNumber).padStart(3, '0')}] ${job.filename} -> ${job.compositionId} (${job.width}x${job.height} @ ${job.fps}fps, ${job.durationInFrames}f) | ${encodingLabel}`
      );
    }
    return;
  }

  const browserExecutable = resolveBrowserExecutable(options.browserExecutable);
  if (browserExecutable) {
    console.log(`Using browser executable: ${browserExecutable}`);
  }

  const [{ bundle }, { renderMedia, selectComposition }] = await Promise.all([
    import('@remotion/bundler'),
    import('@remotion/renderer'),
  ]);

  fs.mkdirSync(options.outDir, { recursive: true });
  console.log('Bundling Remotion project...');
  const bundleStartMs = Date.now();
  const serveUrl = await bundle({ entryPoint: ENTRY_POINT });
  console.log(`Bundle complete in ${formatDuration(Date.now() - bundleStartMs)}`);

  const report = [];
  for (let index = 0; index < jobs.length; index += 1) {
    const job = jobs[index];
    const outputLocation = path.join(options.outDir, job.filename);

    if (options.skipExisting && fs.existsSync(outputLocation)) {
      console.log(
        `[${index + 1}/${jobs.length}] Skipping existing ${job.filename}`
      );
      report.push({
        filename: job.filename,
        status: 'skipped',
        elapsedMs: 0,
      });
      continue;
    }

    const effectiveInputProps =
      options.scale !== 1
        ? {
            ...job.inputProps,
            width: toEvenInt(job.width * options.scale),
            height: toEvenInt(job.height * options.scale),
          }
        : job.inputProps;

    const clipStartMs = Date.now();
    console.log(
      `[${index + 1}/${jobs.length}] Rendering ${job.filename} (${job.compositionId}, ${effectiveInputProps.width}x${effectiveInputProps.height}, concurrency=${options.concurrency})...`
    );

    const chromiumOptions = options.gl ? { gl: options.gl } : undefined;

    const composition = await selectComposition({
      serveUrl,
      id: job.compositionId,
      inputProps: effectiveInputProps,
      ...(chromiumOptions ? { chromiumOptions } : {}),
      ...(browserExecutable ? { browserExecutable } : {}),
    });

    const isProres = job.codec === 'prores';
    let lastMilestone = 0;

    await renderMedia({
      composition,
      serveUrl,
      codec: job.codec,
      outputLocation,
      inputProps: effectiveInputProps,
      scale: 1,
      pixelFormat: job.pixelFormat,
      imageFormat: job.imageFormat,
      concurrency: options.concurrency,
      onProgress: ({ renderedFrames }) => {
        const pct = Math.floor((renderedFrames / job.durationInFrames) * 100);
        const milestone = Math.floor(pct / 25) * 25;
        if (milestone > lastMilestone && milestone > 0) {
          lastMilestone = milestone;
          console.log(
            `  [${job.filename}] ${milestone}% (${renderedFrames}/${job.durationInFrames}f)`
          );
        }
      },
      ...(chromiumOptions ? { chromiumOptions } : {}),
      ...(browserExecutable ? { browserExecutable } : {}),
      ...(isProres
        ? { proResProfile: job.proresProfile }
        : { crf: job.crf, jpegQuality: 95 }),
    });

    const elapsedMs = Date.now() - clipStartMs;
    console.log(
      `[${index + 1}/${jobs.length}] Finished ${job.filename} in ${formatDuration(elapsedMs)}`
    );

    report.push({
      filename: job.filename,
      compositionId: job.compositionId,
      codec: job.codec,
      pixelFormat: job.pixelFormat,
      scale: options.scale,
      hostArch: HOST_ARCH,
      concurrency: options.concurrency,
      elapsedMs,
      outputLocation,
      status: 'rendered',
    });
  }

  const reportPath = path.join(options.outDir, 'render-report.json');
  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  console.log(`Render report written -> ${path.relative(ROOT_DIR, reportPath)}`);
};

run().catch((error) => {
  console.error('Batch render failed:', error);
  process.exit(1);
});

