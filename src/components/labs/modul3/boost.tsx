import { useMemo, useRef, useState } from 'react'
import { useT } from '../../../lib/i18n'
import { useCanvas, useRaf, useVisible } from '../../../lib/canvas'
import { C, dot, pill, txt } from '../../../lib/draw'
import { clamp, fx, reducedMotion } from '../../../lib/format'
import { rng } from '../../../lib/rng'
import { Badge, Btn, Chips, Hint, Lab, LabBody, Legend, Readout, Readouts, Say, Side, Slider, Stage } from '../../ui/Lab'

/* ---------------- Gradient boosting 1D ---------------- */
type Tree = { t: number[]; v: number[] } // potongan (terurut) dan nilai daun
const truth = (x: number) => 2 * Math.sin(x) + 0.35 * x
function fitTree(xs: number[], r: number[], depth: number): Tree {
  // pohon regresi 1D: cari split terbaik secara rekursif, hasilnya fungsi tangga
  const split = (idx: number[], d: number): { cuts: number[]; vals: number[] } => {
    const m = idx.reduce((s, i) => s + r[i], 0) / idx.length
    if (d === 0 || idx.length < 4) return { cuts: [], vals: [m] }
    const s = [...idx].sort((a, b) => xs[a] - xs[b])
    let best = -1, bestSse = Infinity, sl = 0, ql = 0
    const st = s.reduce((a, i) => a + r[i], 0), qt = s.reduce((a, i) => a + r[i] ** 2, 0)
    for (let k = 1; k < s.length; k++) {
      sl += r[s[k - 1]]; ql += r[s[k - 1]] ** 2
      if (k < 2 || s.length - k < 2) continue
      const sse = ql - (sl * sl) / k + (qt - ql) - ((st - sl) ** 2) / (s.length - k)
      if (sse < bestSse) { bestSse = sse; best = k }
    }
    if (best < 0) return { cuts: [], vals: [m] }
    const cut = (xs[s[best - 1]] + xs[s[best]]) / 2
    const L = split(s.slice(0, best), d - 1), R = split(s.slice(best), d - 1)
    return { cuts: [...L.cuts, cut, ...R.cuts], vals: [...L.vals, ...R.vals] }
  }
  const o = split(xs.map((_, i) => i), depth)
  return { t: o.cuts, v: o.vals }
}
const evalTree = (tr: Tree, x: number) => { let k = 0; while (k < tr.t.length && x >= tr.t[k]) k++; return tr.v[k] }

