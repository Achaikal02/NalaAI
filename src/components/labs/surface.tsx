import { useEffect, useRef, useState } from 'react'
import { useT } from '../../lib/i18n'
import { useCanvas, useRaf, useVisible } from '../../lib/canvas'
import { C, glowDot, txt } from '../../lib/draw'
import { clamp, fx, reducedMotion } from '../../lib/format'
import { Badge, Btn, Chips, Hint, Lab, LabBody, Legend, Side, Slider, Stage } from '../ui/Lab'

/* Permukaan loss dengan dua lembah: global di (1,1; 0,6) dan lokal di (−1,4; −1,1). */
export const f = (x: number, y: number) =>
  0.06 * (x * x + y * y) + 1.2 - 1.1 * Math.exp(-((x - 1.1) ** 2 + (y - 0.6) ** 2) / 1.1) - 0.75 * Math.exp(-((x + 1.4) ** 2 + (y + 1.1) ** 2) / 0.5)
export const grad = (x: number, y: number): [number, number] => {
  const e1 = 1.1 * Math.exp(-((x - 1.1) ** 2 + (y - 0.6) ** 2) / 1.1), e2 = 0.75 * Math.exp(-((x + 1.4) ** 2 + (y + 1.1) ** 2) / 0.5)
  return [0.12 * x + (e1 * 2 * (x - 1.1)) / 1.1 + (e2 * 2 * (x + 1.4)) / 0.5, 0.12 * y + (e1 * 2 * (y - 0.6)) / 1.1 + (e2 * 2 * (y + 1.1)) / 0.5]
}
const FMIN = 0.19, FMAX = 2.3, D = 3, N = 34

export type Opt = 'gd' | 'mom' | 'adam'
export const OPT: Record<Opt, { name: string; col: string; lr: number }> = {
  gd: { name: 'Gradient descent', col: C.blue, lr: 0.5 },
  mom: { name: 'Momentum', col: C.coral, lr: 0.06 },
  adam: { name: 'Adam', col: C.mint, lr: 0.06 },
}
export function optimize(kind: Opt, x0: number, y0: number, lrMul = 1, steps = 150) {
  let x = x0, y = y0, vx = 0, vy = 0, mx = 0, my = 0, sx = 0, sy = 0
  const lr = OPT[kind].lr * lrMul, path: [number, number][] = [[x, y]]
  for (let t = 1; t <= steps; t++) {
    const [gx, gy] = grad(x, y)
    if (kind === 'gd') { x -= lr * gx; y -= lr * gy }
    else if (kind === 'mom') { vx = 0.9 * vx + gx; vy = 0.9 * vy + gy; x -= lr * vx; y -= lr * vy }
    else {
      mx = 0.9 * mx + 0.1 * gx; my = 0.9 * my + 0.1 * gy; sx = 0.999 * sx + 0.001 * gx * gx; sy = 0.999 * sy + 0.001 * gy * gy
      const c1 = 1 - 0.9 ** t, c2 = 1 - 0.999 ** t
      x -= (lr * (mx / c1)) / (Math.sqrt(sx / c2) + 1e-8); y -= (lr * (my / c1)) / (Math.sqrt(sy / c2) + 1e-8)
    }
    x = clamp(x, -D, D); y = clamp(y, -D, D); path.push([x, y])
  }
  return path
}
export const valley = ([x, y]: [number, number]) => (Math.hypot(x - 1.1, y - 0.6) < Math.hypot(x + 1.4, y + 1.1) ? 'global' : 'lokal')

/* warna: lembah terang (mint), puncak gelap (biru malam) */
const STOPS: [number, number[]][] = [[0, [71, 215, 195]], [0.3, [70, 120, 230]], [0.65, [44, 62, 120]], [1, [24, 32, 58]]]
function cmap(t: number) {
  t = clamp(t, 0, 1)
  for (let i = 1; i < STOPS.length; i++) if (t <= STOPS[i][0]) {
    const [a, ca] = STOPS[i - 1], [b, cb] = STOPS[i], u = (t - a) / (b - a)
    return ca.map((v, k) => v + (cb[k] - v) * u)
  }
  return STOPS[STOPS.length - 1][1]
}
/* precompute grid */
const GRID: { x: number; y: number; z: number }[][] = []
for (let i = 0; i <= N; i++) { GRID.push([]); for (let j = 0; j <= N; j++) { const x = -D + (2 * D * i) / N, y = -D + (2 * D * j) / N; GRID[i].push({ x, y, z: f(x, y) }) } }
const L = [-0.45, -0.55, 0.7]; const Ln = Math.hypot(...L)

type Cam = { yaw: number; pitch: number }

