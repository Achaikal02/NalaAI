import RAW from 'virtual:mdx-raw'
import MiniSearch from 'minisearch'
import GithubSlugger from 'github-slugger'
import { MODULES } from '../data/modules'
import type { Lang } from './i18n'

export type Doc = { id: string; module: number; slug: string; section: string; sectionTitle: string; anchor: string; heading: string; text: string }

/* Semua file MDX dibaca sebagai teks mentah saat build (lihat plugin mdx-raw di vite.config.ts). Modul baru otomatis ikut terindeks. */

function clean(s: string) {
  return s
    .replace(/```[\s\S]*?```/g, ' ')                 // blok kode
    .replace(/code=\{`[\s\S]*?`\}/g, ' ')            // kode di CodeRunner
    .replace(/<\/?[A-Za-z][^>]*>/g, ' ')            // tag JSX/HTML
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')               // rumus blok
    .replace(/\$([^$\n]+)\$/g, '$1')                // rumus inline: simpan isinya
    .replace(/\\[a-zA-Z]+/g, ' ')
    .replace(/[*_`>#|{}]/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}

export function buildDocs(lang: Lang): Doc[] {
  const docs: Doc[] = []
  for (const [key, raw] of Object.entries(RAW)) {
    const dir = key.replace(/\.en$/, ''), isEn = key.endsWith('.en')
    if (isEn !== (lang === 'en')) continue
    const mod = MODULES.find(m => (lang === 'en' ? m.loadEn : m.load) && dir === `modul-${m.no}`)
    if (!mod) continue
    const body = raw.replace(/^(import|export) .*$/gm, '')
    const slugger = new GithubSlugger()
    // potong per <Section ...>
    const parts = body.split(/<Section\s/).slice(1)
    for (const part of parts) {
      const attr = (k: string) => new RegExp(`${k}="([^"]*)"`).exec(part)?.[1] ?? ''
      const id = attr('id'), title = attr('title'), short = attr('short')
      const inner = part.slice(part.indexOf('>') + 1).split('</Section>')[0]
      // potong lagi per heading ### supaya hasil pencarian bisa menunjuk ke sub-bagian
      const chunks = inner.split(/^### /m)
      chunks.forEach((ch, i) => {
        let heading = short, anchor = id, text = ch
        if (i > 0) { const nl = ch.indexOf('\n'); heading = ch.slice(0, nl).trim(); anchor = slugger.slug(heading); text = ch.slice(nl + 1) }
        // pecah teks panjang menjadi paragraf agar cuplikan relevan
        clean(text).split(/(?<=[.!?])\s+(?=[A-Z0-9“"(])/).reduce<string[]>((acc, s) => {
          if (!acc.length || acc[acc.length - 1].length > 260) acc.push(s); else acc[acc.length - 1] += ' ' + s
          return acc
        }, []).forEach((t, j) => {
          if (t.length < 25) return
          docs.push({ id: `${mod.no}:${id}:${i}:${j}`, module: mod.no, slug: mod.slug, section: id, sectionTitle: title, anchor, heading, text: t })
        })
      })
    }
  }
  return docs
}

const engines: Partial<Record<Lang, MiniSearch<Doc>>> = {}
export function getEngine(lang: Lang) {
  if (engines[lang]) return engines[lang]!
  const engine = new MiniSearch<Doc>({
    fields: ['heading', 'sectionTitle', 'text'],
    storeFields: ['module', 'slug', 'section', 'sectionTitle', 'anchor', 'heading', 'text'],
    searchOptions: { boost: { heading: 3, sectionTitle: 2 }, prefix: true, fuzzy: 0.2, combineWith: 'AND' },
  })
  engine.addAll(buildDocs(lang))
  engines[lang] = engine
  return engine
}

/** Cuplikan teks di sekitar kata yang dicari. */
export function snippet(text: string, terms: string[], len = 170) {
  const low = text.toLowerCase()
  let at = -1
  for (const t of terms) { const i = low.indexOf(t.toLowerCase()); if (i >= 0 && (at < 0 || i < at)) at = i }
  const start = Math.max(0, at - 50)
  return (start > 0 ? '…' : '') + text.slice(start, start + len) + (start + len < text.length ? '…' : '')
}
