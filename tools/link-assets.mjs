#!/usr/bin/env node
/**
 * KA CRYSTAL — Deterministic Asset Linker
 *
 * The AI Studio design deliverable landed in `public/assets/aistudio/` with
 * hash-suffixed filenames (`S01_Cover_244b6a54.png`). The application code
 * and the asset manifest both reference stable, hash-free public paths
 * (`/assets/scenes/S01_Cover.png`).
 *
 * This tool materialises the stable public paths from the canonical
 * AI Studio sources. It runs in two modes:
 *
 *   node tools/link-assets.mjs            # create/repair the public paths
 *   node tools/link-assets.mjs --check    # verify integrity only (no writes)
 *
 * `--check` is what CI runs: it fails when a referenced public asset is
 * missing, empty, or byte-identical check fails against its source.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const AISTUDIO_DIR = path.join(PUBLIC_DIR, 'assets', 'aistudio');

/**
 * Public path -> AI Studio source file.
 * The mapping is explicit (not glob-derived) so a rename in the AI Studio
 * export surfaces as a hard failure instead of silently producing a
 * different asset.
 */
const ASSET_MAP = {
  'assets/brand/kacrystal-og.png': 'kacrystal-og_586f31a3.png',
  'assets/brand/logo_symbol_gold.png': 'logo_symbol_gold_c7afbaff.png',
  'assets/brand/logo_symbol_white.png': 'logo_symbol_white_c707273d.png',
  'assets/brand/logo_lockup_horizontal.png': 'logo_lockup_horizontal_acc374bb.png',
  'assets/brand/logo_lockup_stacked.png': 'logo_lockup_stacked_d0273f64.png',
  'assets/scenes/S01_Cover.png': 'S01_Cover_244b6a54.png',
  'assets/scenes/S02_BigIdea.png': 'S02_BigIdea_cd58befb.png',
  'assets/scenes/S03_Atelier.png': 'S03_Atelier_6175cb61.png',
  'assets/scenes/S04_Opportunity.png': 'S04_Opportunity_addb1175.png',
  'assets/scenes/S05_Universe.png': 'S05_Universe_5b97a7db.png',
  'assets/scenes/S06_Craft.png': 'S06_Craft_f49242e2.png',
  'assets/scenes/S07_Collections.png': 'S07_Collections_9a266df4.png',
  'assets/scenes/S08_HeroPiece.png': 'S08_HeroPiece_faa9770f.png',
  'assets/scenes/S09_Ecosystem.png': 'S09_Ecosystem_b361dac4.png',
  'assets/scenes/S11_ARPreview.png': 'S11_ARPreview_2566dbfc.png',
  'assets/scenes/S12_Journey.png': 'S12_Journey_7179530c.png',
  'assets/scenes/S14_GiftBuilder.png': 'S14_GiftBuilder_00b5396f.png',
  'assets/textures/big-idea-fade.webp': 'big-idea-fade-bb6afe74e8f3_bb6afe74.webp',
  'assets/textures/closing-fade.webp': 'closing-fade-8a6ed63b106f_8a6ed63b.webp',
  'assets/textures/evolution-seam.webp': 'evolution-seam-c20334d380ae_c20334d3.webp',
};

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function main() {
  const checkOnly = process.argv.includes('--check');
  const problems = [];
  let verified = 0;

  for (const [publicRel, sourceName] of Object.entries(ASSET_MAP)) {
    const source = path.join(AISTUDIO_DIR, sourceName);
    const target = path.join(PUBLIC_DIR, publicRel);

    if (!fs.existsSync(source)) {
      problems.push(`missing source: public/assets/aistudio/${sourceName}`);
      continue;
    }
    const sourceSize = fs.statSync(source).size;
    if (sourceSize === 0) {
      problems.push(`empty source: public/assets/aistudio/${sourceName}`);
      continue;
    }

    if (checkOnly) {
      if (!fs.existsSync(target)) {
        problems.push(`missing public asset: public/${publicRel}`);
        continue;
      }
      if (fs.statSync(target).size === 0) {
        problems.push(`empty public asset: public/${publicRel}`);
        continue;
      }
      if (sha256(target) !== sha256(source)) {
        problems.push(`content mismatch: public/${publicRel} != aistudio/${sourceName}`);
        continue;
      }
      verified++;
      continue;
    }

    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(source, target);
    verified++;
  }

  if (problems.length > 0) {
    console.error('Asset integrity problems:\n  ' + problems.join('\n  '));
    console.error(
      'Run `node tools/link-assets.mjs` locally and commit the generated public paths.'
    );
    process.exit(1);
  }

  if (checkOnly) {
    console.log(`Asset integrity OK: ${verified} public assets match their AI Studio sources.`);
  } else {
    console.log(`Linked ${verified} public assets from public/assets/aistudio/.`);
  }
}

main();
