import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Reproducible-install guard.
 *
 * The original GitHub Actions failure was:
 *   "Dependencies lock file is not found."
 * caused by `actions/setup-node` with `cache: npm` + `npm ci` while the
 * repository only shipped `bun.lock`.
 *
 * These assertions fail loudly if the repository ever returns to a state
 * where CI would not be able to resolve a deterministic dependency tree.
 */

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const packageJsonPath = path.join(ROOT, 'package.json');
const lockPath = path.join(ROOT, 'package-lock.json');
const nvmrcPath = path.join(ROOT, '.nvmrc');
const workflowPath = path.join(ROOT, '.github', 'workflows', 'deploy.yml');
const viteConfigPath = path.join(ROOT, 'vite.config.ts');
const notFoundPath = path.join(ROOT, 'public', '404.html');

interface PackageJson {
  name: string;
  version: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  engines?: { node?: string };
}

test('package-lock.json exists and is a valid npm lockfile v3', () => {
  assert.ok(
    fs.existsSync(lockPath),
    'package-lock.json is missing — CI runs `npm ci` and will fail with "Dependencies lock file is not found".'
  );
  const lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
  assert.equal(lock.lockfileVersion, 3, 'Expected npm lockfileVersion 3.');
  assert.ok(lock.packages && typeof lock.packages === 'object', 'Lockfile has no packages map.');
  assert.ok(
    lock.packages[''],
    'Lockfile root package entry is missing — run `npm install` to regenerate it.'
  );
});

test('package-lock.json root entry matches package.json name and version', () => {
  const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8')) as PackageJson;
  const lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
  const root = lock.packages[''];

  assert.equal(root.name, pkg.name, 'Lockfile name does not match package.json.');
  assert.equal(root.version, pkg.version, 'Lockfile version does not match package.json.');

  const lockDeps = { ...(root.dependencies ?? {}), ...(root.devDependencies ?? {}) };
  const pkgDeps = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
  assert.deepEqual(
    Object.keys(pkgDeps).sort(),
    Object.keys(lockDeps).sort(),
    'Dependency set drifted between package.json and package-lock.json — run `npm install` and commit the lockfile.'
  );
});

test('lockfile pins every direct dependency to an exact resolved version', () => {
  const lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
  const root = lock.packages[''];
  const direct = { ...(root.dependencies ?? {}), ...(root.devDependencies ?? {}) };
  const names = Object.keys(direct);

  for (const name of names) {
    const entry = lock.packages[`node_modules/${name}`];
    assert.ok(entry, `Lockfile has no resolved entry for "${name}".`);
    assert.ok(
      typeof entry.version === 'string' && entry.version.length > 0,
      `Lockfile entry for "${name}" has no pinned version.`
    );
    assert.ok(
      typeof entry.resolved === 'string' && entry.resolved.length > 0,
      `Lockfile entry for "${name}" has no resolved tarball URL — npm ci would not be reproducible.`
    );
    assert.ok(
      typeof entry.integrity === 'string' && entry.integrity.length > 0,
      `Lockfile entry for "${name}" has no integrity hash.`
    );
  }
});

test('every non-optional lockfile entry is resolved and integrity-checked', () => {
  const lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
  const unresolved: string[] = [];

  for (const [key, entry] of Object.entries<Record<string, unknown>>(lock.packages)) {
    if (!key) continue; // root package entry
    // Optional platform-specific packages (e.g. the wasm fallback nested
    // inside @tailwindcss/oxide-wasm32-wasi) are never installed on the
    // supported targets, so npm legitimately omits their tarball metadata.
    if (entry.optional === true) continue;
    if (typeof entry.resolved !== 'string' || entry.resolved.length === 0) {
      unresolved.push(`${key} (no resolved URL)`);
      continue;
    }
    if (typeof entry.integrity !== 'string' || entry.integrity.length === 0) {
      unresolved.push(`${key} (no integrity hash)`);
    }
  }

  assert.deepEqual(
    unresolved,
    [],
    `Lockfile entries missing reproducibility metadata:\n  ${unresolved.join('\n  ')}`
  );
});

test('exactly one package manager lockfile is committed', () => {
  const alternatives = ['package-lock.json', 'npm-shrinkwrap.json', 'yarn.lock', 'pnpm-lock.yaml', 'bun.lock'];
  const present = alternatives.filter((name) => fs.existsSync(path.join(ROOT, name)));
  assert.deepEqual(
    present,
    ['package-lock.json'],
    `Expected exactly one lockfile (package-lock.json), found: ${present.join(', ')}.`
  );
});

