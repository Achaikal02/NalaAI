/**
 * Retrieval untuk lab Modul 6, ditulis ulang dari retrieval.py:
 * BM25, TF-IDF kata dan TF-IDF n-gram karakter (meniru TfidfVectorizer scikit-learn), RRF, dan metrik.
 * Pengurutan memakai stable sort, jadi skor yang sama diurutkan menurut nomor dokumen.
 */
import type { Doc, Q } from '../content/modul-6/data'

export type Lang = 'id' | 'en'
const SW: Record<Lang, Set<string>> = {
  id: new Set(`yang dan di ke dari untuk dengan atau ini itu saya kamu apa apakah bagaimana berapa
kapan siapa mana kalau jika tapi tetapi sudah belum bisa dapat ada akan harus dalam pada oleh
lalu juga secara karena saat setelah sebelum sampai hanya tidak`.split(/\s+/)),
  en: new Set(`the a an and or of to in on at for with from by is are was were be been it this that
i my me you your we our what which who when where why how can do does did will would should
if but not no so as than then there their they them its into about after before up out just only`.split(/\s+/)),
}
export const tokenize = (t: string, lang: Lang) => (t.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter(w => !SW[lang].has(w))

export class BM25 {
  docs: string[][]; tf: Map<string, number>[]; idf = new Map<string, number>(); avgdl: number; lang: Lang; k1: number; b: number
  constructor(texts: string[], lang: Lang, k1 = 1.5, b = 0.75) {
    this.lang = lang; this.k1 = k1; this.b = b
    this.docs = texts.map(t => tokenize(t, lang))
    this.avgdl = this.docs.reduce((s, d) => s + d.length, 0) / this.docs.length
    this.tf = this.docs.map(d => { const m = new Map<string, number>(); d.forEach(w => m.set(w, (m.get(w) ?? 0) + 1)); return m })
    const df = new Map<string, number>(); this.docs.forEach(d => new Set(d).forEach(w => df.set(w, (df.get(w) ?? 0) + 1)))
    const n = this.docs.length
    df.forEach((f, w) => this.idf.set(w, Math.log(1 + (n - f + 0.5) / (f + 0.5))))
  }
  score(query: string) {
    const q = tokenize(query, this.lang)
    return this.docs.map((d, i) => {
      const tf = this.tf[i], norm = this.k1 * (1 - this.b + (this.b * d.length) / this.avgdl)
      let s = 0
      for (const w of q) { const f = tf.get(w); if (f) s += (this.idf.get(w)! * f * (this.k1 + 1)) / (f + norm) }
      return s
    })
  }
}

/** n-gram karakter seperti analyzer="char_wb" scikit-learn. */
export function charWb(text: string, lo = 3, hi = 5) {
  const out: string[] = []
  for (const word of text.toLowerCase().replace(/\s\s+/g, ' ').split(/\s+/).filter(Boolean)) {
    const w = ' ' + word + ' '
    for (let n = lo; n <= hi; n++) {
      let off = 0
      out.push(w.slice(off, off + n))
      while (off + n < w.length) { off++; out.push(w.slice(off, off + n)) }
      if (off === 0) break
    }
  }
  return out
}

type Vec = Map<string, number>
/** TF-IDF dengan idf halus dan normalisasi L2, seperti TfidfVectorizer bawaan. */
export class Tfidf {
  idf = new Map<string, number>(); rows: Vec[]; analyze: (t: string) => string[]; sublinear: boolean
  constructor(texts: string[], analyze: (t: string) => string[], sublinear = false) {
    this.analyze = analyze; this.sublinear = sublinear
    const toks = texts.map(analyze), n = texts.length, df = new Map<string, number>()
    toks.forEach(t => new Set(t).forEach(w => df.set(w, (df.get(w) ?? 0) + 1)))
    df.forEach((f, w) => this.idf.set(w, Math.log((1 + n) / (1 + f)) + 1))
    this.rows = toks.map(t => this.vec(t))
  }
  vec(tokens: string[]): Vec {
    const c = new Map<string, number>()
    for (const w of tokens) if (this.idf.has(w)) c.set(w, (c.get(w) ?? 0) + 1)
    let nrm = 0
    c.forEach((v, w) => { const x = (this.sublinear ? 1 + Math.log(v) : v) * this.idf.get(w)!; c.set(w, x); nrm += x * x })
    nrm = Math.sqrt(nrm) || 1
    c.forEach((v, w) => c.set(w, v / nrm))
    return c
  }
  score(query: string) {
    const q = this.vec(this.analyze(query))
    return this.rows.map(r => { let s = 0; q.forEach((v, w) => { const x = r.get(w); if (x) s += v * x }); return s })
  }
}

/** Urutan indeks dari skor tertinggi; seri dipecah menurut indeks (stable). */
export const order = (s: number[]) => s.map((v, i) => [v, i] as const).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map(x => x[1])

export function rrf(lists: number[][], k = 60) {
  const t = new Array(lists[0].length).fill(0)
  for (const s of lists) order(s).forEach((idx, pos) => { t[idx] += 1 / (k + pos + 1) })
  return t
}

export type Method = 'word' | 'bm25' | 'char' | 'hybrid'
export function makeRetrievers(docs: Doc[], lang: Lang, k1 = 1.5, b = 0.75) {
  const texts = docs.map(d => `${d.judul}. ${d.isi}`)
  const bm = new BM25(texts, lang, k1, b), word = new Tfidf(texts, t => tokenize(t, lang)), char = new Tfidf(texts, t => charWb(t), true)
  const fns: Record<Method, (q: string) => number[]> = {
    word: q => word.score(q), bm25: q => bm.score(q), char: q => char.score(q), hybrid: q => rrf([bm.score(q), char.score(q)]),
  }
  return { fns, char, bm }
}

export function evaluate(f: (q: string) => number[], qs: Q[], ids: string[]) {
  const ranks = qs.map(p => order(f(p.q)).map(i => ids[i]).indexOf(p.gold) + 1)
  const n = ranks.length
  return { ranks, r1: ranks.filter(r => r === 1).length / n, r3: ranks.filter(r => r <= 3).length / n, mrr: ranks.reduce((s, r) => s + 1 / r, 0) / n }
}

/** Chunking per kata dengan overlap, sama dengan chunk_teks di mini-project. */
export function chunkText(text: string, size = 200, overlap = 50) {
  const w = text.split(/\s+/).filter(Boolean), out: { text: string; start: number; end: number }[] = []
  let s = 0
  while (s < w.length) {
    let len = 0, e = s
    while (e < w.length && len + w[e].length + 1 <= size) { len += w[e].length + 1; e++ }
    e = Math.max(e, s + 1)
    out.push({ text: w.slice(s, e).join(' '), start: s, end: e })
    if (e >= w.length) break
    let back = 0, n = e
    while (n > s + 1 && back + w[n - 1].length + 1 <= overlap) { back += w[n - 1].length + 1; n-- }
    s = n
  }
  return out
}