let mapCache: HTMLCanvasElement | null = null
/** Peta atas permukaan (heatmap + kontur), dihitung sekali. */
function topMap() {
  if (mapCache) return mapCache
  const S = 160, cv = document.createElement('canvas'); cv.width = S; cv.height = S
  const c = cv.getContext('2d')!, img = c.createImageData(S, S)
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const x = -D + ((i + 0.5) / S) * 2 * D, y = D - ((j + 0.5) / S) * 2 * D
    const v = f(x, y), [r, g, b] = cmap((v - FMIN) / (FMAX - FMIN)), band = (v * 12) % 1 < 0.08 ? 1.35 : 1, o = (j * S + i) * 4
    img.data[o] = Math.min(255, r * 0.75 * band); img.data[o + 1] = Math.min(255, g * 0.75 * band); img.data[o + 2] = Math.min(255, b * 0.75 * band); img.data[o + 3] = 255
  }
  c.putImageData(img, 0, 0); mapCache = cv; return cv
}
function drawSurface(c: CanvasRenderingContext2D, W: number, H: number, cam: Cam, paths: { pts: [number, number][]; upto: number; col: string }[], zoom = 1) {
  const s = (Math.min(W, H * 1.2) / (2 * D * 1.7)) * zoom, cx = W / 2, cy = H * 0.6, hz = 1.9
  const cy_ = Math.cos(cam.yaw), sy_ = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch)
  const P = (x: number, y: number, z: number) => {
    const xr = x * cy_ - y * sy_, yr = x * sy_ + y * cy_, Z = (z - 1) * hz
    return [cx + xr * s, cy + yr * sp * s - Z * cp * s, yr] as const
  }
  const quads: { d: number; pts: (readonly [number, number, number])[]; col: string }[] = []
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const a = GRID[i][j], b = GRID[i + 1][j], cc = GRID[i + 1][j + 1], d = GRID[i][j + 1]
    const zc = (a.z + b.z + cc.z + d.z) / 4, xc = (a.x + cc.x) / 2, yc = (a.y + cc.y) / 2
    const [gx, gy] = grad(xc, yc), nx = -gx * hz, ny = -gy * hz, nl = Math.hypot(nx, ny, 1)
    const lit = 0.5 + 0.5 * Math.max(0, (nx * L[0] + ny * L[1] + L[2]) / (nl * Ln))
    const [r, g, bb] = cmap((zc - FMIN) / (FMAX - FMIN))
    const pts = [P(a.x, a.y, a.z), P(b.x, b.y, b.z), P(cc.x, cc.y, cc.z), P(d.x, d.y, d.z)]
    quads.push({ d: (pts[0][2] + pts[2][2]) / 2, pts, col: `rgb(${r * lit | 0},${g * lit | 0},${bb * lit | 0})` })
  }
  quads.sort((p, q) => p.d - q.d)
  c.lineWidth = 0.6
  for (const q of quads) {
    c.beginPath(); q.pts.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath()
    c.fillStyle = q.col; c.fill(); c.strokeStyle = 'rgba(255,255,255,.07)'; c.stroke()
  }
  for (const { pts, upto, col } of paths) {
    if (!pts.length) continue
    c.strokeStyle = col; c.lineWidth = 2.4; c.lineJoin = 'round'; c.beginPath()
    for (let k = 0; k <= upto && k < pts.length; k++) { const [x, y] = pts[k]; const [px, py] = P(x, y, f(x, y) + 0.03); if (k) c.lineTo(px, py); else c.moveTo(px, py) }
    c.stroke()
    const [x, y] = pts[Math.min(upto, pts.length - 1)], [px, py] = P(x, y, f(x, y) + 0.05)
    glowDot(c, px, py, 5.5); c.fillStyle = col; c.beginPath(); c.arc(px, py, 3, 0, 7); c.fill()
  }
  return P
}

function useOrbit(ref: React.RefObject<HTMLCanvasElement | null>, cam: React.MutableRefObject<Cam>, onMove: () => void) {
  const held = useRef(false)
  useEffect(() => {
    const cv = ref.current!
    let last: { x: number; y: number } | null = null
    const down = (e: PointerEvent) => { last = { x: e.clientX, y: e.clientY }; held.current = true; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing' }
    const move = (e: PointerEvent) => {
      if (!last) return
      cam.current.yaw += (e.clientX - last.x) * 0.008
      cam.current.pitch = clamp(cam.current.pitch + (e.clientY - last.y) * 0.006, 0.35, 1.45)
      last = { x: e.clientX, y: e.clientY }; onMove()
    }
    const up = () => { last = null; held.current = false; cv.style.cursor = 'grab' }
    cv.style.cursor = 'grab'; cv.style.touchAction = 'none'
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up)
    return () => { cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up) }
  }, [ref, cam, onMove])
  return held
}

