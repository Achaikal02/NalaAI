import { useMemo, useRef, useState } from 'react'
import { useT } from '../../../lib/i18n'
import { useCanvas, useRaf, useVisible } from '../../../lib/canvas'
import { C, dot, txt } from '../../../lib/draw'
import { clamp, fx, nf, numberLang, reducedMotion } from '../../../lib/format'
import { Badge, Btn, Chips, Hint, Lab, LabBody, Legend, Readout, Readouts, Say, Side, Slider, Stage, Toggle } from '../../ui/Lab'

/* ---------------- SGD, Momentum, Adam pada lembah sempit ---------------- */
const f = (x: number, y: number) => 0.5 * (x * x + 100 * y * y)
const STEPS = 150
type Path = { pts: [number, number][]; loss: number[] }
function run(kind: 'sgd' | 'mom' | 'adam', lr: number, beta: number): Path {
  let x = -10, y = 1, vx = 0, vy = 0, mx = 0, my = 0, sx = 0, sy = 0
  const pts: [number, number][] = [[x, y]], loss = [f(x, y)]
  for (let t = 1; t <= STEPS; t++) {
    const gx = x, gy = 100 * y
    if (kind === 'sgd') { x -= lr * gx; y -= lr * gy }
    else if (kind === 'mom') { vx = beta * vx + gx; vy = beta * vy + gy; x -= lr * vx; y -= lr * vy }
    else {
      mx = 0.9 * mx + 0.1 * gx; my = 0.9 * my + 0.1 * gy; sx = 0.999 * sx + 0.001 * gx * gx; sy = 0.999 * sy + 0.001 * gy * gy
      const c1 = 1 - 0.9 ** t, c2 = 1 - 0.999 ** t
      x -= (lr * mx / c1) / (Math.sqrt(sx / c2) + 1e-8); y -= (lr * my / c1) / (Math.sqrt(sy / c2) + 1e-8)
    }
    if (!isFinite(x) || !isFinite(y) || Math.abs(y) > 1e6) { x = NaN; y = NaN }
    pts.push([x, y]); loss.push(f(x, y))
  }
  return { pts, loss }
}
const OPT = [{ k: 'sgd', name: 'SGD', col: C.coral }, { k: 'mom', name: 'Momentum', col: C.sun }, { k: 'adam', name: 'Adam', col: C.mint }] as const
const first = (l: number[]) => { const i = l.findIndex(v => v < 1e-3); return i < 0 ? null : i }
const expo = (v: number, d: number) => (numberLang() === 'en' ? v.toExponential(d) : v.toExponential(d).replace('.', ','))
const fmtL = (v: number) => (!isFinite(v) ? (numberLang() === 'en' ? 'exploded' : 'meledak') : v >= 0.01 ? fx(v, v < 1 ? 3 : 2) : expo(v, 1))