test('CI workflow installs with npm ci and caches npm', () => {
  const workflow = fs.readFileSync(workflowPath, 'utf8');
  assert.ok(
    /run:\s*npm ci/.test(workflow),
    'CI must install with `npm ci` so the lockfile is enforced.'
  );
  assert.ok(
    /cache:\s*['"]npm['"]/.test(workflow),
    'CI must declare `cache: npm` — without a lockfile this is what failed originally.'
  );
  assert.ok(
    !/bun install/.test(workflow),
    'CI must not mix Bun with npm. The project uses npm exclusively.'
  );
});

test('CI Node version is pinned via .nvmrc and matches package.json engines', () => {
  assert.ok(fs.existsSync(nvmrcPath), '.nvmrc is missing — CI and local dev must run the same Node version.');
  const nvm = fs.readFileSync(nvmrcPath, 'utf8').trim();
  assert.match(nvm, /^\d+$/, '.nvmrc must contain a bare major version.');

  const workflow = fs.readFileSync(workflowPath, 'utf8');
  assert.ok(
    /node-version-file:\s*['"]?\.nvmrc/.test(workflow),
    'CI must read the Node version from .nvmrc instead of hardcoding it.'
  );

  const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8')) as PackageJson;
  const engines = pkg.engines?.node ?? '';
  assert.ok(
    engines.includes(nvm),
    `package.json engines.node ("${engines}") must include the .nvmrc major (${nvm}).`
  );
});

test('GitHub Pages base and 404 redirect match the case-sensitive repository URL', () => {
  const viteConfig = fs.readFileSync(viteConfigPath, 'utf8');
  const notFound = fs.readFileSync(notFoundPath, 'utf8');
  assert.match(viteConfig, /GITHUB_PAGES === 'true' \? '\/KA-CRYSTAL\/' : '\/'/);
  assert.match(notFound, /\/KA-CRYSTAL\//);
  assert.doesNotMatch(viteConfig, /'\/kacrystal\/'/);
  assert.doesNotMatch(notFound, /\/kacrystal\//);
});

test('self-hosted font files referenced by the stylesheet exist and are non-empty', () => {
  const css = fs.readFileSync(path.join(ROOT, 'src', 'index.css'), 'utf8');
  const refs = [...css.matchAll(/url\(["']?\/fonts\/([A-Za-z0-9._-]+\.woff2)["']?\)/g)].map((m) => m[1]);
  assert.ok(refs.length > 0, 'No /fonts/*.woff2 references found in src/index.css.');
  const unique = [...new Set(refs)];
  for (const file of unique) {
    const full = path.join(ROOT, 'public', 'fonts', file);
    assert.ok(fs.existsSync(full), `Font file public/fonts/${file} is missing.`);
    assert.ok(fs.statSync(full).size > 0, `Font file public/fonts/${file} is empty.`);
  }
});

test('public brand, scene and texture assets referenced by the app exist', () => {
  const refs = [
    'assets/brand/kacrystal-og.png',
    'assets/brand/logo_symbol_gold.png',
    'assets/scenes/S01_Cover.webp',
    'assets/scenes/S02_BigIdea.webp',
    'assets/scenes/S03_Atelier.webp',
    'assets/scenes/S04_Opportunity.webp',
    'assets/scenes/S05_Universe.webp',
    'assets/scenes/S06_Craft.webp',
    'assets/scenes/S07_Collections.webp',
    'assets/scenes/S08_HeroPiece.webp',
    'assets/scenes/S09_Ecosystem.webp',
    'assets/scenes/S11_ARPreview.webp',
    'assets/scenes/S12_Journey.webp',
    'assets/scenes/S14_GiftBuilder.webp',
    'assets/textures/big-idea-fade.webp',
    'assets/textures/closing-fade.webp',
    'assets/textures/evolution-seam.webp',
  ];
  for (const rel of refs) {
    const full = path.join(ROOT, 'public', rel);
    assert.ok(fs.existsSync(full), `Public asset public/${rel} is missing.`);
    assert.ok(fs.statSync(full).size > 0, `Public asset public/${rel} is empty.`);
  }
});

test('public/404.html is valid UTF-8 with no lossy question-mark mojibake', () => {
  const raw = fs.readFileSync(path.join(ROOT, 'public', '404.html'));
  const text = raw.toString('utf8');
  assert.ok(!text.includes('\uFFFD'), 'public/404.html contains invalid UTF-8 replacement characters.');
  assert.ok(
    /<p>[^<]*[؀-ۿ]/.test(text),
    'public/404.html lost its Arabic text (mojibake "????").'
  );
  assert.match(text, /charset="UTF-8"/i, 'public/404.html must declare UTF-8.');
});