/** Latar hero: permukaan berputar pelan, bola dijatuhkan dari titik acak berulang-ulang. */
export function HeroSurface({ className }: { className?: string }) {
  const t = useT()
  const cam = useRef<Cam>({ yaw: -0.6, pitch: 0.92 })
  const run = useRef({ pts: [] as [number, number][], k: 0, t: 0, pause: 0 })
  const box = useRef<HTMLDivElement>(null)
  const vis = useVisible(box)
  const newRun = () => {
    const a = Math.random() * Math.PI * 2, r = 2.3 + Math.random() * 0.5
    const kind: Opt = Math.random() < 0.5 ? 'mom' : 'gd'
    run.current = { pts: optimize(kind, r * Math.cos(a), r * Math.sin(a), 1, 90), k: 0, t: 0, pause: 0 }
  }
  if (!run.current.pts.length) newRun()
  const { ref, paint } = useCanvas(({ ctx: c, W, H }) => {
    const r = run.current
    drawSurface(c, W, H, cam.current, [{ pts: r.pts, upto: r.k, col: C.sun }], W < 640 ? 0.95 : 1)
  })
  const held = useOrbit(ref, cam, paint)
  useRaf(dt => {
    if (!held.current) cam.current.yaw += dt * 0.00012
    const r = run.current
    if (r.pause > 0) { r.pause -= dt; if (r.pause <= 0) newRun() }
    else { r.t += dt; if (r.t > 55) { r.t = 0; r.k++; if (r.k >= r.pts.length - 1) { r.k = r.pts.length - 1; r.pause = 1400 } } }
    paint()
  }, vis && !reducedMotion())
  return <div ref={box} className={className}><canvas ref={ref} className="h-full w-full" aria-label={t('Permukaan loss 3D dengan bola yang menuruni gradien', 'A 3D loss surface with a ball rolling down the gradient')} /></div>
}

