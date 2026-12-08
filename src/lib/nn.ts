/**
 * MLP kecil dengan backprop manual, dipakai lab Modul 4.
 * Satu sampel per panggilan forward/backward; gradien dijumlahkan seperti PyTorch.
 */
import { rng, type Rng } from './rng'

export type Act = 'tanh' | 'relu'
export type Cache = { hs: Float64Array[]; zs: Float64Array[]; masks: (Float64Array | null)[] }

export class Net {
  sizes: number[]
  act: Act
  W: Float64Array[] = []; b: Float64Array[] = []
  gW: Float64Array[] = []; gb: Float64Array[] = []
  mW: Float64Array[] = []; mb: Float64Array[] = []
  vW: Float64Array[] = []; vb: Float64Array[] = []
  t = 0
  r: Rng

  constructor(sizes: number[], act: Act = 'relu', seed = 1) {
    this.sizes = sizes; this.act = act; this.r = rng(seed)
    for (let l = 0; l < sizes.length - 1; l++) {
      const nin = sizes[l], nout = sizes[l + 1]
      // He untuk ReLU, Xavier untuk tanh (seperti bawaan yang masuk akal di PyTorch)
      const s = act === 'relu' ? Math.sqrt(2 / nin) : Math.sqrt(1 / nin)
      const W = new Float64Array(nin * nout)
      for (let i = 0; i < W.length; i++) W[i] = this.r.n() * s
      this.W.push(W); this.b.push(new Float64Array(nout))
      for (const arr of [this.gW, this.mW, this.vW]) arr.push(new Float64Array(nin * nout))
      for (const arr of [this.gb, this.mb, this.vb]) arr.push(new Float64Array(nout))
    }
  }

  get nParams() { return this.W.reduce((s, w) => s + w.length, 0) + this.b.reduce((s, v) => s + v.length, 0) }

  /** Forward satu sampel. `drop` = peluang dropout di hidden layer (0 = mati). Output = logits mentah. */
  forward(x: ArrayLike<number>, drop = 0): Cache {
    const L = this.W.length
    const hs: Float64Array[] = [Float64Array.from(x)], zs: Float64Array[] = [], masks: (Float64Array | null)[] = []
    for (let l = 0; l < L; l++) {
      const nin = this.sizes[l], nout = this.sizes[l + 1], W = this.W[l], h = hs[l]
      const z = new Float64Array(nout)
      for (let j = 0; j < nout; j++) { let s = this.b[l][j]; for (let i = 0; i < nin; i++) s += W[j * nin + i] * h[i]; z[j] = s }
      zs.push(z)
      if (l === L - 1) { hs.push(z); masks.push(null); break }
      const a = new Float64Array(nout)
      for (let j = 0; j < nout; j++) a[j] = this.act === 'relu' ? (z[j] > 0 ? z[j] : 0) : Math.tanh(z[j])
      let m: Float64Array | null = null
      if (drop > 0) { m = new Float64Array(nout); for (let j = 0; j < nout; j++) { m[j] = this.r() < drop ? 0 : 1 / (1 - drop); a[j] *= m[j] } }
      masks.push(m); hs.push(a)
    }
    return { hs, zs, masks }
  }

  /** Backward dari dL/d(logits); gradien DIJUMLAHKAN ke gW/gb (dikali `scale`). */
  backward(c: Cache, dOut: ArrayLike<number>, scale = 1) {
    let d = Float64Array.from(dOut)
    for (let l = this.W.length - 1; l >= 0; l--) {
      const nin = this.sizes[l], nout = this.sizes[l + 1], W = this.W[l], h = c.hs[l], gW = this.gW[l], gb = this.gb[l]
      for (let j = 0; j < nout; j++) { const dj = d[j] * scale; gb[j] += dj; for (let i = 0; i < nin; i++) gW[j * nin + i] += dj * h[i] }
      if (l === 0) break
      const dh = new Float64Array(nin)
      for (let j = 0; j < nout; j++) { const dj = d[j]; for (let i = 0; i < nin; i++) dh[i] += W[j * nin + i] * dj }
      const z = c.zs[l - 1], m = c.masks[l - 1]
      for (let i = 0; i < nin; i++) {
        const dz = this.act === 'relu' ? (z[i] > 0 ? 1 : 0) : 1 - Math.tanh(z[i]) ** 2
        dh[i] *= dz * (m ? m[i] : 1)
      }
      d = dh
    }
  }

  zeroGrad() { for (const g of [...this.gW, ...this.gb]) g.fill(0) }

  sgd(lr: number) { this.each((p, g) => { for (let i = 0; i < p.length; i++) p[i] -= lr * g[i] }) }

  adam(lr: number, b1 = 0.9, b2 = 0.999, eps = 1e-8) {
    this.t++
    const c1 = 1 - b1 ** this.t, c2 = 1 - b2 ** this.t
    this.each((p, g, m, v) => {
      for (let i = 0; i < p.length; i++) {
        m[i] = b1 * m[i] + (1 - b1) * g[i]; v[i] = b2 * v[i] + (1 - b2) * g[i] * g[i]
        p[i] -= (lr * (m[i] / c1)) / (Math.sqrt(v[i] / c2) + eps)
      }
    })
  }

  private each(f: (p: Float64Array, g: Float64Array, m: Float64Array, v: Float64Array) => void) {
    for (let l = 0; l < this.W.length; l++) { f(this.W[l], this.gW[l], this.mW[l], this.vW[l]); f(this.b[l], this.gb[l], this.mb[l], this.vb[l]) }
  }
}

export function softmax(z: ArrayLike<number>, T = 1): number[] {
  let mx = -Infinity
  for (let i = 0; i < z.length; i++) mx = Math.max(mx, z[i] / T)
  const e = Array.from(z, v => Math.exp(v / T - mx)), s = e.reduce((a, v) => a + v, 0)
  return e.map(v => v / s)
}
export const sigmoid = (z: number) => 1 / (1 + Math.exp(-z))
