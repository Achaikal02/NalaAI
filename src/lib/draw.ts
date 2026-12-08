/** Palet & helper menggambar di canvas, dipakai semua lab. */
export const C = {
  bg: '#0a0e16', line: '#22304a', grid: 'rgba(122,162,255,.08)', axis: 'rgba(154,168,194,.45)',
  ink: '#e7ecf6', soft: '#9aa8c2', mute: '#6f7f9c',
  blue: '#7aa2ff', mint: '#47d7c3', coral: '#ff7b7b', sun: '#ffcf6b', violet: '#b49cff',
} as const

export type Ctx = CanvasRenderingContext2D

export function arrow(c: Ctx, x1: number, y1: number, x2: number, y2: number, col: string, w = 2.6, hs = 11) {
  const a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1)
  if (L < 1) return
  const h = Math.min(hs, L * 0.6)
  c.strokeStyle = col; c.fillStyle = col; c.lineWidth = w; c.lineCap = 'round'
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2 - h * 0.7 * Math.cos(a), y2 - h * 0.7 * Math.sin(a)); c.stroke()
  c.beginPath(); c.moveTo(x2, y2)
  c.lineTo(x2 - h * Math.cos(a - 0.42), y2 - h * Math.sin(a - 0.42))
  c.lineTo(x2 - h * Math.cos(a + 0.42), y2 - h * Math.sin(a + 0.42))
  c.closePath(); c.fill()
}

export function txt(c: Ctx, t: string, x: number, y: number, col: string = C.soft, al: CanvasTextAlign = 'left', sz = 12, wt = 400, font = '"Inter Variable",Inter,sans-serif') {
  c.fillStyle = col; c.textAlign = al; c.textBaseline = 'middle'; c.font = `${wt} ${sz}px ${font}`; c.fillText(t, x, y)
}

export function pill(c: Ctx, t: string, x: number, y: number, col: string, al: 'center' | 'left' | 'right' = 'center', sz = 12) {
  c.font = `600 ${sz}px "Inter Variable",Inter,sans-serif`
  const w = c.measureText(t).width + 12, h = sz + 9
  const x0 = al === 'center' ? x - w / 2 : al === 'right' ? x - w : x
  c.fillStyle = 'rgba(10,14,22,.88)'; c.beginPath()
  if (c.roundRect) c.roundRect(x0, y - h / 2, w, h, 6); else c.rect(x0, y - h / 2, w, h)
  c.fill(); txt(c, t, x0 + 6, y, col, 'left', sz, 600)
}

export function dot(c: Ctx, x: number, y: number, r: number, col: string) {
  c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill()
}

export function glowDot(c: Ctx, x: number, y: number, r = 7) {
  const g = c.createRadialGradient(x, y, 0, x, y, r * 3)
  g.addColorStop(0, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)')
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 3, 0, Math.PI * 2); c.fill()
  dot(c, x, y, r, '#fff')
}

/** Superscript untuk label sumbu log: 10⁻³ */
export function pow10(d: number) {
  const sup = '⁰¹²³⁴⁵⁶⁷⁸⁹'
  return '10' + (d < 0 ? '⁻' : '') + String(Math.abs(d)).split('').map(ch => sup[+ch]).join('')
}
