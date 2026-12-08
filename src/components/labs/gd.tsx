import { useEffect, useMemo, useRef, useState } from 'react'
import { useT } from '../../lib/i18n'
import { useCanvas, useRaf, useVisible } from '../../lib/canvas'
import { arrow, C, dot, glowDot, pill, pow10, txt } from '../../lib/draw'
import { clamp, ease, fx, fxt, lerp, reducedMotion } from '../../lib/format'
import { rng } from '../../lib/rng'
import { Badge, Btn, Chips, Hint, Lab, LabBody, Legend, Readout, Readouts, Say, Side, Slider, Stage } from '../ui/Lab'

const Lw = (w: number) => (2 * w - 10) ** 2, Gw = (w: number) => 8 * w - 40

/** Bola menuruni L(w) = (2w − 10)². */
export function GradientDescentLab() {
  const t = useT()
  const [lr, setLr] = useState(0.05), [w0, setW0] = useState(0)
  const [hist, setHist] = useState<number[]>([0])
  const [playing, setPlaying] = useState(false)
  const pos = useRef(0), anim = useRef(0)
  const box = useRef<HTMLDivElement>(null)
  const vis = useVisible(box)
  const xa = -3, xb = 13, ym = 270
  const { ref, paint } = useCanvas(({ ctx: c, W, H }) => {
    const L = 40, R = 14, T = 18, B = 40
    const X = (w: number) => L + ((w - xa) / (xb - xa)) * (W - L - R), Y = (v: number) => T + (1 - v / ym) * (H - T - B)
    c.strokeStyle = C.axis; c.lineWidth = 1; c.beginPath(); c.moveTo(L, Y(0)); c.lineTo(W - R, Y(0)); c.stroke()
    for (let x = -2; x <= 12; x += 2) txt(c, String(x), X(x), Y(0) + 14, C.mute, 'center', 10.5)
    txt(c, 'w', W - R, Y(0) + 14, C.soft, 'right', 11, 600)
    for (const v of [100, 200]) { c.strokeStyle = C.grid; c.beginPath(); c.moveTo(L, Y(v)); c.lineTo(W - R, Y(v)); c.stroke(); txt(c, String(v), L - 6, Y(v), C.mute, 'right', 10.5) }
    txt(c, 'loss', L - 6, T, C.soft, 'right', 11, 600)
    const curve = () => { c.beginPath(); for (let i = 0; i <= 240; i++) { const w = xa + ((xb - xa) * i) / 240; if (i) c.lineTo(X(w), Y(Lw(w))); else c.moveTo(X(w), Y(Lw(w))) } }
    const gr = c.createLinearGradient(0, T, 0, Y(0)); gr.addColorStop(0, 'rgba(122,162,255,.2)'); gr.addColorStop(1, 'rgba(122,162,255,0)')
    curve(); c.lineTo(X(xb), Y(0)); c.lineTo(X(xa), Y(0)); c.closePath(); c.fillStyle = gr; c.fill()
    curve(); c.strokeStyle = C.blue; c.lineWidth = 2.6; c.stroke()
    dot(c, X(5), Y(0), 4, C.mint); txt(c, 'w* = 5', X(5), Y(0) + 27, C.mint, 'center', 11.5, 600)
    const inb = (w: number) => w >= xa && w <= xb && Lw(w) <= ym
    const k = Math.floor(pos.current), tf = pos.current - k
    c.setLineDash([4, 4]); c.strokeStyle = 'rgba(255,207,107,.55)'; c.lineWidth = 1.4; c.beginPath()
    let on = false
    for (let i = 0; i <= k && i < hist.length; i++) { const w = hist[i]; if (!inb(w)) { on = false; continue } if (on) c.lineTo(X(w), Y(Lw(w))); else c.moveTo(X(w), Y(Lw(w))); on = true }
    c.stroke(); c.setLineDash([])
    for (let i = 0; i < k && i < hist.length; i++) if (inb(hist[i])) dot(c, X(hist[i]), Y(Lw(hist[i])), 3.2, 'rgba(255,207,107,.6)')
    const wa = hist[k], wb = hist[Math.min(k + 1, hist.length - 1)]
    let bx: number, by: number
    if (tf > 0 && k + 1 < hist.length) {
      const e = ease(tf), x1 = X(clamp(wa, xa, xb)), x2 = X(clamp(wb, xa, xb)), y1 = Y(Math.min(Lw(wa), ym)), y2 = Y(Math.min(Lw(wb), ym))
      bx = lerp(x1, x2, e); by = lerp(y1, y2, e) - Math.sin(Math.PI * e) * Math.min(60, Math.abs(x2 - x1) * 0.35)
    } else { bx = X(clamp(wa, xa, xb)); by = Y(Math.min(Lw(wa), ym)) }
    const cur = hist[Math.min(Math.round(pos.current), hist.length - 1)]
    if (tf === 0 && inb(cur)) {
      const g = Gw(cur), nx = cur - lr * g
      const sl = (-g * (H - T - B)) / ym / ((W - L - R) / (xb - xa)), dx = 34 / Math.hypot(1, sl)
      c.strokeStyle = 'rgba(231,236,246,.55)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(bx - dx, by - sl * dx); c.lineTo(bx + dx, by + sl * dx); c.stroke()
      if (Math.abs(g) > 1e-6) {
        const tx = X(clamp(nx, xa, xb)), ay = T + 34
        c.setLineDash([3, 4]); c.strokeStyle = 'rgba(255,207,107,.35)'; c.lineWidth = 1
        c.beginPath(); c.moveTo(bx, ay); c.lineTo(bx, by - 10); c.moveTo(tx, ay); c.lineTo(tx, Y(Math.min(Lw(clamp(nx, xa, xb)), ym))); c.stroke(); c.setLineDash([])
        arrow(c, bx, ay, tx, ay, C.sun, 2.4, 10); pill(c, t('langkah berikutnya: −η·gradien', 'next step: −η·gradient'), clamp((bx + tx) / 2, 110, W - 110), ay - 18, C.sun)
      }
    }
    if (tf === 0 && !inb(cur)) pill(c, `w = ${fx(cur, 2)} ${t('(di luar layar)', '(off screen)')}`, cur < xa ? L + 80 : W - R - 90, T + 16, C.coral)
    glowDot(c, bx, by, 7)
  }, [hist, lr, t])
  const mini = useCanvas(({ ctx: c, W, H }) => {
    const n = Math.max(10, hist.length - 1), ls = hist.map(w => Math.log10(Math.max(Lw(w), 1e-6)))
    const lo = -6, hi = Math.max(3, ...ls.filter(Number.isFinite))
    const X = (i: number) => 10 + (i / n) * (W - 48), Y = (v: number) => 10 + ((hi - clamp(v, lo, hi)) / (hi - lo)) * (H - 26)
    for (let d = lo; d <= hi; d += 3) { c.strokeStyle = C.grid; c.beginPath(); c.moveTo(10, Y(d)); c.lineTo(W - 38, Y(d)); c.stroke(); txt(c, pow10(d), W - 6, Y(d), C.mute, 'right', 10) }
    c.strokeStyle = C.mint; c.lineWidth = 2; c.beginPath(); ls.forEach((v, i) => (i ? c.lineTo(X(i), Y(v)) : c.moveTo(X(i), Y(v)))); c.stroke()
    ls.forEach((v, i) => dot(c, X(i), Y(v), 2.4, C.mint)); txt(c, t('iterasi', 'iteration'), 12, H - 7, C.mute, 'left', 10)
  }, [hist, t])
  function reset(nw0 = w0) { setPlaying(false); cancelAnimationFrame(anim.current); pos.current = 0; setHist([nw0]) }
  function step() {
    const w = hist[hist.length - 1]
    if (!Number.isFinite(w) || Math.abs(w) > 1e8) return false
    const nh = [...hist, w - lr * Gw(w)]
    setHist(nh)
    if (reducedMotion()) { pos.current = nh.length - 1; return true }
    const p0 = nh.length - 2, t0 = performance.now(); cancelAnimationFrame(anim.current)
    const f = (now: number) => { const t = Math.min(1, (now - t0) / 460); pos.current = p0 + t; paint(); if (t < 1) anim.current = requestAnimationFrame(f); else pos.current = nh.length - 1 }
    anim.current = requestAnimationFrame(f)
    return true
  }
  const lastTick = useRef(0)
  useRaf((_, tm) => {
    if (tm - lastTick.current < 600) return
    lastTick.current = tm
    const w = hist[hist.length - 1]
    if (hist.length > 40 || Math.abs(w - 5) < 1e-4 || Math.abs(w) > 1e6 || !step()) setPlaying(false)
  }, playing && vis)
  useEffect(() => () => cancelAnimationFrame(anim.current), [])
  const r = 1 - 8 * lr, osc = Math.abs(Math.abs(r) - 1) < 1e-9, div = Math.abs(r) > 1 && !osc
  const rows = hist.map((w, i) => [i, w] as const).slice(-6)
  return (
    <Lab title={t('Bola yang menuruni kurva loss', 'A ball rolling down the loss curve')} desc={t(<>Atur learning rate dan titik awal, lalu tekan <b>Langkah</b> satu per satu atau <b>Putar</b>. Coba η = 0,05, lalu 0,25, lalu 0,3. Panah kuning adalah langkah berikutnya, −η × gradien.</>, <>Set the learning rate and starting point, then press <b>Step</b> one at a time or <b>Play</b>. Try η = 0.05, then 0.25, then 0.3. The yellow arrow is the next step, −η × gradient.</>)}>
      <div ref={box}><LabBody>
        <Stage canvasRef={ref} h={420} />
        <Side>
          <Slider label="Learning rate η" value={lr} min={0.005} max={0.32} step={0.005} onChange={v => { setLr(v); reset() }} display={fxt(lr, 3)} />
          <Slider label={t('Titik awal w₀', 'Starting point w₀')} value={w0} min={-2} max={12} step={0.5} onChange={v => { setW0(v); reset(v) }} display={fxt(w0, 1)} />
          <Chips className="mb-3">
            <Btn primary onClick={() => { setPlaying(false); step() }}>{t('Langkah', 'Step')}</Btn>
            <Btn onClick={() => setPlaying(p => !p)}>{playing ? t('❚❚ Jeda', '❚❚ Pause') : t('▶ Putar', '▶ Play')}</Btn>
            <Btn onClick={() => reset()}>{t('Ulang', 'Reset')}</Btn>
          </Chips>
          <div className="mb-1.5 flex items-center justify-between"><span className="text-[13px] text-mute">{t('Loss per iterasi (skala log)', 'Loss per iteration (log scale)')}</span><Badge tone={osc ? 'warn' : div ? 'bad' : 'ok'}>{osc ? t('berosilasi', 'oscillating') : div ? t('divergen', 'diverging') : t('konvergen', 'converging')}</Badge></div>
          <div className="relative mb-3 h-[110px] rounded-[10px] border border-line bg-[#0d1422]"><canvas ref={mini.ref} className="absolute inset-0 h-full w-full" /></div>
          <table className="w-full font-mono text-[13px]">
            <thead><tr className="text-mute">{['iter', 'w', t('gradien', 'gradient'), 'loss'].map(h => <th key={h} className="px-1.5 pb-1 text-right font-sans text-xs font-semibold">{h}</th>)}</tr></thead>
            <tbody>{rows.map(([i, w], j) => (
              <tr key={i} className={j === rows.length - 1 && i > 0 ? 'text-mint' : ''}>
                <td className="px-1.5 py-1 text-right">{i}</td><td className="px-1.5 text-right">{fx(w, 3)}</td><td className="px-1.5 text-right">{fx(Gw(w), 2)}</td>
                <td className="px-1.5 text-right">{Math.abs(Lw(w)) > 1e7 ? Lw(w).toExponential(1) : fx(Lw(w), 4)}</td>
              </tr>))}</tbody>
          </table>
          <Say className="mt-2.5">{t(<>Faktor error per langkah: <b>1 − 8η = {fxt(r, 3)}</b>. Jarak ke w* = 5 dikali {fxt(Math.abs(r), 3)} setiap langkah{r < 0 ? ', dan tanda negatifnya membuat w melompat ke sisi seberang lembah (zig-zag).' : '.'}{div && <> Karena lebih dari 1, jaraknya membesar: <b className="text-coral">loss meledak</b>.</>}{osc && ' Tepat 1: w memantul bolak-balik selamanya.'}</>, <>Error factor per step: <b>1 − 8η = {fxt(r, 3)}</b>. The distance to w* = 5 is multiplied by {fxt(Math.abs(r), 3)} every step{r < 0 ? ', and the negative sign makes w jump to the other side of the valley (zig-zag).' : '.'}{div && <> Since it is greater than 1, the distance grows: <b className="text-coral">the loss explodes</b>.</>}{osc && ' Exactly 1: w bounces back and forth forever.'}</>)}</Say>
        </Side>
      </LabBody></div>
    </Lab>
  )
}