/** Gradient boosting langkah demi langkah: setiap pohon memprediksi residual. */
export function BoostingLab() {
  const t = useT()
  const data = useMemo(() => { const r = rng(9); const xs = Array.from({ length: 70 }, () => r() * 10).sort((a, b) => a - b); return { xs, ys: xs.map(x => truth(x) + 0.5 * r.n()) } }, [])
  const [lr, setLr] = useState(0.3), [depth, setDepth] = useState(1), [n, setN] = useState(0), [playing, setPlaying] = useState(false)
  const box = useRef<HTMLDivElement>(null), vis = useVisible(box)
  const model = useMemo(() => {
    const base = data.ys.reduce((s, v) => s + v, 0) / data.ys.length
    let pred = data.xs.map(() => base)
    const trees: Tree[] = [], hist = [data.ys.reduce((s, y) => s + (y - base) ** 2, 0) / data.ys.length]
    for (let k = 0; k < 120; k++) {
      const res = data.ys.map((y, i) => y - pred[i]), tr = fitTree(data.xs, res, depth)
      trees.push(tr); pred = pred.map((p, i) => p + lr * evalTree(tr, data.xs[i]))
      hist.push(data.ys.reduce((s, y, i) => s + (y - pred[i]) ** 2, 0) / data.ys.length)
    }
    return { base, trees, hist }
  }, [data, lr, depth])
  const F = (x: number, m: number) => model.base + model.trees.slice(0, m).reduce((s, tr) => s + lr * evalTree(tr, x), 0)
  const last = useRef(0)
  useRaf((_, tm) => { if (tm - last.current < 220) return; last.current = tm; setN(v => { if (v >= 120) { setPlaying(false); return v } return v + 1 }) }, playing && vis)
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    const L = 30, R = 10, T = 12, mid = H * 0.62, X = (x: number) => L + (x / 10) * (W - L - R)
    const Y = (v: number) => T + ((6.5 - v) / 9) * (mid - T)
    c.strokeStyle = C.grid; for (const v of [-2, 0, 2, 4, 6]) { c.beginPath(); c.moveTo(L, Y(v)); c.lineTo(W - R, Y(v)); c.stroke(); txt(c, String(v), L - 5, Y(v), C.mute, 'right', 10) }
    data.xs.forEach((x, i) => dot(c, X(x), Y(data.ys[i]), 3.2, 'rgba(231,236,246,.55)'))
    // prediksi sebelumnya (tipis) dan sekarang
    const curve = (m: number, col: string, w: number) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let i = 0; i <= 400; i++) { const x = (i / 400) * 10; if (i) c.lineTo(X(x), Y(F(x, m))); else c.moveTo(X(x), Y(F(x, m))) } c.stroke() }
    if (n > 0) curve(n - 1, 'rgba(255,207,107,.3)', 1.5)
    curve(n, C.sun, 2.6)
    // residual sekarang + pohon berikutnya
    const Y2 = (v: number) => mid + 22 + ((2.5 - clamp(v, -2.5, 2.5)) / 5) * (H - mid - 30)
    txt(c, n < 120 ? t(`residual saat ini & pohon ${n + 1} yang mempelajarinya`, `current residuals & tree ${n + 1} learning them`) : t('residual akhir', 'final residuals'), L, mid + 8, C.soft, 'left', 11, 600)
    c.strokeStyle = C.axis; c.beginPath(); c.moveTo(L, Y2(0)); c.lineTo(W - R, Y2(0)); c.stroke()
    data.xs.forEach((x, i) => { const r = data.ys[i] - F(x, n); c.strokeStyle = r > 0 ? 'rgba(71,215,195,.7)' : 'rgba(255,123,123,.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(X(x), Y2(0)); c.lineTo(X(x), Y2(r)); c.stroke() })
    if (n < 120) { const tr = model.trees[n]; c.strokeStyle = C.violet; c.lineWidth = 2.4; c.beginPath(); for (let i = 0; i <= 400; i++) { const x = (i / 400) * 10, v = evalTree(tr, x); if (i) c.lineTo(X(x), Y2(v)); else c.moveTo(X(x), Y2(v)) } c.stroke() }
  }, [n, model, t])
  const ch = useCanvas(({ ctx: c, W, H }) => {
    const L = 30, R = 8, T = 8, B = 16, mx = Math.log10(model.hist[0]), mn = Math.log10(0.2), X = (k: number) => L + (k / 120) * (W - L - R), Y = (v: number) => T + ((mx - Math.log10(v)) / (mx - mn)) * (H - T - B)
    c.setLineDash([4, 4]); c.strokeStyle = 'rgba(231,236,246,.4)'; c.beginPath(); c.moveTo(L, Y(0.25)); c.lineTo(W - R, Y(0.25)); c.stroke(); c.setLineDash([])
    c.strokeStyle = C.mint; c.lineWidth = 2; c.beginPath(); model.hist.forEach((v, k) => (k ? c.lineTo(X(k), Y(v)) : c.moveTo(X(k), Y(v)))); c.stroke()
    dot(c, X(n), Y(model.hist[n]), 4.5, '#fff'); txt(c, '0', L, H - 5, C.mute, 'center', 9.5); txt(c, t('120 pohon', '120 trees'), W - R, H - 5, C.mute, 'right', 9.5)
  }, [model, n, t])
  return (
    <Lab title={t('Gradient boosting: setiap pohon mempelajari sisa kesalahan', 'Gradient boosting: each tree learns the remaining error')} desc={t('Atas: data (abu-abu) dan prediksi gabungan (kuning). Bawah: residual saat ini dan pohon berikutnya (ungu) yang dilatih untuk memprediksi residual itu. Tekan Tambah pohon dan amati residual mengecil.', 'Top: the data (grey) and the combined prediction (yellow). Bottom: the current residuals and the next tree (purple), trained to predict those residuals. Press Add tree and watch the residuals shrink.')}>
      <div ref={box}><LabBody>
        <Stage canvasRef={ref} h={420} />
        <Side>
          <Slider label="Learning rate" value={lr} min={0.05} max={1} step={0.05} onChange={v => { setLr(v); setN(0); setPlaying(false) }} display={fx(lr, 2)} />
          <Slider label={t('Kedalaman setiap pohon', 'Depth of each tree')} value={depth} min={1} max={4} step={1} onChange={v => { setDepth(v); setN(0); setPlaying(false) }} />
          <Chips className="mb-3">
            <Btn primary onClick={() => setN(v => Math.min(120, v + 1))}>{t('+ Tambah pohon', '+ Add tree')}</Btn>
            <Btn onClick={() => { if (reducedMotion()) { setN(120); return } if (n >= 120) setN(0); setPlaying(p => !p) }}>{playing ? t('❚❚ Jeda', '❚❚ Pause') : t('▶ Putar', '▶ Play')}</Btn>
            <Btn onClick={() => { setN(0); setPlaying(false) }}>{t('Ulang', 'Reset')}</Btn>
          </Chips>
          <Readouts><Readout label={t('jumlah pohon', 'number of trees')} value={n} /><Readout label={t('MSE latih', 'training MSE')} value={fx(model.hist[n], 3)} /></Readouts>
          <Legend items={[[C.mint, t('MSE latih per pohon (log)', 'training MSE per tree (log)')], ['rgba(231,236,246,.5)', t('noise σ² = 0,25', 'noise σ² = 0.25')]]} />
          <div className="relative mb-3 h-[90px] rounded-[10px] border border-line bg-[#0d1422]"><canvas ref={ch.ref} className="absolute inset-0 h-full w-full" /></div>
          <Say>{n === 0 ? t('Tebakan awal hanya rata-rata target: garis datar. Residualnya besar dan berpola.', 'The initial guess is just the target mean: a flat line. The residuals are large and patterned.') : model.hist[n] < 0.25 ? t(<><Badge tone="warn">mulai menghafal</Badge> MSE latih di bawah noise 0,25: pohon-pohon baru mulai mengejar noise. Di dunia nyata, early stopping pada data validasi menghentikan ini.</>, <><Badge tone="warn">starting to memorize</Badge> Training MSE is below the 0.25 noise: new trees are starting to chase noise. In the real world, early stopping on validation data stops this.</>) : t(<>Pohon ke-{n} menutup sebagian residual. Dengan learning rate {fx(lr, 2)}, setiap pohon hanya mengoreksi {fx(lr * 100, 0)}% dari tebakannya.</>, <>Tree {n} closes part of the residual. With a learning rate of {fx(lr, 2)}, each tree only corrects {fx(lr * 100, 0)}% of its own prediction.</>)}</Say>
          <Hint>{t('Pohon regresi 1D dibangun ulang di browser untuk setiap langkah.', 'A 1D regression tree is rebuilt in the browser at every step.')}</Hint>
        </Side>
      </LabBody></div>
    </Lab>
  )
}

