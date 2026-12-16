#!/usr/bin/env node
/**
 * KA CRYSTAL — Scene Asset Optimiser
 *
 * The AI Studio source scenes are 2048x1152 PNGs weighing 1.6–3.2 MB each
 * (~30 MB total). Shipping those PNGs as-is destroys the LCP budget.
 *
 * This tool converts every canonical scene from `public/assets/aistudio/`
 * into a deterministic WebP under `public/assets/scenes/` (quality 80,
 * libwebp `picture` preset). The generated WebPs are committed, so CI does
 * NOT need ffmpeg: it runs `--check` to verify presence + size budgets.
 *
 *   node tools/build-scenes.mjs            # regenerate WebP scenes (needs ffmpeg)
 *   node tools/build-scenes.mjs --check    # verify committed WebPs (CI mode)
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const AISTUDIO_DIR = path.join(ROOT, 'public', 'assets', 'aistudio');
const OUT_DIR = path.join(ROOT, 'public', 'assets', 'scenes');

/** Output file name -> AI Studio PNG source. Explicit mapping only. */
const SCENE_MAP = {
  'S01_Cover.webp': 'S01_Cover_244b6a54.png',
  'S02_BigIdea.webp': 'S02_BigIdea_cd58befb.png',
  'S03_Atelier.webp': 'S03_Atelier_6175cb61.png',
  'S04_Opportunity.webp': 'S04_Opportunity_addb1175.png',
  'S05_Universe.webp': 'S05_Universe_5b97a7db.png',
  'S06_Craft.webp': 'S06_Craft_f49242e2.png',
  'S07_Collections.webp': 'S07_Collections_9a266df4.png',
  'S08_HeroPiece.webp': 'S08_HeroPiece_faa9770f.png',
  'S09_Ecosystem.webp': 'S09_Ecosystem_b361dac4.png',
  'S11_ARPreview.webp': 'S11_ARPreview_2566dbfc.png',
  'S12_Journey.webp': 'S12_Journey_7179530c.png',
  'S14_GiftBuilder.webp': 'S14_GiftBuilder_00b5396f.png',
};

/** Budgets keep a regression (e.g. an accidental PNG commit) visible. */
const MAX_BYTES_PER_SCENE = 700 * 1024; // 700 KB
const MAX_TOTAL_BYTES = 4.5 * 1024 * 1024; // 4.5 MB for all 12 scenes

function formatKB(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function check() {
  const problems = [];
  let total = 0;
  let verified = 0;

  for (const [outName, sourceName] of Object.entries(SCENE_MAP)) {
    const source = path.join(AISTUDIO_DIR, sourceName);
    const target = path.join(OUT_DIR, outName);

    if (!fs.existsSync(source)) {
      problems.push(`missing AI Studio source: public/assets/aistudio/${sourceName}`);
      continue;
    }
    if (!fs.existsSync(target)) {
      problems.push(`missing optimised scene: public/assets/scenes/${outName}`);
      continue;
    }
    const size = fs.statSync(target).size;
    if (size === 0) {
      problems.push(`empty optimised scene: public/assets/scenes/${outName}`);
      continue;
    }
    if (size > MAX_BYTES_PER_SCENE) {
      problems.push(
        `scene over budget: public/assets/scenes/${outName} is ${formatKB(size)} (max ${formatKB(MAX_BYTES_PER_SCENE)})`
      );
      continue;
    }
    total += size;
    verified++;
  }

  if (total > MAX_TOTAL_BYTES) {
    problems.push(
      `scenes total ${formatKB(total)} exceeds budget ${formatKB(MAX_TOTAL_BYTES)}`
    );
  }

  // Legacy PNG scenes must not come back into public/ (they live in aistudio/).
  if (fs.existsSync(OUT_DIR)) {
    const strayPngs = fs.readdirSync(OUT_DIR).filter((f) => f.toLowerCase().endsWith('.png'));
    for (const stray of strayPngs) {
      problems.push(`unoptimised PNG in public/assets/scenes/: ${stray} (use the WebP build)`);
    }
  }

  if (problems.length > 0) {
    console.error('Scene asset problems:\n  ' + problems.join('\n  '));
    console.error('Run `node tools/build-scenes.mjs` locally (requires ffmpeg) and commit the WebPs.');
    process.exit(1);
  }

  console.log(
    `Scene integrity OK: ${verified} WebP scenes, ${formatKB(total)} total (budget ${formatKB(MAX_TOTAL_BYTES)}).`
  );
}

function build() {
  const probe = spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' });
  if (probe.error || probe.status !== 0) {
    console.error('ffmpeg is required to build scenes. Install ffmpeg and retry.');
    process.exit(1);
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  let total = 0;

  for (const [outName, sourceName] of Object.entries(SCENE_MAP)) {
    const source = path.join(AISTUDIO_DIR, sourceName);
    const target = path.join(OUT_DIR, outName);
    if (!fs.existsSync(source)) {
      console.error(`Missing source: ${sourceName}`);
      process.exit(1);
    }

    const res = spawnSync(
      'ffmpeg',
      [
        '-y',
        '-hide_banner',
        '-loglevel',
        'error',
        '-i',
        source,
        '-c:v',
        'libwebp',
        '-quality',
        '80',
        '-compression_level',
        '6',
        '-preset',
        'picture',
        target,
      ],
      { encoding: 'utf8' }
    );
    if (res.status !== 0) {
      console.error(`ffmpeg failed for ${sourceName}:\n${res.stderr}`);
      process.exit(1);
    }
    const inSize = fs.statSync(source).size;
    const outSize = fs.statSync(target).size;
    total += outSize;
    console.log(
      `${outName}: ${formatKB(inSize)} -> ${formatKB(outSize)} (-${Math.round((1 - outSize / inSize) * 100)}%)`
    );
  }

  // Remove legacy PNG copies from public/assets/scenes (sources remain in aistudio/).
  for (const file of fs.readdirSync(OUT_DIR)) {
    if (file.toLowerCase().endsWith('.png')) {
      fs.rmSync(path.join(OUT_DIR, file));
      console.log(`removed legacy PNG: public/assets/scenes/${file}`);
    }
  }

  console.log(`Built ${Object.keys(SCENE_MAP).length} WebP scenes, ${formatKB(total)} total.`);
}

if (process.argv.includes('--check')) {
  check();
} else {
  build();
}