/** Grafik loss untuk empat learning rate. */
export function LearningRateChart() {
  const t = useT()
  const S: [number, string, string][] = [[0.01, C.soft, `η = ${fx(0.01, 2)} · ${t('lambat', 'slow')}`], [0.05, C.blue, `η = ${fx(0.05, 2)} · ${t('pas', 'just right')}`], [0.25, C.sun, `η = ${fx(0.25, 2)} · ${t('memantul', 'bouncing')}`], [0.3, C.coral, `η = ${fx(0.3, 1)} · ${t('divergen', 'diverging')}`]]
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    const mob = W < 560, L = 46, R = mob ? 16 : 150, T = mob ? 30 : 18, B = 40, lo = -3, hi = 5.5
    const X = (i: number) => L + (i / 10) * (W - L - R), Y = (v: number) => T + ((hi - v) / (hi - lo)) * (H - T - B)
    for (let d = lo; d <= 5; d++) { c.strokeStyle = d === 0 ? C.axis : C.grid; c.lineWidth = 1; c.beginPath(); c.moveTo(L, Y(d)); c.lineTo(W - R, Y(d)); c.stroke(); txt(c, pow10(d), L - 8, Y(d), C.mute, 'right', 10.5) }
    for (let i = 0; i <= 10; i += 2) txt(c, String(i), X(i), H - B + 15, C.mute, 'center', 10.5)
    txt(c, t('iterasi', 'iteration'), W - R, H - 8, C.soft, 'right', 11, 600)
    const ends: [number, string, string][] = []
    S.forEach(([eta, col, lab]) => {
      let w = 0; const v: number[] = []
      for (let i = 0; i <= 10; i++) { v.push(Math.log10(Math.max(Lw(w), 1e-3))); w -= eta * Gw(w) }
      c.strokeStyle = col; c.lineWidth = 2.6; c.beginPath(); v.forEach((y, i) => (i ? c.lineTo(X(i), Y(y)) : c.moveTo(X(i), Y(y)))); c.stroke()
      v.forEach((y, i) => dot(c, X(i), Y(y), 3, col)); ends.push([Y(v[10]), col, lab])
    })
    if (!mob) {
      ends.sort((a, b) => a[0] - b[0]); for (let i = 1; i < ends.length; i++) if (ends[i][0] - ends[i - 1][0] < 18) ends[i][0] = ends[i - 1][0] + 18
      ends.forEach(([y, col, lab]) => txt(c, lab, W - R + 10, y, col, 'left', 12, 600))
    } else { let x = L; S.forEach(([, col, lab]) => { txt(c, '● ' + lab.split(' · ')[0], x, 12, col, 'left', 11, 600); x += (W - L) / 4 }) }
  })
  return (
    <Lab tag={t('Grafik', 'Chart')} title={t('Empat learning rate, satu rumus yang sama', 'Four learning rates, one formula')} desc={t('Dihitung langsung dari L(w) = (2w − 10)², mulai dari w = 0, 10 iterasi. Sumbu vertikal memakai skala log.', 'Computed directly from L(w) = (2w − 10)², starting at w = 0, for 10 iterations. The vertical axis uses a log scale.')}>
      <LabBody one><Stage canvasRef={ref} h={300} className="lg:border-r-0" /></LabBody>
    </Lab>
  )
}

