import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

const ROOT_DIR = import.meta.dirname;

export default defineConfig(() => {
  // GitHub Pages project URLs are case-sensitive; the repository path is KA-CRYSTAL.
  const base = process.env.GITHUB_PAGES === 'true' ? '/KA-CRYSTAL/' : '/';
  return {
    base,
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'rewrite-css-public-fonts-base',
        apply: 'build',
        transformIndexHtml(html) {
          if (base === '/') return html;
          return html
            .replaceAll('href="/fonts/', `href="${base}fonts/`)
            .replaceAll('href="/assets/', `href="${base}assets/`)
            .replaceAll('content="/assets/', `content="${base}assets/`);
        },
        generateBundle(_opts, bundle) {
          if (base === '/') return;
          for (const asset of Object.values(bundle)) {
            if (asset.type === 'asset' && asset.fileName.endsWith('.css')) {
              const raw = typeof asset.source === 'string'
                ? asset.source
                : new TextDecoder().decode(asset.source);
              asset.source = raw
                .replaceAll('url(/fonts/', `url(${base}fonts/`)
                .replaceAll('url("/fonts/', `url("${base}fonts/`);
            }
          }
        },
      },
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(ROOT_DIR, 'dist');
          const srcAssets = path.resolve(ROOT_DIR, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
    ],
    build: {
      target: 'es2020',
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/three')) {
              return 'crystalScene';
            }
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(ROOT_DIR, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
