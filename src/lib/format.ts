let NUM: 'id' | 'en' = 'id'
/** Dipanggil oleh i18n: 'id' → 1.234,56 · 'en' → 1,234.56 */
export function setNumberLang(l: 'id' | 'en') { NUM = l }
export const numberLang = () => NUM
const SEP = () => (NUM === 'en' ? [',', '.'] : ['.', ','])

/** Format angka sesuai bahasa aktif, dengan tanda minus tipografis. */
export function fx(x: number, d = 2): string {
  if (!Number.isFinite(x)) return Number.isNaN(x) ? 'NaN' : x > 0 ? '∞' : '−∞'
  const s = Math.abs(x).toFixed(d)
  const [int, f] = s.split('.')
  let i = int
  const [th, dec] = SEP()
  i = i.replace(/\B(?=(\d{3})+(?!\d))/g, th)
  return (x < 0 && Number(s) !== 0 ? '−' : '') + i + (f ? dec + f : '')
}
/** Seperti fx, tapi nol di belakang koma dibuang. */
export function fxt(x: number, d = 3): string {
  let s = fx(x, d)
  const dec = SEP()[1]
  if (s.includes(dec)) s = s.replace(/0+$/, '').replace(new RegExp('\\' + dec + '$'), '')
  return s
}
export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)
export const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
export const nf = (n: number) => n.toLocaleString(NUM === 'en' ? 'en-US' : 'id-ID')
