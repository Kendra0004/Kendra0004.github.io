import { defineConfig } from 'vitest/config'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { gzipSync, brotliCompressSync, constants as zConstants } from 'node:zlib'
import { readdirSync, statSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join, extname } from 'node:path'

/**
 * Vite 8 (Rolldown) build config.
 *
 * Tuned for public deployment of a portfolio site:
 *  - the village (three.js/R3F/drei) is split into its own long-lived
 *    vendor chunk so content-only edits never re-download three.js,
 *  - React/router get their own vendor chunk,
 *  - gzip and brotli siblings are emitted next to every text asset so
 *    static hosts serve compressed files without extra plugins,
 *  - no sourcemaps in production (smaller output, no source exposure).
 */

/** Emit .gz and .br siblings for every text asset in dist/. */
function compressionPlugin(): Plugin {
  const TEXT_EXT = new Set(['.js', '.css', '.html', '.svg', '.json', '.txt', '.xml'])
  const COMPRESS_MIN = 1024 // skip tiny files — the header costs more
  let outDir = 'dist'
  return {
    name: 'hoshimura-compression',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir
    },
    closeBundle() {
      const walk = (dir: string) => {
        for (const entry of readdirSync(dir)) {
          const full = join(dir, entry)
          if (statSync(full).isDirectory()) {
            walk(full)
            continue
          }
          const ext = extname(full)
          if (!TEXT_EXT.has(ext)) continue
          const buf = readFileSync(full)
          if (buf.length < COMPRESS_MIN) continue
          writeFileSync(`${full}.gz`, gzipSync(buf, { level: 9 }))
          writeFileSync(
            `${full}.br`,
            brotliCompressSync(buf, {
              params: { [zConstants.BROTLI_PARAM_QUALITY]: 11 },
            }),
          )
        }
      }
      if (existsSync(outDir)) walk(outDir)
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), compressionPlugin()],
  build: {
    // Vendor splitting: three.js/R3F/drei change far less often than
    // village code, so cache them independently across deploys.
    rolldownOptions: {
      output: {
        advancedChunks: {
          groups: [
            {
              name: 'vendor-react',
              test: /node_modules[\/](react|react-dom|react-router|react-router-dom|scheduler|loose-envify)/,
            },
            {
              name: 'vendor-three',
              test: /node_modules[\/](three|@react-three|@drei|@pmndrs|maath|zustand|suspend-react|its-fine|mitt|url-optimizer|stats-gl|three-stdlib)/,
            },
            {
              name: 'vendor-ui',
              test: /node_modules[\/](lucide-react|clsx|tailwind-merge)/,
            },
          ],
        },
      },
    },
    // Sourcemaps stay off in production: smaller output and no
    // original source shipped to the public.
    sourcemap: false,
    // GLBs and images are fingerprinted by Vite's default asset
    // naming — safe to cache forever.
    assetsInlineLimit: 4096,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    coverage: {
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/test/**'],
    },
  },
})
