/**
 * Mini-GPT dari Modul 5, dijalankan di browser.
 * Bobot hasil training PyTorch (float16) dimuat dari public/models/mini-gpt/.
 * Arsitektur sama persis dengan mini_gpt.py: pre-LayerNorm, causal self-attention 4 head, FFN 4× dengan GELU.
 */

export type Manifest = { vocab: string[]; block: number; d: number; heads: number; layers: number; tensors: { name: string; shape: number[]; offset: number; size: number }[] }
type T = Float32Array

function f16(h: number) {
  const s = h & 0x8000 ? -1 : 1, e = (h >> 10) & 0x1f, m = h & 0x3ff
  if (e === 0) return s * 2 ** -14 * (m / 1024)
  if (e === 31) return m ? NaN : s * Infinity
  return s * 2 ** (e - 15) * (1 + m / 1024)
}
const erf = (x: number) => { // Abramowitz–Stegun 7.1.26, galat < 1,5e-7
  const t = 1 / (1 + 0.3275911 * Math.abs(x))
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x)
  return x >= 0 ? y : -y
}
const gelu = (x: number) => 0.5 * x * (1 + erf(x / Math.SQRT2))

export type Forward = { logits: T[]; attn: T[][][] /* [layer][head][t] baris bobot */ }

export class MiniGPT {
  m: Manifest
  w: Record<string, T> = {}
  stoi: Record<string, number>
  constructor(m: Manifest, buf: ArrayBuffer) {
    this.m = m
    const u16 = new Uint16Array(buf)
    for (const t of m.tensors) { const a = new Float32Array(t.size); for (let i = 0; i < t.size; i++) a[i] = f16(u16[t.offset + i]); this.w[t.name] = a }
    this.stoi = Object.fromEntries(m.vocab.map((c, i) => [c, i]))
  }
  /** Versi acak (sebelum training) dengan bentuk yang sama, untuk perbandingan. */
  static randomLike(src: MiniGPT, seed = 7): MiniGPT {
    const g = Object.create(MiniGPT.prototype) as MiniGPT
    g.m = src.m; g.stoi = src.stoi; g.w = {}
    let s = seed >>> 0
    const r = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return (((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1 }
    for (const t of src.m.tensors) {
      const a = new Float32Array(t.size), n = t.name
      if (n.includes('ln') && n.endsWith('weight')) a.fill(1)
      else if (n.endsWith('bias') || n.includes('ln')) a.fill(0)
      else if (n.includes('emb')) for (let i = 0; i < a.length; i++) a[i] = r() * 1.7
      else { const b = 1 / Math.sqrt(t.shape[1]); for (let i = 0; i < a.length; i++) a[i] = r() * b }
      g.w[n] = a
    }
    return g
  }
  encode(s: string) { return [...s].filter(c => c in this.stoi).map(c => this.stoi[c]) }
  decode(ids: number[]) { return ids.map(i => this.m.vocab[i]).join('') }

  private lin(x: T, W: T, b: T, nin: number, nout: number) {
    const y = new Float32Array(nout)
    for (let o = 0; o < nout; o++) { let s = b[o]; const off = o * nin; for (let i = 0; i < nin; i++) s += W[off + i] * x[i]; y[o] = s }
    return y
  }
  private ln(x: T, g: T, b: T) {
    const n = x.length; let m = 0, v = 0
    for (let i = 0; i < n; i++) m += x[i]; m /= n
    for (let i = 0; i < n; i++) v += (x[i] - m) ** 2; v /= n
    const r = 1 / Math.sqrt(v + 1e-5), y = new Float32Array(n)
    for (let i = 0; i < n; i++) y[i] = (x[i] - m) * r * g[i] + b[i]
    return y
  }

  /** Forward penuh untuk maksimal `block` token terakhir. */
  forward(ids: number[], wantAttn = false): Forward {
    const { d: D, heads: H, layers: L, block } = this.m, w = this.w, hd = D / H, sc = 1 / Math.sqrt(hd)
    ids = ids.slice(-block)
    const Tn = ids.length
    let x: T[] = ids.map((id, t) => { const a = new Float32Array(D); for (let i = 0; i < D; i++) a[i] = w['tok_emb.weight'][id * D + i] + w['pos_emb.weight'][t * D + i]; return a })
    const attn: T[][][] = []
    for (let l = 0; l < L; l++) {
      const p = `blocks.${l}.`
      const qkv = x.map(v => this.lin(this.ln(v, w[p + 'ln1.weight'], w[p + 'ln1.bias']), w[p + 'attn.qkv.weight'], w[p + 'attn.qkv.bias'], D, 3 * D))
      const cat = x.map(() => new Float32Array(D)), la: T[][] = []
      for (let h = 0; h < H; h++) {
        const rows: T[] = []
        for (let t = 0; t < Tn; t++) {
          const sc_ = new Float32Array(t + 1); let mx = -Infinity
          for (let u = 0; u <= t; u++) { let s = 0; for (let i = 0; i < hd; i++) s += qkv[t][h * hd + i] * qkv[u][D + h * hd + i]; s *= sc; sc_[u] = s; if (s > mx) mx = s }
          let z = 0; for (let u = 0; u <= t; u++) { sc_[u] = Math.exp(sc_[u] - mx); z += sc_[u] }
          for (let u = 0; u <= t; u++) { sc_[u] /= z; for (let i = 0; i < hd; i++) cat[t][h * hd + i] += sc_[u] * qkv[u][2 * D + h * hd + i] }
          if (wantAttn) rows.push(sc_)
        }
        la.push(rows)
      }
      if (wantAttn) attn.push(la)
      x = x.map((v, t) => {
        const o = this.lin(cat[t], w[p + 'attn.proj.weight'], w[p + 'attn.proj.bias'], D, D)
        const r = new Float32Array(D); for (let i = 0; i < D; i++) r[i] = v[i] + o[i]
        const hh = this.lin(this.ln(r, w[p + 'ln2.weight'], w[p + 'ln2.bias']), w[p + 'ffn.0.weight'], w[p + 'ffn.0.bias'], D, 4 * D)
        for (let i = 0; i < hh.length; i++) hh[i] = gelu(hh[i])
        const f = this.lin(hh, w[p + 'ffn.2.weight'], w[p + 'ffn.2.bias'], 4 * D, D)
        for (let i = 0; i < D; i++) r[i] += f[i]
        return r
      })
    }
    const V = this.m.vocab.length
    const logits = x.map(v => this.lin(this.ln(v, w['ln_f.weight'], w['ln_f.bias']), w['head.weight'], w['head.bias'], D, V))
    return { logits, attn }
  }

  /** Logits untuk token berikutnya saja. */
  next(ids: number[]) { const f = this.forward(ids); return f.logits[f.logits.length - 1] }
}

let cache: Promise<MiniGPT> | null = null
export function loadMiniGPT(): Promise<MiniGPT> {
  if (!cache) {
    const base = `${import.meta.env.BASE_URL}models/mini-gpt/`
    cache = Promise.all([fetch(base + 'manifest.json').then(r => r.json()), fetch(base + 'weights.f16.bin').then(r => r.arrayBuffer())])
      .then(([m, b]) => new MiniGPT(m as Manifest, b))
    cache.catch(() => { cache = null })
  }
  return cache
}

export function sampleFrom(logits: ArrayLike<number>, T: number, topK: number | null, rand: () => number) {
  const n = logits.length, idx = Array.from({ length: n }, (_, i) => i)
  if (T <= 0.01) return idx.reduce((b, i) => (logits[i] > logits[b] ? i : b), 0)
  let keep = idx
  if (topK) keep = [...idx].sort((a, b) => logits[b] - logits[a]).slice(0, topK)
  const mx = Math.max(...keep.map(i => logits[i])), e = keep.map(i => Math.exp((logits[i] - mx) / T)), z = e.reduce((a, v) => a + v, 0)
  let r = rand() * z
  for (let k = 0; k < keep.length; k++) { r -= e[k]; if (r <= 0) return keep[k] }
  return keep[keep.length - 1]
}

/* ---------- Modul 8: varian hasil fine-tuning, LoRA, quantization ---------- */

/** Salinan model dengan bobot pengganti (bobot lain dipakai bersama). */
export function withWeights(src: MiniGPT, w: Record<string, Float32Array>): MiniGPT {
  const g = Object.create(MiniGPT.prototype) as MiniGPT
  g.m = src.m; g.stoi = src.stoi; g.w = { ...src.w, ...w }
  return g
}
function decodeF16(buf: ArrayBuffer, offset: number, size: number) {
  const u16 = new Uint16Array(buf, offset * 2, size), a = new Float32Array(size)
  for (let i = 0; i < size; i++) a[i] = f16(u16[i])
  return a
}
const ftCache: Record<string, Promise<MiniGPT>> = {}
/** Memuat checkpoint penuh (full_ft, replay) atau adapter LoRA r=4 yang digabung ke bobot pretrained. */
export function loadVariant(name: 'full_ft' | 'replay' | 'lora_r4'): Promise<MiniGPT> {
  if (!ftCache[name]) {
    const base = `${import.meta.env.BASE_URL}models/mini-gpt-ft/`
    ftCache[name] = loadMiniGPT().then(async pre => {
      if (name === 'lora_r4') {
        const [meta, buf] = await Promise.all([fetch(base + 'lora_r4.json').then(r => r.json()), fetch(base + 'lora_r4.f16.bin').then(r => r.arrayBuffer())])
        const T: Record<string, { a: Float32Array; shape: number[] }> = {}
        for (const t of meta.adapters as { name: string; shape: number[]; offset: number; size: number }[]) T[t.name] = { a: decodeF16(buf, t.offset, t.size), shape: t.shape }
        const w: Record<string, Float32Array> = {}
        for (const k of new Set(Object.keys(T).map(n => n.slice(0, n.lastIndexOf('.'))))) {
          const A = T[k + '.A'], B = T[k + '.B'], r = A.shape[0], din = A.shape[1], dout = B.shape[0]
          const W = new Float32Array(pre.w[k + '.weight'])            // W' = W + skala · B A
          for (let o = 0; o < dout; o++) for (let j = 0; j < r; j++) { const b = B.a[o * r + j] * meta.scale; if (!b) continue; for (let i = 0; i < din; i++) W[o * din + i] += b * A.a[j * din + i] }
          w[k + '.weight'] = W
        }
        return withWeights(pre, w)
      }
      const buf = await fetch(base + name + '.f16.bin').then(r => r.arrayBuffer())
      return new MiniGPT(pre.m, buf)
    })
    ftCache[name].catch(() => { delete ftCache[name] })
  }
  return ftCache[name]
}

/** Quantization per baris (atau satu skala per matriks) untuk semua bobot dua dimensi. */
export function quantizeModel(src: MiniGPT, bits: number, perRow = true): MiniGPT {
  const maxInt = 2 ** (bits - 1) - 1, w: Record<string, Float32Array> = {}
  for (const t of src.m.tensors) {
    if (t.shape.length !== 2) continue
    const a = src.w[t.name], [rows, cols] = t.shape, q = new Float32Array(a.length)
    let g = 0; if (!perRow) for (let i = 0; i < a.length; i++) g = Math.max(g, Math.abs(a[i]))
    for (let r = 0; r < rows; r++) {
      let m = g; if (perRow) { m = 0; for (let c = 0; c < cols; c++) m = Math.max(m, Math.abs(a[r * cols + c])) }
      const s = m / maxInt || 1
      for (let c = 0; c < cols; c++) q[r * cols + c] = Math.max(-maxInt, Math.min(maxInt, Math.round(a[r * cols + c] / s))) * s
    }
    w[t.name] = q
  }
  return withWeights(src, w)
}

/** Rata-rata cross-entropy next-token pada beberapa potongan teks sepanjang `block`. */
export function avgLoss(m: MiniGPT, ids: number[], windows: number) {
  const B = m.m.block, step = Math.floor((ids.length - B - 1) / windows)
  let s = 0, n = 0
  for (let k = 0; k < windows; k++) {
    const st = k * step, x = ids.slice(st, st + B), y = ids.slice(st + 1, st + B + 1)
    const { logits } = m.forward(x)
    logits.forEach((l, t) => { let mx = -Infinity; for (const v of l) mx = Math.max(mx, v); let z = 0; for (const v of l) z += Math.exp(v - mx); s += Math.log(z) + mx - l[y[t]]; n++ })
  }
  return s / n
}

/** Greedy decoding sampai titik atau `max` karakter. */
export function greedy(m: MiniGPT, prompt: string, max = 24) {
  const ids = m.encode(prompt), start = ids.length
  for (let i = 0; i < max; i++) { const l = m.next(ids); let b = 0; for (let j = 1; j < l.length; j++) if (l[j] > l[b]) b = j; ids.push(b); if (m.m.vocab[b] === '.' || m.m.vocab[b] === '\n') break }
  return m.decode(ids.slice(start))
}