/* ---------------- Bobot daun & gain XGBoost ---------------- */
const PRICE = [300, 400, 500, 800]
/** Rumus bobot daun w* = −G/(H+λ) dan gain dengan λ dan γ, pada contoh 4 rumah. */
export function XgbLeafLab() {
  const t = useT()
  const [lam, setLam] = useState(1), [gam, setGam] = useState(0), [sel, setSel] = useState(3)
  const pred = 500, g = PRICE.map(y => pred - y), h = [1, 1, 1, 1]
  const sum = (a: number[]) => a.reduce((s, v) => s + v, 0)
  const splits = [1, 2, 3].map(k => {
    const GL = sum(g.slice(0, k)), HL = sum(h.slice(0, k)), GR = sum(g.slice(k)), HR = sum(h.slice(k))
    const gain = 0.5 * (GL ** 2 / (HL + lam) + GR ** 2 / (HR + lam) - (GL + GR) ** 2 / (HL + HR + lam)) - gam
    return { k, GL, HL, GR, HR, gain, wL: -GL / (HL + lam), wR: -GR / (HR + lam) }
  })
  const s = splits[sel - 1], best = splits.reduce((b, x) => (x.gain > b.gain ? x : b), splits[0])
  const maxGain = Math.max(...splits.map(x => x.gain + gam), 1)
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    const L = 20, R = 20, cw = (W - L - R) / 4, base = H * 0.62
    PRICE.forEach((y, i) => {
      const x = L + i * cw + cw / 2, left = i < s.k
      c.fillStyle = left ? 'rgba(122,162,255,.22)' : 'rgba(71,215,195,.22)'; c.fillRect(L + i * cw + 6, 16, cw - 12, H - 30)
      txt(c, t(`rumah ${i + 1}`, `house ${i + 1}`), x, 32, C.soft, 'center', 12, 600)
      txt(c, t(`harga ${y}`, `price ${y}`), x, 54, C.ink, 'center', 13)
      txt(c, `${cw > 150 ? 'g = ŷ − y = ' : 'g = '}${g[i] > 0 ? '+' : ''}${g[i]}`, x, 78, C.sun, 'center', 12, 500, '"JetBrains Mono",monospace')
      txt(c, 'h = 1', x, 98, C.mute, 'center', 11.5, 400, '"JetBrains Mono",monospace')
      const hgt = Math.abs(g[i]) * 0.25, up = g[i] < 0
      c.fillStyle = up ? C.mint : C.coral; c.fillRect(x - 12, up ? base - hgt : base, 24, hgt)
    })
    c.strokeStyle = C.axis; c.beginPath(); c.moveTo(L, base); c.lineTo(W - R, base); c.stroke()
    const xs = L + s.k * cw
    c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.setLineDash([6, 4]); c.beginPath(); c.moveTo(xs, 10); c.lineTo(xs, H - 10); c.stroke(); c.setLineDash([])
    pill(c, t(`w* kiri = ${fx(s.wL, 1)}`, `w* left = ${fx(s.wL, 1)}`), L + (s.k * cw) / 2, H - 24, C.blue); pill(c, t(`w* kanan = ${fx(s.wR, 1)}`, `w* right = ${fx(s.wR, 1)}`), xs + ((4 - s.k) * cw) / 2, H - 24, C.mint)
  }, [lam, sel, gam, t])
  return (
    <Lab title={t('Rumus XGBoost: bobot daun dan gain dengan λ dan γ', 'The XGBoost formulas: leaf weights and gain with λ and γ')} desc={t('Contoh 4 rumah dengan prediksi awal 500. Untuk MSE, gradien g = ŷ − y dan Hessian h = 1. Pilih letak split, lalu geser λ dan γ untuk melihat bobot daun ditarik ke nol dan split kecil dibatalkan.', 'The 4-house example with an initial prediction of 500. For MSE, the gradient g = ŷ − y and the Hessian h = 1. Pick where to split, then move λ and γ to see leaf weights pulled toward zero and small splits cancelled.')}>
      <LabBody>
        <Stage canvasRef={ref} h={300} />
        <Side>
          <Chips className="mb-3.5">{splits.map(x => <Btn key={x.k} small active={sel === x.k} onClick={() => setSel(x.k)}>{`{${[1, 2, 3, 4].slice(0, x.k).join(',')}} | {${[1, 2, 3, 4].slice(x.k).join(',')}}`}</Btn>)}</Chips>
          <Slider label="λ (reg_lambda)" value={lam} min={0} max={10} step={0.5} onChange={setLam} display={fx(lam, 1)} />
          <Slider label="γ (gamma)" value={gam} min={0} max={70000} step={1000} onChange={setGam} display={fx(gam, 0)} />
          <div className="mb-3 grid gap-1.5">
            {splits.map(x => (
              <div key={x.k} className="grid grid-cols-[70px_minmax(0,1fr)_86px] items-center gap-2 text-[13px]">
                <span className="font-mono text-soft">split {x.k}</span>
                <div className="h-3 overflow-hidden rounded bg-[#0d1422]"><i className="block h-full rounded" style={{ width: `${Math.max(0, x.gain) / maxGain * 100}%`, background: x === best && x.gain > 0 ? C.mint : C.blue }} /></div>
                <b className={`text-right font-mono font-medium ${x.gain > 0 ? 'text-ink' : 'text-coral'}`}>{fx(x.gain, 0)}</b>
              </div>
            ))}
          </div>
          <Readouts><Readout label={t('G kiri / H kiri', 'G left / H left')} value={`${s.GL} / ${s.HL}`} /><Readout label={t('G kanan / H kanan', 'G right / H right')} value={`${s.GR} / ${s.HR}`} /></Readouts>
          <Say>{s.gain > 0 ? t(<>Gain <b>{fx(s.gain, 0)}</b> positif: split ini dibuat.{s !== best && <> Tapi split {best.k} lebih baik.</>}</>, <>Gain <b>{fx(s.gain, 0)}</b> is positive: this split is made.{s !== best && <> But split {best.k} is better.</>}</>) : t(<><b className="text-coral">Gain negatif:</b> γ lebih besar dari manfaat split, jadi split dibatalkan. Inilah cara γ memangkas pohon.</>, <><b className="text-coral">Negative gain:</b> γ is larger than the split's benefit, so the split is cancelled. This is how γ prunes the tree.</>)} {t(<>Dengan λ = {fx(lam, 1)}, daun {`{1,2,3}`} di split 3 bernilai −300/(3 + λ) = {fx(-300 / (3 + lam), 1)}.</>, <>With λ = {fx(lam, 1)}, leaf {`{1,2,3}`} in split 3 has value −300/(3 + λ) = {fx(-300 / (3 + lam), 1)}.</>)}</Say>
          <Hint>{t('Latihan 3 di bawah meminta λ = 4: geser λ dan baca nilai w* kiri pada split 3.', 'Exercise 3 below asks for λ = 4: move λ and read the left w* in split 3.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}
