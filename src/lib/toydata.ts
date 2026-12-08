/** Dataset 2D mainan untuk lab neural network. */
import { rng } from './rng'

export type Pt = { x: number; y: number; c: number }

export function xor(n = 160, seed = 3): Pt[] {
  const r = rng(seed), out: Pt[] = []
  for (let i = 0; i < n; i++) {
    const a = r() < 0.5 ? 0 : 1, b = r() < 0.5 ? 0 : 1
    out.push({ x: (a ? 0.6 : -0.6) + 0.22 * r.n(), y: (b ? 0.6 : -0.6) + 0.22 * r.n(), c: a ^ b })
  }
  return out
}

export function moons(n = 160, noise = 0.12, seed = 4): Pt[] {
  const r = rng(seed), out: Pt[] = []
  for (let i = 0; i < n; i++) {
    const c = i % 2, t = r() * Math.PI
    const x = c ? 1 - Math.cos(t) : Math.cos(t), y = c ? 0.5 - Math.sin(t) : Math.sin(t)
    out.push({ x: (x - 0.5) * 0.85 + noise * r.n(), y: (y - 0.25) * 0.85 + noise * r.n(), c })
  }
  return out
}

export function circles(n = 160, seed = 5): Pt[] {
  const r = rng(seed), out: Pt[] = []
  for (let i = 0; i < n; i++) {
    const c = i % 2, t = r() * Math.PI * 2, rad = (c ? 0.35 : 0.85) + 0.09 * r.n()
    out.push({ x: rad * Math.cos(t), y: rad * Math.sin(t), c })
  }
  return out
}

/** Spiral tiga kelas, klasik untuk klasifikasi multi-kelas. */
export function spiral(perClass = 100, seed = 6): Pt[] {
  const r = rng(seed), out: Pt[] = []
  for (let k = 0; k < 3; k++) for (let i = 0; i < perClass; i++) {
    const t = i / perClass, rad = 0.08 + 0.9 * t, ang = k * (2 * Math.PI / 3) + t * 3.6 + 0.22 * r.n()
    out.push({ x: rad * Math.cos(ang), y: rad * Math.sin(ang), c: k })
  }
  return out
}
