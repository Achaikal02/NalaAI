/** Generator acak dengan seed (mulberry32) + normal (Box-Muller), supaya data lab selalu sama. */
export type Rng = (() => number) & { n: () => number }
export function rng(seed: number): Rng {
  let a = seed >>> 0
  const u = (() => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }) as Rng
  u.n = () => { let x = 0; while (x === 0) x = u(); const y = u(); return Math.sqrt(-2 * Math.log(x)) * Math.cos(2 * Math.PI * y) }
  return u
}