export function OptimizerLab() {
  const t = useT()
  const [lr, setLr] = useState(0.019), [beta, setBeta] = useState(0.9), [alr, setAlr] = useState(0.3), [k, setK] = useState(STEPS), [playing, setPlaying] = useState(false)
  const [show, setShow] = useState({ sgd: true, mom: true, adam: true })
  const paths = useMemo(() => ({ sgd: run('sgd', lr, 0), mom: run('mom', lr, beta), adam: run('adam', alr, 0) }), [lr, beta, alr])
  const box = useRef<HTMLDivElement>(null), vis = useVisible(box)
  useRaf(() => setK(v => { if (v >= STEPS) { setPlaying(false); return v } return v + 1 }), playing && vis)
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    const top = 10, mid = H * 0.6, L = 10, R = 10
    const X = (x: number) => L + ((x + 11) / 12.5) * (W - L - R), Y = (y: number) => top + ((1.5 - y) / 3) * (mid - top)
    // kontur elips f = c
    for (const lv of [0.5, 2, 6, 15, 30, 50, 75]) {
      c.strokeStyle = 'rgba(122,162,255,.16)'; c.lineWidth = 1; c.beginPath()
      for (let i = 0; i <= 120; i++) { const a = (i / 120) * Math.PI * 2, x = Math.sqrt(2 * lv) * Math.cos(a), y = Math.sqrt(2 * lv / 100) * Math.sin(a); if (i) c.lineTo(X(x), Y(y)); else c.moveTo(X(x), Y(y)) }
      c.stroke()
    }
    dot(c, X(0), Y(0), 5, '#fff'); txt(c, 'minimum', X(0) - 8, Y(0) - 12, C.soft, 'right', 11)
    txt(c, t('arah x: landai', 'x direction: gentle'), L + 6, mid - 8, C.mute, 'left', 11); txt(c, t('arah y: 100× lebih curam', 'y direction: 100× steeper'), L + 6, top + 12, C.mute, 'left', 11)
    c.save(); c.beginPath(); c.rect(0, 0, W, mid); c.clip()
    OPT.forEach(o => {
      if (!show[o.k]) return
      const p = paths[o.k].pts.slice(0, k + 1)
      c.strokeStyle = o.col; c.lineWidth = 1.8; c.beginPath()
      p.forEach(([x, y], i) => { if (!isFinite(x)) return; const yy = clamp(y, -3, 3); if (i) c.lineTo(X(x), Y(yy)); else c.moveTo(X(x), Y(yy)) }); c.stroke()
      const lastP = [...p].reverse().find(q => isFinite(q[0]))!; dot(c, X(lastP[0]), Y(clamp(lastP[1], -3, 3)), 4.5, o.col)
    })
    c.restore()
    // grafik loss (log)
    const T2 = mid + 22, B2 = H - 18, Ly = (v: number) => T2 + ((4 - Math.log10(clamp(v, 1e-6, 1e4))) / 10) * (B2 - T2), Lx = (i: number) => 40 + (i / STEPS) * (W - 50)
    txt(c, t('loss (skala log) per langkah', 'loss (log scale) per step'), 40, mid + 10, C.soft, 'left', 11.5, 600)
    for (const e of [2, -1, -4]) { c.strokeStyle = C.grid; c.beginPath(); c.moveTo(40, Ly(10 ** e)); c.lineTo(W - 10, Ly(10 ** e)); c.stroke(); txt(c, `10${e === 2 ? '²' : e === -1 ? '⁻¹' : '⁻⁴'}`, 34, Ly(10 ** e), C.mute, 'right', 10) }
    c.setLineDash([4, 4]); c.strokeStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(40, Ly(1e-3)); c.lineTo(W - 10, Ly(1e-3)); c.stroke(); c.setLineDash([])
    OPT.forEach(o => {
      if (!show[o.k]) return
      c.strokeStyle = o.col; c.lineWidth = 2; c.beginPath()
      paths[o.k].loss.slice(0, k + 1).forEach((v, i) => { const yy = Ly(isFinite(v) ? v : 1e4); if (i) c.lineTo(Lx(i), yy); else c.moveTo(Lx(i), yy) }); c.stroke()
    })
    txt(c, t(`langkah ${k}`, `step ${k}`), W - 10, H - 4, C.mute, 'right', 10.5)
  }, [paths, k, show, t])
  const unstable = lr > 0.02
  return (
    <Lab title={t('SGD, Momentum, dan Adam di lembah sempit', 'SGD, Momentum, and Adam in a narrow valley')} desc={t('f(x, y) = ½(x² + 100y²), mulai dari (−10, 1). Lintasan dan kurva loss dihitung ulang setiap kali slider digeser. Garis putus-putus = target loss 0,001.', 'f(x, y) = ½(x² + 100y²), starting from (−10, 1). The paths and loss curves are recomputed every time a slider moves. Dashed line = target loss 0.001.')}>
      <div ref={box}><LabBody>
        <Stage canvasRef={ref} h={440} />
        <Side>
          <Slider label={t('Learning rate SGD & Momentum', 'SGD & Momentum learning rate')} value={lr} min={0.002} max={0.024} step={0.001} onChange={setLr} display={fx(lr, 3)} />
          <Slider label="β momentum" value={beta} min={0} max={0.99} step={0.01} onChange={setBeta} display={fx(beta, 2)} />
          <Slider label={t('Learning rate Adam', 'Adam learning rate')} value={alr} min={0.02} max={1} step={0.02} onChange={setAlr} display={fx(alr, 2)} />
          <div className="mb-2 flex flex-wrap gap-x-4">{OPT.map(o => <Toggle key={o.k} checked={show[o.k]} onChange={v => setShow(s => ({ ...s, [o.k]: v }))}><span style={{ color: o.col }}>{o.name}</span></Toggle>)}</div>
          <Chips className="mb-3">
            <Btn primary onClick={() => { if (reducedMotion()) { setK(STEPS); return } if (k >= STEPS) setK(0); setPlaying(p => !p) }}>{playing ? t('❚❚ Jeda', '❚❚ Pause') : t('▶ Putar dari awal', '▶ Play from the start')}</Btn>
          </Chips>
          <div className="mb-3 grid gap-1 font-mono text-[13px]">
            <div className="grid grid-cols-[88px_1fr_1fr] gap-2 text-mute"><span /><span>{t('loss langkah', 'loss at step')} {k}</span><span>{t('loss < 0,001', 'loss < 0.001')}</span></div>
            {OPT.map(o => <div key={o.k} className="grid grid-cols-[88px_1fr_1fr] gap-2"><span style={{ color: o.col }}>{o.name}</span><span className="text-ink">{fmtL(paths[o.k].loss[k])}</span><span className="text-ink">{first(paths[o.k].loss) ?? '—'}</span></div>)}
          </div>
          <Say>{unstable ? t(<><Badge tone="bad">tidak stabil</Badge> Di atas 0,02, faktor |1 − 100η| &gt; 1, jadi SGD memantul makin jauh di arah y.</>, <><Badge tone="bad">unstable</Badge> Above 0.02, the factor |1 − 100η| &gt; 1, so SGD bounces further and further in the y direction.</>) : t(<>SGD harus memakai learning rate kecil demi arah y, sehingga lambat di arah x. Momentum menumpuk kecepatan di arah x; Adam membagi langkah setiap arah dengan √v-nya sendiri.</>, <>SGD has to use a small learning rate for the sake of the y direction, so it is slow in the x direction. Momentum builds up speed in x; Adam divides each direction's step by its own √v.</>)}</Say>
          <Hint>{t('Default sama dengan eksperimen PyTorch di teks (SGD 7,34 di langkah 50; Momentum mencapai 0,001 di langkah 106; Adam di langkah 92). Perhitungan di sini memakai float64, jadi digit terakhir bisa sedikit beda.', 'The defaults match the experiment in the text (SGD 7.34 at step 50; Momentum reaches 0.001 at step 106; Adam at step 92). This computation uses float64, so the last digit may differ slightly.')}</Hint>
        </Side>
      </LabBody></div>
    </Lab>
  )
}

/* ---------------- Learning rate schedule ---------------- */
const TOTAL = 10000
export function ScheduleLab() {
  const t = useT()
  const [peak, setPeak] = useState(3e-4), [wu, setWu] = useState(5), [minR, setMinR] = useState(10), [at, setAt] = useState(300)
  const w = (wu / 100) * TOTAL
  const sched = {
    konstan: () => peak,
    step: (t: number) => peak * (t < TOTAL * 0.5 ? 1 : t < TOTAL * 0.75 ? 0.1 : 0.01),
    cosine: (t: number) => t < w ? peak * (t / Math.max(1, w)) : (peak * minR) / 100 + (peak * (1 - minR / 100)) * 0.5 * (1 + Math.cos(Math.PI * (t - w) / (TOTAL - w))),
  }
  const lines = [{ k: 'konstan', col: C.mute, name: t('konstan', 'constant') }, { k: 'step', col: C.blue, name: t('step decay (×0,1)', 'step decay (×0.1)') }, { k: 'cosine', col: C.mint, name: 'warmup + cosine' }] as const
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    const L = 52, R = 14, T = 14, B = 26, X = (t: number) => L + (t / TOTAL) * (W - L - R), Y = (v: number) => T + (1 - v / (peak * 1.1)) * (H - T - B)
    for (const fr of [0, 0.5, 1]) { c.strokeStyle = C.grid; c.beginPath(); c.moveTo(L, Y(peak * fr)); c.lineTo(W - R, Y(peak * fr)); c.stroke(); txt(c, expo(peak * fr, 1), L - 6, Y(peak * fr), C.mute, 'right', 10) }
    if (w > 0) { c.fillStyle = 'rgba(255,207,107,.08)'; c.fillRect(X(0), T, X(w) - X(0), H - T - B); txt(c, 'warmup', X(w / 2), T + 12, C.sun, 'center', 11) }
    lines.forEach(l => { c.strokeStyle = l.col; c.lineWidth = l.k === 'cosine' ? 2.8 : 1.8; c.beginPath(); for (let i = 0; i <= 400; i++) { const st = (i / 400) * TOTAL, y = Y(sched[l.k](st)); if (i) c.lineTo(X(st), y); else c.moveTo(X(st), y) } c.stroke() })
    c.setLineDash([4, 4]); c.strokeStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.moveTo(X(at), T); c.lineTo(X(at), H - B); c.stroke(); c.setLineDash([])
    dot(c, X(at), Y(sched.cosine(at)), 5, '#fff')
    for (const st of [0, 5000, 10000]) txt(c, nf(st), X(st), H - 8, C.mute, 'center', 10)
  }, [peak, wu, minR, at, t])
  return (
    <Lab title={t('Learning rate schedule: warmup + cosine decay', 'Learning rate schedule: warmup + cosine decay')} desc={t('Resep standar untuk melatih Transformer dan LLM dengan AdamW, dibandingkan dengan learning rate konstan dan step decay. Total 10.000 langkah.', 'The standard recipe for training Transformers and LLMs with AdamW, compared with a constant learning rate and step decay. 10,000 steps in total.')}>
      <LabBody>
        <Stage canvasRef={ref} h={300} />
        <Side>
          <Slider label={t('Learning rate puncak', 'Peak learning rate')} value={peak} min={1e-4} max={1e-3} step={1e-4} onChange={setPeak} display={expo(peak, 0)} />
          <Slider label="Warmup" value={wu} min={0} max={20} step={1} onChange={setWu} display={`${wu}% (${nf(w)} ${t('langkah', 'steps')})`} />
          <Slider label={t('Learning rate akhir (% puncak)', 'Final learning rate (% of peak)')} value={minR} min={0} max={50} step={5} onChange={setMinR} display={`${minR}%`} />
          <Slider label={t('Langkah ke-', 'Step')} value={at} min={0} max={TOTAL} step={50} onChange={setAt} display={nf(at)} />
          <Readouts><Readout big label={t('learning rate warmup + cosine di langkah ini', 'warmup + cosine learning rate at this step')} value={expo(sched.cosine(at), 2)} /></Readouts>
          <Say>{at < w ? t('Fase warmup: langkah masih kecil karena estimasi v milik Adam belum stabil.', 'Warmup phase: steps are still small because Adam\'s estimate of v is not yet stable.') : at < TOTAL * 0.6 ? t('Learning rate tinggi: model menjelajah dan loss turun cepat.', 'High learning rate: the model explores and the loss falls quickly.') : t('Learning rate mengecil: model menyempurnakan detail tanpa terpental keluar dari lembah.', 'The learning rate shrinks: the model refines details without bouncing out of the valley.')}</Say>
          <Legend items={lines.map(l => [l.col, l.name] as [string, string])} />
          <Hint>{t('Di PyTorch: torch.optim.lr_scheduler, atau get_cosine_schedule_with_warmup dari Hugging Face transformers.', 'In PyTorch: torch.optim.lr_scheduler, or get_cosine_schedule_with_warmup from Hugging Face transformers.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}
