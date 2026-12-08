import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import mdx from '@mdx-js/rollup'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import rehypeSlug from 'rehype-slug'
import rehypeHighlight from 'rehype-highlight'
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Plugin } from 'vite'

/** Modul virtual berisi teks mentah semua MDX, untuk indeks pencarian. */
function mdxRaw(): Plugin {
  const dir = resolve(__dirname, 'src/content'), ID = 'virtual:mdx-raw', RID = '\0' + ID
  return {
    name: 'mdx-raw',
    resolveId: id => (id === ID ? RID : null),
    load(id) {
      if (id !== RID) return null
      const out: Record<string, string> = {}
      for (const d of readdirSync(dir)) {
        for (const [file, key] of [['index.mdx', d], ['index.en.mdx', d + '.en']]) {
          const f = resolve(dir, d, file)
          if (existsSync(f)) { this.addWatchFile(f); out[key] = readFileSync(f, 'utf8') }
        }
      }
      return `export default ${JSON.stringify(out)}`
    },
  }
}

// VITE_BASE dipakai untuk GitHub Pages proyek, misalnya "/nala/"
export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  plugins: [
    mdxRaw(),
    {
      enforce: 'pre',
      ...mdx({
        providerImportSource: '@mdx-js/react',
        remarkPlugins: [remarkGfm, remarkMath],
        rehypePlugins: [rehypeSlug, [rehypeKatex, { strict: false }], [rehypeHighlight, { detect: false }]],
      }),
    },
    react({ include: /\.(mdx|tsx|ts)$/, babel: { compact: false } }),
  ],
  build: { chunkSizeWarningLimit: 1200 },
})