/** Lab: tiga optimizer berlomba di permukaan dengan lembah lokal dan global. */
export function OptimizerLab() {
  const t = useT()
  const cam = useRef<Cam>({ yaw: -0.6, pitch: 0.92 })
  const [start, setStart] = useState<[number, number]>([-2.8, 0.8])
  const [on, setOn] = useState<Record<Opt, boolean>>({ gd: true, mom: true, adam: true })
  const [mul, setMul] = useState(1)
  const [k, setK] = useState(0)
  const [playing, setPlaying] = useState(false)
  const STEPS = 150
  const paths = useRef<Record<Opt, [number, number][]>>({ gd: [], mom: [], adam: [] })
  paths.current = { gd: optimize('gd', ...start, mul, STEPS), mom: optimize('mom', ...start, mul, STEPS), adam: optimize('adam', ...start, mul, STEPS) }
  const box = useRef<HTMLDivElement>(null)
  const vis = useVisible(box)
  const { ref, paint } = useCanvas(({ ctx: c, W, H }) => {
    const P = drawSurface(c, W, H, cam.current, (Object.keys(OPT) as Opt[]).filter(o => on[o]).map(o => ({ pts: paths.current[o], upto: k, col: OPT[o].col })), 1)
    const [sx, sy] = P(start[0], start[1], f(start[0], start[1]) + 0.05)
    txt(c, 'start', sx + 8, sy - 10, C.ink, 'left', 11.5, 600)
    for (const [x, y, l] of [[1.1, 0.6, t('lembah global', 'global valley')], [-1.4, -1.1, t('lembah lokal', 'local valley')]] as const) {
      const [px, py] = P(x, y, f(x, y)); if (Math.hypot(px - sx, py - sy) > 46) txt(c, l, px, py + 16, 'rgba(231,236,246,.8)', 'center', 11, 600)
    }
    txt(c, t('seret untuk memutar', 'drag to rotate'), W - 12, H - 14, C.mute, 'right', 11)
  }, [start, on, mul, k, t])
  useOrbit(ref, cam, paint)
  const last = useRef(0)
  useRaf((_, tm) => {
    if (tm - last.current < 40) return
    last.current = tm
    setK(v => { if (v >= STEPS) { setPlaying(false); return v } return v + 1 })
  }, playing && vis)
  const play = () => { if (reducedMotion()) { setK(STEPS); return } if (k >= STEPS) setK(0); setPlaying(p => !p) }
  const random = () => { const a = Math.random() * Math.PI * 2, r = 2 + Math.random() * 0.8; setStart([r * Math.cos(a), r * Math.sin(a)]); setK(0); setPlaying(!reducedMotion()) }

  // peta atas untuk memilih titik start
  const mm = useCanvas(({ ctx: c, W, H }) => {
    c.drawImage(topMap(), 0, 0, W, H)
    const X = (x: number) => ((x + D) / (2 * D)) * W, Y = (y: number) => ((D - y) / (2 * D)) * H
    for (const o of Object.keys(OPT) as Opt[]) if (on[o]) {
      c.strokeStyle = OPT[o].col; c.lineWidth = 1.6; c.beginPath()
      paths.current[o].slice(0, k + 1).forEach(([x, y], i) => (i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y)))); c.stroke()
    }
    c.fillStyle = '#fff'; c.beginPath(); c.arc(X(start[0]), Y(start[1]), 4, 0, 7); c.fill()
  }, [start, on, mul, k])
  const pickStart = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    setStart([clamp(-D + ((e.clientX - r.left) / r.width) * 2 * D, -2.9, 2.9), clamp(D - ((e.clientY - r.top) / r.height) * 2 * D, -2.9, 2.9)])
    setK(0); setPlaying(!reducedMotion())
  }
  return (
    <Lab title={t('Tiga optimizer menuruni permukaan loss 3D', 'Three optimizers racing down a 3D loss surface')} desc={t(<>Permukaan ini punya <b>lembah global</b> (loss ≈ 0,19) dan <b>lembah lokal</b> (loss ≈ 0,64). Ketuk peta kecil untuk memilih titik start, lalu tonton gradient descent, momentum, dan Adam berlomba. Dari start bawaan, hanya momentum yang lolos dari lembah lokal.</>, <>This surface has a <b>global valley</b> (loss ≈ 0.19) and a <b>local valley</b> (loss ≈ 0.64). Tap the small map to choose a starting point, then watch gradient descent, momentum, and Adam race. From the default start, only momentum escapes the local valley.</>)}>
      <div ref={box}><LabBody>
        <Stage canvasRef={ref} h={420} />
        <Side>
          <Legend items={(Object.keys(OPT) as Opt[]).map(o => [OPT[o].col, OPT[o].name])} />
          <div className="mb-3 flex gap-3">
            <canvas ref={mm.ref} onPointerDown={pickStart} className="aspect-square w-[132px] flex-none cursor-crosshair rounded-lg border border-line2" aria-label={t('Peta atas permukaan loss; ketuk untuk memilih titik start', 'Top-down map of the loss surface; tap to choose a starting point')} />
            <div className="grid content-start gap-1.5 text-[13.5px]">
              {(Object.keys(OPT) as Opt[]).map(o => {
                const p = paths.current[o][Math.min(k, STEPS)], v = valley(p)
                return (
                  <label key={o} className="flex cursor-pointer items-center gap-2">
                    <input type="checkbox" className="h-4 w-4" style={{ accentColor: OPT[o].col }} checked={on[o]} onChange={e => setOn(s => ({ ...s, [o]: e.target.checked }))} />
                    <span className="font-mono">{fx(f(...p), 3)}</span>
                    {k >= STEPS && <Badge tone={v === 'global' ? 'ok' : 'warn'}>{v === 'global' ? 'global' : t(v, 'local')}</Badge>}
                  </label>
                )
              })}
              <span className="text-xs text-mute">{t('loss saat ini', 'current loss')}</span>
            </div>
          </div>
          <Slider label={t('Pengali learning rate', 'Learning rate multiplier')} value={mul} min={0.25} max={2} step={0.05} onChange={v => { setMul(v); setK(0) }} display={'× ' + fx(mul, 2)} />
          <Chips>
            <Btn primary onClick={play}>{playing ? t('❚❚ Jeda', '❚❚ Pause') : k >= STEPS ? t('↺ Ulangi', '↺ Replay') : t('▶ Jalankan', '▶ Run')}</Btn>
            <Btn onClick={random}>{t('Start acak', 'Random start')}</Btn>
            <Btn onClick={() => { setStart([-2.8, 0.8]); setMul(1); setK(0); setPlaying(false) }}>{t('Bawaan', 'Default')}</Btn>
          </Chips>
          <Hint>{t(<>Langkah ke-{Math.min(k, STEPS)} dari {STEPS}. Momentum menumpuk “kecepatan” dari gradien sebelumnya sehingga bisa melewati bukit kecil; Adam menyesuaikan panjang langkah per arah. Keduanya dibahas lengkap di Modul 4. Learning rate dasar: GD 0,5, momentum 0,06, Adam 0,06.</>, <>Step {Math.min(k, STEPS)} of {STEPS}. Momentum builds up “velocity” from earlier gradients so it can roll over small hills; Adam adjusts the step length per direction. Both are covered fully in Module 4. Base learning rates: GD 0.5, momentum 0.06, Adam 0.06.</>)}</Hint>
        </Side>
      </LabBody></div>
    </Lab>
  )
}
