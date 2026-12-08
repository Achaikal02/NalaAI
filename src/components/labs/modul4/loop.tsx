import { useMemo, useRef, useState } from 'react'
import { useT } from '../../../lib/i18n'
import { useCanvas, useRaf, useVisible } from '../../../lib/canvas'
import { C, dot, txt } from '../../../lib/draw'
import { clamp, fx, nf, reducedMotion } from '../../../lib/format'
import { Net, softmax } from '../../../lib/nn'
import { rng } from '../../../lib/rng'
import { spiral, type Pt } from '../../../lib/toydata'
import { Badge, Btn, Chips, Hint, Lab, LabBody, Legend, Readout, Readouts, Say, Side, Stage, Toggle } from '../../ui/Lab'
import { CLS, heat } from './neuron'

const BUGS = {
  nozero: { t: 'Lupa opt.zero_grad()', s: 'Gradien semua batch sebelumnya terus menumpuk, jadi arah update makin basi dan training tersendat atau kacau.' },
  softmax2: { t: 'Softmax sebelum CrossEntropyLoss', s: 'Loss menghitung softmax lagi di atas probabilitas. Nilai 0–1 itu hampir rata setelah softmax kedua, jadi loss tidak bisa turun di bawah sekitar 0,55 dan belajarnya lambat.' },
  lr: { t: 'Learning rate terlalu besar (0,3)', s: 'Langkah terlalu besar: loss melompat-lompat, dan banyak neuron ReLU bisa mati permanen.' },
  scale: { t: 'Input tidak di-scaling (×255)', s: 'Input berskala ratusan membuat logits awal sangat besar, sehingga loss awal jauh di atas ln 3 dan training tidak stabil.' },
  noeval: { t: 'Lupa model.eval() saat evaluasi', s: 'Dropout masih aktif saat evaluasi, jadi loss dan akurasi validasi naik-turun acak walaupun modelnya sama.' },
} as const
type Bug = keyof typeof BUGS
const BUGS_EN: Record<Bug, { t: string; s: string }> = {
  nozero: { t: 'Forgot opt.zero_grad()', s: 'Gradients from every previous batch keep piling up, so the update direction gets more and more stale and training stalls or goes haywire.' },
  softmax2: { t: 'Softmax before CrossEntropyLoss', s: 'The loss applies softmax again on top of probabilities. Those 0–1 values are almost flat after a second softmax, so the loss cannot go below about 0.55 and learning is slow.' },
  lr: { t: 'Learning rate too large (0.3)', s: 'Steps are too big: the loss jumps around, and many ReLU neurons can die permanently.' },
  scale: { t: 'Inputs not scaled (×255)', s: 'Inputs in the hundreds make the initial logits huge, so the initial loss is far above ln 3 and training is unstable.' },
  noeval: { t: 'Forgot model.eval() during evaluation', s: 'Dropout is still on during evaluation, so validation loss and accuracy go up and down randomly even though the model is the same.' },
}
const EPOCHS = 40, LN3 = Math.log(3)

function run(bugs: Set<Bug>, mode: 'normal' | 'onebatch') {
  const all = spiral(100), r = rng(31), idx = all.map((_, i) => i).sort(() => r() - 0.5)
  const tr = idx.slice(0, 210).map(i => all[i]), va = idx.slice(210).map(i => all[i])
  const sc = bugs.has('scale') ? 255 : 1, inp = (p: Pt) => [p.x * sc, p.y * sc]
  const net = new Net([2, 32, 32, 3], 'relu', 5), lr = bugs.has('lr') ? 0.3 : 0.01, drop = mode === 'onebatch' ? 0 : 0.2
  const lossOf = (z: ArrayLike<number>, y: number) => {
    const p1 = softmax(z)
    if (!bugs.has('softmax2')) return { L: -Math.log(p1[y] + 1e-12), d: p1.map((v, k) => v - (k === y ? 1 : 0)) }
    const p2 = softmax(p1), g = p2.map((v, k) => v - (k === y ? 1 : 0)), dot_ = p1.reduce((s, v, k) => s + v * g[k], 0)
    return { L: -Math.log(p2[y] + 1e-12), d: p1.map((v, k) => v * (g[k] - dot_)) }
  }
  const evaluate = (set: Pt[], noisy: boolean) => {
    let L = 0, ok = 0
    for (const p of set) { const z = net.forward(inp(p), noisy ? 0.2 : 0).hs.at(-1)!; L += lossOf(z, p.c).L; ok += +(z.indexOf(Math.max(...z)) === p.c) }
    return { L: L / set.length, acc: ok / set.length }
  }
  const init = evaluate(tr, false).L
  const trainL: number[] = [], valL: number[] = [], valA: number[] = []
  let exploded = false
  const batches = mode === 'onebatch' ? [tr.slice(0, 32)] : null
  const nIter = mode === 'onebatch' ? 100 : EPOCHS
  net.zeroGrad()
  for (let e = 0; e < nIter && !exploded; e++) {
    const order = batches ?? (() => { const o = [...tr].sort(() => r() - 0.5); return Array.from({ length: Math.ceil(o.length / 32) }, (_, b) => o.slice(b * 32, b * 32 + 32)) })()
    let sum = 0, cnt = 0
    for (const b of order) {
      if (!bugs.has('nozero')) net.zeroGrad()
      for (const p of b) { const c = net.forward(inp(p), drop), o = lossOf(c.hs.at(-1)!, p.c); sum += o.L; cnt++; net.backward(c, o.d, 1 / b.length) }
      net.adam(lr)
    }
    const tl = sum / cnt
    if (!isFinite(tl)) { exploded = true; break }
    trainL.push(tl)
    const v = evaluate(va, bugs.has('noeval')); valL.push(v.L); valA.push(v.acc)
  }
  const fin = evaluate(va, false)
  return { net, tr, va, init, trainL, valL, valA, exploded, fin, inp, n: trainL.length, nParams: net.nParams }
}

