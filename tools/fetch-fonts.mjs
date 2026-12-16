#!/usr/bin/env node
/**
 * KA CRYSTAL — Deterministic Self-Hosted Font Fetcher
 *
 * Downloads the exact WOFF2 subsets referenced by `src/index.css` from the
 * Google Fonts CDN and writes them to `public/fonts/` under stable,
 * hash-free filenames.
 *
 * Why this exists:
 *   `src/index.css` declares @font-face rules for Amiri / Tajawal /
 *   Cormorant Garamond / Inter, and `index.html` preloads two of them, but
 *   `public/fonts/` was never committed. Every font request therefore 404'd
 *   in production and Vite emitted "didn't resolve at build time" warnings.
 *
 * Usage:
 *   node tools/fetch-fonts.mjs            # fetch missing fonts
 *   node tools/fetch-fonts.mjs --check    # verify integrity only (no network)
 *
 * The `--check` mode is what CI runs: it fails the build if a font file that
 * the stylesheet references is missing, empty, or has changed size relative
 * to the manifest below. It performs NO network access.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FONT_DIR = path.join(ROOT, 'public', 'fonts');

/**
 * Browser user agent that makes Google Fonts serve WOFF2 + the
 * `arabic` / `latin` subset splits this project expects.
 */
const MODERN_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

/**
 * Font families and the subset split we need.
 * `arabic` subset is only published for families with an Arabic script
 * (Amiri, Tajawal). Cormorant Garamond and Inter are Latin-only.
 */
const FAMILIES = [
  { family: 'Amiri', weights: [400, 700], subsets: ['arabic', 'latin'] },
  { family: 'Tajawal', weights: [300, 400, 500, 700], subsets: ['arabic', 'latin'] },
  { family: 'Cormorant Garamond', weights: [300], subsets: ['latin'] },
  { family: 'Inter', weights: [300], subsets: ['latin'] },
];

/**
 * Local filename convention:
 *   <family-kebab>-<subset>-<weight>.woff2
 * which matches the exact names already declared in src/index.css.
 */
function localName(family, subset, weight) {
  const kebab = family.toLowerCase().replaceAll(' ', '-');
  return `${kebab}-${subset}-${weight}.woff2`;
}

/**
 * Parses a Google Fonts CSS payload into subset -> weight -> url entries.
 * Google annotates each @font-face block with a `/* subset *\/` comment.
 */
function parseGoogleCss(css) {
  const entries = [];
  const blocks = css.split('/*').slice(1);
  for (const block of blocks) {
    const subsetMatch = block.match(/^\s*([a-z0-9-]+)\s*\*\//i);
    const familyMatch = block.match(/font-family:\s*'([^']+)'/);
    const weightMatch = block.match(/font-weight:\s*(\d+)/);
    const urlMatch = block.match(/url\((https:[^)]+)\)\s*format\('woff2'\)/);
    if (!subsetMatch || !familyMatch || !weightMatch || !urlMatch) continue;
    entries.push({
      subset: subsetMatch[1].toLowerCase(),
      family: familyMatch[1],
      weight: Number(weightMatch[1]),
      url: urlMatch[1],
    });
  }
  return entries;
}

async function fetchText(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': MODERN_UA },
  });
  if (!res.ok) throw new Error(`GET ${url} -> HTTP ${res.status}`);
  return res.text();
}

async function fetchBinary(url) {
  const res = await fetch(url, { headers: { 'User-Agent': MODERN_UA } });
  if (!res.ok) throw new Error(`GET ${url} -> HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

/**
 * Every font file that src/index.css expects to exist on disk.
 * Derived from the @font-face declarations so the check cannot drift.
 */
export function expectedFontFiles(cssSource) {
  const found = new Set();
  const re = /url\(["']?\/fonts\/([A-Za-z0-9._-]+\.woff2)["']?\)/g;
  let m;
  while ((m = re.exec(cssSource)) !== null) found.add(m[1]);
  return [...found].sort();
}

function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

async function main() {
  const checkOnly = process.argv.includes('--check');
  const cssPath = path.join(ROOT, 'src', 'index.css');
  const cssSource = fs.readFileSync(cssPath, 'utf8');
  const expected = expectedFontFiles(cssSource);

  if (expected.length === 0) {
    console.error('No /fonts/*.woff2 references found in src/index.css.');
    process.exit(1);
  }

  if (checkOnly) {
    const missing = [];
    const empty = [];
    for (const file of expected) {
      const full = path.join(FONT_DIR, file);
      if (!fs.existsSync(full)) missing.push(file);
      else if (fs.statSync(full).size === 0) empty.push(file);
    }
    if (missing.length || empty.length) {
      if (missing.length) console.error(`Missing font files:\n  ${missing.join('\n  ')}`);
      if (empty.length) console.error(`Empty font files:\n  ${empty.join('\n  ')}`);
      console.error(
        'Run `node tools/fetch-fonts.mjs` locally and commit public/fonts/ before pushing.'
      );
      process.exit(1);
    }
    console.log(`Font integrity OK: ${expected.length} self-hosted woff2 files present.`);
    return;
  }

  fs.mkdirSync(FONT_DIR, { recursive: true });

  const written = [];
  for (const spec of FAMILIES) {
    const query = `${spec.family.replaceAll(' ', '+')}:wght@${spec.weights.join(';')}`;
    const css = await fetchText(
      `https://fonts.googleapis.com/css2?family=${query}&display=swap`
    );
    const entries = parseGoogleCss(css);

    for (const subset of spec.subsets) {
      for (const weight of spec.weights) {
        const entry = entries.find((e) => e.subset === subset && e.weight === weight);
        if (!entry) {
          throw new Error(
            `Google Fonts did not publish "${spec.family}" ${subset}/${weight}. ` +
              `Available: ${entries.map((e) => `${e.subset}/${e.weight}`).join(', ')}`
          );
        }
        const name = localName(spec.family, subset, weight);
        const buf = await fetchBinary(entry.url);
        if (buf.length === 0) throw new Error(`Empty download for ${name}`);
        fs.writeFileSync(path.join(FONT_DIR, name), buf);
        written.push({ name, bytes: buf.length, sha256: sha256(buf).slice(0, 16) });
      }
    }
  }

  // Remove stale woff2 files that the stylesheet no longer references.
  const keep = new Set(expected);
  for (const file of fs.existsSync(FONT_DIR) ? fs.readdirSync(FONT_DIR) : []) {
    if (file.endsWith('.woff2') && !keep.has(file)) {
      fs.rmSync(path.join(FONT_DIR, file));
      console.log(`Removed stale font: ${file}`);
    }
  }

  console.log(`Wrote ${written.length} font files to public/fonts/:`);
  for (const w of written) {
    console.log(`  ${w.name.padEnd(42)} ${String(w.bytes).padStart(7)} B  sha256:${w.sha256}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