/** Batch vs SGD vs mini-batch di peta kontur regresi y = wx + b. */
export function VariantsLab() {
  const t = useT()
  const data = useMemo(() => {
    const r = rng(7), N = 200, xs: number[] = [], ys: number[] = []
    for (let i = 0; i < N; i++) { const x = r.n(); xs.push(x); ys.push(3 * x + 2 + r.n()) }
    const m = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length
    const Sx = m(xs), Sy = m(ys), Sxx = m(xs.map(x => x * x)), Sxy = m(xs.map((x, i) => x * ys[i])), Syy = m(ys.map(y => y * y))
    const loss = (w: number, b: number) => w * w * Sxx + b * b + 2 * w * b * Sx - 2 * w * Sxy - 2 * b * Sy + Syy
    const ws = (Sxy - Sx * Sy) / (Sxx - Sx * Sx), bs = Sy - ws * Sx
    const grad = (w: number, b: number, idx: number[]) => { let gw = 0, gb = 0; for (const i of idx) { const e = w * xs[i] + b - ys[i]; gw += e * xs[i]; gb += e } return [(2 * gw) / idx.length, (2 * gb) / idx.length] }
    const r2 = rng(11), ALL = [...Array(N).keys()]
    const perm = () => { const p = [...ALL]; for (let i = N - 1; i > 0; i--) { const j = Math.floor(r2() * (i + 1)); [p[i], p[j]] = [p[j], p[i]] } return p }
    const run = (bs_: number) => {
      let w = -2, b = -3; const out: [number, number][] = [[w, b]]; let q: number[] = []
      for (let s = 0; s < 160; s++) {
        let idx = ALL
        if (bs_ < N) { idx = []; while (idx.length < bs_) { if (!q.length) q = perm(); idx.push(q.pop()!) } }
        const [gw, gb] = grad(w, b, idx); w -= 0.05 * gw; b -= 0.05 * gb; out.push([w, b])
      }
      return out
    }
    return { loss, ws, bs, Lmin: loss(ws, bs), paths: [[run(N), C.blue], [run(1), C.coral], [run(32), C.mint]] as [[number, number][], string][] }
  }, [])
  const [k, setK] = useState(0), [playing, setPlaying] = useState(false)
  const bg = useRef<{ c: HTMLCanvasElement; w: number; h: number } | null>(null)
  const box = useRef<HTMLDivElement>(null), vis = useVisible(box)
  const wa = -3.2, wb = 5, ba = -4, bb = 4.6, MAX = 160
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    const L = 34, R = 12, T = 12, B = 30
    const X = (w: number) => L + ((w - wa) / (wb - wa)) * (W - L - R), Y = (b: number) => T + ((bb - b) / (bb - ba)) * (H - T - B)
    if (!bg.current || bg.current.w !== W || bg.current.h !== H) {
      const sc = 2, gw = Math.ceil((W - L - R) / sc), gh = Math.ceil((H - T - B) / sc), off = document.createElement('canvas'); off.width = gw; off.height = gh
      const oc = off.getContext('2d')!, im = oc.createImageData(gw, gh)
      for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
        const w = wa + ((i + 0.5) / gw) * (wb - wa), b = bb - ((j + 0.5) / gh) * (bb - ba), v = Math.log(data.loss(w, b) - data.Lmin + 0.05) * 1.6
        const fr = v - Math.floor(v), line = fr < 0.035 || fr > 0.965, t = clamp((v + 5) / 14, 0, 1), o = (j * gw + i) * 4
        im.data[o] = line ? 60 : 14 + t * 10; im.data[o + 1] = line ? 86 : 22 + t * 18; im.data[o + 2] = line ? 130 : 36 + t * 30; im.data[o + 3] = 255
      }
      oc.putImageData(im, 0, 0); bg.current = { c: off, w: W, h: H }
    }
    c.drawImage(bg.current.c, L, T, W - L - R, H - T - B)
    for (let w = -2; w <= 4; w += 2) txt(c, String(w), X(w), H - B + 14, C.mute, 'center', 10.5)
    for (let b = -4; b <= 4; b += 2) txt(c, String(b), L - 6, Y(b), C.mute, 'right', 10.5)
    txt(c, 'w', W - R, H - B + 14, C.soft, 'right', 11, 600); txt(c, 'b', L - 6, T + 4, C.soft, 'right', 11, 600)
    data.paths.forEach(([p, col]) => {
      c.strokeStyle = col; c.lineWidth = 1.8; c.globalAlpha = 0.9; c.beginPath()
      for (let i = 0; i <= k; i++) { if (i) c.lineTo(X(p[i][0]), Y(p[i][1])); else c.moveTo(X(p[i][0]), Y(p[i][1])) }
      c.stroke(); c.globalAlpha = 1; dot(c, X(p[k][0]), Y(p[k][1]), 5, col)
    })
    const sx = X(data.ws), sy = Y(data.bs); c.fillStyle = '#fff'; c.beginPath()
    for (let i = 0; i < 10; i++) { const rr = i % 2 ? 3.5 : 8, a = -Math.PI / 2 + (i * Math.PI) / 5; c.lineTo(sx + rr * Math.cos(a), sy + rr * Math.sin(a)) }
    c.closePath(); c.fill(); txt(c, 'start', X(-2) + 8, Y(-3) + 12, C.soft, 'left', 11)
  }, [k])
  const last = useRef(0)
  useRaf((_, tm) => { if (tm - last.current < 45) return; last.current = tm; setK(v => { if (v >= MAX) { setPlaying(false); return v } return v + 1 }) }, playing && vis)
  const lossAt = (i: number) => fx(data.loss(...data.paths[i][0][k]), 3)
  return (
    <Lab title={t('Batch, SGD, dan mini-batch di peta kontur loss', 'Batch, SGD, and mini-batch on a loss contour map')} desc={t('Model y = w·x + b dilatih pada 200 data sintetis (jawaban sebenarnya w = 3, b = 2, ditandai bintang). Ketiga varian memakai learning rate yang sama, 0,05, dan mulai dari titik yang sama.', 'The model y = w·x + b is trained on 200 synthetic points (the true answer is w = 3, b = 2, marked with a star). All three variants use the same learning rate, 0.05, and start from the same point.')}>
      <div ref={box}><LabBody>
        <Stage canvasRef={ref} h={380} />
        <Side>
          <Legend items={[[C.blue, t('Batch (200 data)', 'Batch (200 points)')], [C.coral, t('SGD (1 data)', 'SGD (1 point)')], [C.mint, t('Mini-batch (32 data)', 'Mini-batch (32 points)')]]} />
          <Chips className="mb-3">
            <Btn primary onClick={() => { if (reducedMotion()) { setK(MAX); return } if (k >= MAX) setK(0); setPlaying(p => !p) }}>{playing ? t('❚❚ Jeda', '❚❚ Pause') : t('▶ Putar', '▶ Play')}</Btn>
            <Btn onClick={() => { setPlaying(false); setK(0) }}>{t('Ulang', 'Reset')}</Btn>
          </Chips>
          <Readouts>
            <Readout label={t('jumlah update', 'updates')} value={k} /><Readout label="loss batch" value={lossAt(0)} />
            <Readout label="loss SGD" value={lossAt(1)} /><Readout label="loss mini-batch" value={lossAt(2)} />
          </Readouts>
          <Say>{t('Jumlah update disamakan supaya adil. Ingat bahwa satu update batch menghitung 200 data, sedangkan SGD hanya 1 data, jadi per detik SGD bisa melakukan jauh lebih banyak update.', 'The number of updates is kept equal to be fair. Remember that one batch update processes 200 points while SGD processes just 1, so per second SGD can make far more updates.')}</Say>
          <Hint>{t('Data dibuat di browser: x acak berdistribusi normal, y = 3x + 2 + noise.', 'The data is generated in the browser: x is normally distributed, y = 3x + 2 + noise.')}</Hint>
        </Side>
      </LabBody></div>
    </Lab>
  )
}