/** Training loop sungguhan (MLP 2–32–32–3, AdamW-mirip Adam) dengan bug-bug klasik yang bisa dinyalakan. */
export function TrainLoopLab() {
  const t = useT()
  const [bugs, setBugs] = useState<Set<Bug>>(new Set()), [mode, setMode] = useState<'normal' | 'onebatch'>('normal'), [shown, setShown] = useState(EPOCHS), [playing, setPlaying] = useState(false)
  const key = [...bugs].sort().join(',') + mode
  const R = useMemo(() => run(bugs, mode), [key]) // eslint-disable-line react-hooks/exhaustive-deps
  const box = useRef<HTMLDivElement>(null), vis = useVisible(box)
  useRaf(() => setShown(v => { if (v >= R.n) { setPlaying(false); return v } return v + 1 }), playing && vis)
  const k = Math.min(shown, R.n)
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    const wide = W > 560, cw = wide ? W * 0.6 : W, ch = wide ? H : H * 0.56
    const L = 40, Rr = 14, T = 26, B = 26, mxL = Math.max(1.3, Math.min(6, Math.max(R.init, ...R.trainL.slice(0, 3), ...R.valL.slice(0, 3)) * 1.05))
    const X = (i: number) => L + (i / Math.max(1, (mode === 'onebatch' ? 100 : EPOCHS) - 1)) * (cw - L - Rr), Y = (v: number) => T + (1 - clamp(v, 0, mxL) / mxL) * (ch - T - B)
    txt(c, mode === 'onebatch' ? t('loss pada satu batch (32 sampel) per langkah', 'loss on one batch (32 samples) per step') : t('loss latih, loss validasi, dan akurasi validasi per epoch', 'training loss, validation loss, and validation accuracy per epoch'), L, 12, C.soft, 'left', 11.5, 600)
    for (const v of [0, 0.5, 1, mxL > 2 ? 2 : 1.5]) { c.strokeStyle = C.grid; c.beginPath(); c.moveTo(L, Y(v)); c.lineTo(cw - Rr, Y(v)); c.stroke(); txt(c, fx(v, 1), L - 6, Y(v), C.mute, 'right', 10) }
    c.setLineDash([4, 4]); c.strokeStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(L, Y(LN3)); c.lineTo(cw - Rr, Y(LN3)); c.stroke(); c.setLineDash([]); txt(c, 'ln 3', cw - Rr, Y(LN3) - 8, C.mute, 'right', 10)
    const line = (arr: number[], col: string, sc = 1) => { c.strokeStyle = col; c.lineWidth = 2.2; c.beginPath(); arr.slice(0, k).forEach((v, i) => (i ? c.lineTo(X(i), Y(v * sc)) : c.moveTo(X(i), Y(v * sc)))); c.stroke() }
    line(R.trainL, C.blue)
    if (mode === 'normal') { line(R.valL, C.sun); line(R.valA, C.mint, mxL) }
    dot(c, L, Y(R.init), 4.5, '#fff')
    if (R.exploded) txt(c, t('loss menjadi NaN: training berhenti', 'loss became NaN: training stopped'), L + 10, T + 14, C.coral, 'left', 12, 600)
    // batas keputusan model akhir
    const side = wide ? Math.min(W - cw - 20, H - 40) : Math.min(W - 40, H - ch - 30), hx = wide ? cw + (W - cw - side) / 2 : (W - side) / 2, hy = wide ? (H - side) / 2 + 8 : ch + 20
    txt(c, k >= R.n ? t('batas keputusan model akhir', 'final model decision boundary') : t('menunggu training selesai…', 'waiting for training to finish…'), hx, hy - 8, C.soft, 'left', 11.5, 600)
    if (k >= R.n) heat(c, hx, hy, side, side, 1.15, (x, y) => softmax(R.net.forward(R.inp({ x, y, c: 0 })).hs.at(-1)!), 48)
    c.strokeStyle = C.line; c.strokeRect(hx, hy, side, side)
    R.va.forEach(p => dot(c, hx + ((p.x + 1.15) / 2.3) * side, hy + ((1.15 - p.y) / 2.3) * side, 2.6, CLS[p.c]))
  }, [R, k, t])
  const toggle = (b: Bug, v: boolean) => { setBugs(s => { const n = new Set(s); if (v) n.add(b); else n.delete(b); return n }); setShown(0); setPlaying(!reducedMotion()) }
  const initOk = Math.abs(R.init - LN3) < 0.15
  return (
    <Lab title={t('Training loop dan cara men-debug-nya', 'The training loop and how to debug it')} desc={t('MLP 2–32–32–3 dengan ReLU dan dropout 0,2, dilatih dengan Adam pada data spiral tiga kelas (210 latih, 90 validasi). Nyalakan bug klasik satu per satu dan lihat gejalanya di kurva.', 'A 2–32–32–3 MLP with ReLU and dropout 0.2, trained with Adam on three-class spiral data (210 training, 90 validation). Turn on the classic bugs one at a time and watch the symptoms in the curves.')}>
      <div ref={box}><LabBody>
        <Stage canvasRef={ref} h={400} />
        <Side>
          <Chips className="mb-3.5">
            <Btn small active={mode === 'normal'} onClick={() => { setMode('normal'); setShown(0); setPlaying(!reducedMotion()) }}>{t(`Training ${EPOCHS} epoch`, `Train ${EPOCHS} epochs`)}</Btn>
            <Btn small active={mode === 'onebatch'} onClick={() => { setMode('onebatch'); setShown(0); setPlaying(!reducedMotion()) }}>{t('Cek: overfit satu batch', 'Check: overfit one batch')}</Btn>
          </Chips>
          {(Object.keys(BUGS) as Bug[]).map(b => <Toggle key={b} checked={bugs.has(b)} onChange={v => toggle(b, v)}>{t(BUGS[b].t, BUGS_EN[b].t)}</Toggle>)}
          <Chips className="mb-3"><Btn onClick={() => { setShown(0); setPlaying(!reducedMotion()) }}>{t('▶ Putar ulang', '▶ Replay')}</Btn>{bugs.size > 0 && <Btn onClick={() => { setBugs(new Set()); setShown(0) }}>{t('Hapus semua bug', 'Clear all bugs')}</Btn>}</Chips>
          <Readouts>
            <Readout label={t('loss awal (harusnya ≈ ln 3 = 1,10)', 'initial loss (should be ≈ ln 3 = 1.10)')} value={fx(R.init, 2)} sub={initOk ? <Badge>{t('wajar', 'normal')}</Badge> : <Badge tone="bad">{t('mencurigakan', 'suspicious')}</Badge>} />
            <Readout label={mode === 'onebatch' ? t('loss satu batch di akhir', 'final one-batch loss') : t('akurasi validasi akhir', 'final validation accuracy')} value={R.exploded ? 'NaN' : mode === 'onebatch' ? fx(R.trainL.at(-1) ?? NaN, 3) : `${fx(R.fin.acc * 100, 1)}%`} sub={`${nf(R.nParams)} ${t('parameter', 'parameters')}`} />
          </Readouts>
          <Legend items={mode === 'normal' ? [[C.blue, t('loss latih', 'training loss')], [C.sun, t('loss validasi', 'validation loss')], [C.mint, t('akurasi validasi', 'validation accuracy')]] : [[C.blue, t('loss satu batch', 'one-batch loss')]]} />
          <Say>{bugs.size === 0
            ? mode === 'onebatch' ? t(<>Model yang sehat bisa <b>menghafal</b> 32 sampel sampai loss mendekati nol. Kalau tidak bisa, ada bug di model, loss, atau optimizer, dan training panjang tidak ada gunanya.</>, <>A healthy model can <b>memorize</b> 32 samples until the loss is close to zero. If it cannot, there is a bug in the model, the loss, or the optimizer, and a long training run is pointless.</>) : t(<>Loop yang benar: loss awal ≈ ln 3, loss latih dan validasi turun bersama, akurasi validasi tinggi.</>, <>A correct loop: initial loss ≈ ln 3, training and validation loss fall together, high validation accuracy.</>)
            : [...bugs].map(b => <span key={b} className="mb-1 block"><b>{t(BUGS[b].t, BUGS_EN[b].t)}:</b> {t(BUGS[b].s, BUGS_EN[b].s)}</span>)}</Say>
          <Hint>{t('Semua dihitung di browser dengan backprop manual dan Adam; setiap bug mengubah kode training persis seperti kesalahannya di PyTorch.', 'Everything is computed in the browser with hand-written backprop and Adam; each bug changes the training code exactly the way the mistake would in PyTorch.')}</Hint>
        </Side>
      </LabBody></div>
    </Lab>
  )
}
