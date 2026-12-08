import { useMemo, useRef, useState } from 'react'
import { useT } from '../../lib/i18n'
import { useCanvas, useRaf, useVisible } from '../../lib/canvas'
import { C, pill, pow10, txt } from '../../lib/draw'
import { clamp, fx, fxt, reducedMotion } from '../../lib/format'
import { rng } from '../../lib/rng'
import { Badge, Btn, Hint, Lab, Readout, Say, Slider, Toggle } from '../ui/Lab'

const KC = [C.blue, C.mint, C.sun, C.violet]

/** Linear regression dari nol, dilatih epoch demi epoch di browser. */
export function LinRegLab() {
  const t = useT()
  const D = useMemo(() => {
    const r = rng(42), N = 200, luas: number[] = [], kamar: number[] = [], harga: number[] = []
    for (let i = 0; i < N; i++) { const l = 30 + 120 * r(), k = 1 + Math.floor(4 * r()); luas.push(l); kamar.push(k); harga.push(6 * l + 40 * k + 150 + 30 * r.n()) }
    const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / N
    const mu = [mean(luas), mean(kamar)], sg = [Math.sqrt(mean(luas.map(v => (v - mu[0]) ** 2))), Math.sqrt(mean(kamar.map(v => (v - mu[1]) ** 2)))]
    // least squares lewat persamaan normal 3×3 sebagai pembanding
    const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], bv = [0, 0, 0]
    for (let i = 0; i < N; i++) { const x = [luas[i], kamar[i], 1]; for (let p = 0; p < 3; p++) { bv[p] += x[p] * harga[i]; for (let q = 0; q < 3; q++) A[p][q] += x[p] * x[q] } }
    const M = A.map((row, i) => [...row, bv[i]])
    for (let c = 0; c < 3; c++) { let p = c; for (let r2 = c + 1; r2 < 3; r2++) if (Math.abs(M[r2][c]) > Math.abs(M[p][c])) p = r2; [M[c], M[p]] = [M[p], M[c]]; for (let r2 = 0; r2 < 3; r2++) if (r2 !== c) { const f = M[r2][c] / M[c][c]; for (let k = c; k < 4; k++) M[r2][k] -= f * M[c][k] } }
    const ls = M.map((row, i) => row[3] / row[i])
    const mseOpt = mean(harga.map((h, i) => (ls[0] * luas[i] + ls[1] * kamar[i] + ls[2] - h) ** 2))
    return { N, luas, kamar, harga, mu, sg, ls, mseOpt }
  }, [])
  const [llr, setLlr] = useState(-1), [std, setStd] = useState(true)
  const [ep, setEp] = useState(0), [playing, setPlaying] = useState(false)
  const st = useRef({ w: [0, 0], b: 0, hist: [] as number[] })
  const lr = Math.pow(10, llr)
  const feat = (i: number) => (std ? [(D.luas[i] - D.mu[0]) / D.sg[0], (D.kamar[i] - D.mu[1]) / D.sg[1]] : [D.luas[i], D.kamar[i]])
  const orig = () => { const { w, b } = st.current; if (!std) return [w[0], w[1], b]; const a = w[0] / D.sg[0], c = w[1] / D.sg[1]; return [a, c, b - a * D.mu[0] - c * D.mu[1]] }
  function epoch() {
    const s = st.current; let g0 = 0, g1 = 0, gb = 0, L = 0
    for (let i = 0; i < D.N; i++) { const x = feat(i), e = s.w[0] * x[0] + s.w[1] * x[1] + s.b - D.harga[i]; L += e * e; g0 += e * x[0]; g1 += e * x[1]; gb += e }
    s.hist.push(L / D.N); s.w = [s.w[0] - (lr * 2 * g0) / D.N, s.w[1] - (lr * 2 * g1) / D.N]; s.b -= (lr * 2 * gb) / D.N
  }
  function reset() { setPlaying(false); st.current = { w: [0, 0], b: 0, hist: [] }; setEp(0) }
  const last = st.current.hist[st.current.hist.length - 1]
  const [a, k, bb] = orig()
  const bad = ![a, k, bb].every(Number.isFinite) || Math.abs(a) > 1e6 || (ep > 0 && !(last < 1e12))
  const sa = useCanvas(({ ctx: c, W, H }) => {
    const L = 44, R = 12, T = 26, B = 40
    const X = (l: number) => L + ((l - 25) / 130) * (W - L - R), Y = (h: number) => T + ((1350 - h) / 1150) * (H - T - B)
    for (const h of [400, 800, 1200]) { c.strokeStyle = C.grid; c.beginPath(); c.moveTo(L, Y(h)); c.lineTo(W - R, Y(h)); c.stroke(); txt(c, String(h), L - 6, Y(h), C.mute, 'right', 10.5) }
    for (let l = 30; l <= 150; l += 30) txt(c, String(l), X(l), H - B + 14, C.mute, 'center', 10.5)
    txt(c, t('luas (m²)', 'area (m²)'), W - R, H - 8, C.soft, 'right', 11, 600); txt(c, t('harga (juta)', 'price (million)'), L - 6, T - 14, C.soft, 'left', 11, 600)
    c.globalAlpha = 0.55
    for (let i = 0; i < D.N; i++) { c.fillStyle = KC[D.kamar[i] - 1]; c.beginPath(); c.arc(X(D.luas[i]), Y(D.harga[i]), 2.8, 0, 7); c.fill() }
    c.globalAlpha = 1
    if (!bad && ep > 0) {
      c.save(); c.beginPath(); c.rect(L, T, W - L - R, H - T - B); c.clip()
      for (let q = 1; q <= 4; q++) { c.strokeStyle = KC[q - 1]; c.lineWidth = 2.2; c.beginPath(); c.moveTo(X(25), Y(a * 25 + k * q + bb)); c.lineTo(X(155), Y(a * 155 + k * q + bb)); c.stroke() }
      c.restore()
    }
    let lx = W - R
    for (let q = 4; q >= 1; q--) { const s = `● ${q}`; c.font = '600 10.5px "Inter Variable",sans-serif'; lx -= c.measureText(s).width; txt(c, s, lx, T - 14, KC[q - 1], 'left', 10.5, 600); lx -= 8 }
    txt(c, t('kamar', 'bedrooms'), lx - 2, T - 14, C.mute, 'right', 10.5)
  }, [ep, std, llr])
  const sb = useCanvas(({ ctx: c, W, H }) => {
    const L = 44, R = 12, T = 26, B = 40, hist = st.current.hist
    const vals = hist.map(v => (Number.isFinite(v) ? Math.log10(Math.max(v, 1)) : NaN)), fin = vals.filter(Number.isFinite)
    const hi = Math.max(6, Math.ceil(Math.max(...fin, 0))), lo = Math.min(2, Math.floor(Math.min(...fin, 3)))
    const X = (i: number) => L + (i / 200) * (W - L - R), Y = (v: number) => T + ((hi - clamp(v, lo, hi)) / (hi - lo)) * (H - T - B)
    const step = hi - lo > 12 ? 4 : hi - lo > 6 ? 2 : 1
    for (let d = lo; d <= hi; d += step) { c.strokeStyle = C.grid; c.beginPath(); c.moveTo(L, Y(d)); c.lineTo(W - R, Y(d)); c.stroke(); txt(c, pow10(d), L - 6, Y(d), C.mute, 'right', 10.5) }
    for (let e = 0; e <= 200; e += 50) txt(c, String(e), X(e), H - B + 14, C.mute, 'center', 10.5)
    txt(c, 'epoch', W - R, H - 8, C.soft, 'right', 11, 600); txt(c, 'MSE (log)', L - 6, T - 14, C.soft, 'left', 11, 600)
    const lo2 = Math.log10(D.mseOpt)
    c.setLineDash([4, 4]); c.strokeStyle = 'rgba(71,215,195,.6)'; c.beginPath(); c.moveTo(L, Y(lo2)); c.lineTo(W - R, Y(lo2)); c.stroke(); c.setLineDash([])
    txt(c, t(`batas noise ≈ ${fx(D.mseOpt, 0)}`, `noise floor ≈ ${fx(D.mseOpt, 0)}`), W - R, Y(lo2) - 9, C.mint, 'right', 10.5)
    c.strokeStyle = C.sun; c.lineWidth = 2.2; c.beginPath(); let on = false
    vals.forEach((v, i) => { if (!Number.isFinite(v)) { on = false; return } if (on) c.lineTo(X(i), Y(v)); else c.moveTo(X(i), Y(v)); on = true }); c.stroke()
    if (hist.length && !(Number.isFinite(hist[hist.length - 1]) && hist[hist.length - 1] < 1e12)) pill(c, t('loss meledak', 'loss exploded'), X(Math.min(hist.length, 170)), T + 14, C.coral)
  }, [ep, std, llr])
  const box = useRef<HTMLDivElement>(null), vis = useVisible(box)
  const lt = useRef(0)
  useRaf((_, tm) => {
    if (tm - lt.current < 30) return
    lt.current = tm
    for (let j = 0; j < 2 && st.current.hist.length < 200; j++) epoch()
    const n = st.current.hist.length; setEp(n); if (n >= 200) setPlaying(false)
  }, playing && vis)
  const play = () => {
    if (playing) { setPlaying(false); return }
    if (ep >= 200) { st.current = { w: [0, 0], b: 0, hist: [] }; setEp(0) }
    if (reducedMotion()) { while (st.current.hist.length < 200) epoch(); setEp(200); return }
    setPlaying(true)
  }
  const tone = !ep ? 'ok' : bad ? 'bad' : last < D.mseOpt * 1.01 ? 'ok' : 'warn'
  const label = !ep ? t('siap', 'ready') : bad ? t('meledak', 'exploded') : last < D.mseOpt * 1.01 ? t('mendekati optimum', 'near optimum') : t('belum konvergen', 'not converged')
  let say = t('Tekan “Latih”, lalu amati garis prediksi dan kurva MSE.', 'Press “Train”, then watch the prediction lines and the MSE curve.')
  if (ep >= 200) {
    if (bad) say = std ? t('Learning rate terlalu besar bahkan untuk fitur yang sudah distandardisasi. Turunkan.', 'The learning rate is too large even for standardized features. Lower it.') : t('Tanpa standardisasi, nilai luas yang mencapai 150 membuat gradien sangat besar, sehingga η ini melompat terlalu jauh. Coba turunkan η sampai sekitar 10⁻⁴.', 'Without standardization, areas up to 150 make the gradient huge, so this η jumps too far. Try lowering η to around 10⁻⁴.')
    else if (last < D.mseOpt * 1.01) say = t(`Bobot hampir sama dengan solusi least squares (${fx(D.ls[0], 2)}, ${fx(D.ls[1], 2)}, ${fx(D.ls[2], 2)}). MSE berhenti di batas noise, bukan di 0.`, `The weights almost match the least squares solution (${fx(D.ls[0], 2)}, ${fx(D.ls[1], 2)}, ${fx(D.ls[2], 2)}). The MSE stops at the noise floor, not at 0.`)
    else say = std ? t('Masih turun. Learning rate terlalu kecil: butuh lebih banyak epoch.', 'Still falling. The learning rate is too small: it needs more epochs.') : t('Stabil, tapi bias dan bobot kamar belum ketemu dalam 200 epoch, karena η harus sangat kecil agar bobot luas tidak meledak. Inilah alasan standardisasi: semua fitur bisa belajar dengan kecepatan yang mirip.', 'Stable, but the bias and bedroom weight are not found within 200 epochs, because η must be tiny to stop the area weight from exploding. This is why we standardize: all features can learn at a similar speed.')
  }
  const show = (v: number) => (bad ? t('meledak', 'exploded') : ep ? fx(v, 2) : '–')
  return (
    <Lab title={t('Lihat model belajar, epoch demi epoch', 'Watch the model learn, epoch by epoch')} desc={t('Versi animasi dari kode di bawah. Kiri: data dan garis prediksi untuk rumah 1–4 kamar. Kanan: MSE per epoch. Matikan standardisasi dengan η = 0,1 untuk melihat training meledak, lalu cari learning rate yang membuatnya stabil lagi (tantangan nomor 1).', 'An animated version of the code below. Left: the data and prediction lines for 1–4 bedroom houses. Right: MSE per epoch. Turn off standardization with η = 0.1 to watch training explode, then find a learning rate that makes it stable again (challenge 1).')}>
      <div ref={box}>
        <div className="grid grid-cols-1 md:grid-cols-2">
          <div className="relative min-h-[280px] border-b border-line md:border-r"><canvas ref={sa.ref} className="absolute inset-0 h-full w-full" /></div>
          <div className="relative min-h-[280px] border-b border-line"><canvas ref={sb.ref} className="absolute inset-0 h-full w-full" /></div>
        </div>
        <div className="p-5">
          <div className="mb-3 grid grid-cols-3 gap-2">
            <Readout label={t('bobot luas', 'area weight')} value={show(a)} sub={t('asli 6', 'true 6')} /><Readout label={t('bobot kamar', 'bedroom weight')} value={show(k)} sub={t('asli 40', 'true 40')} /><Readout label="bias" value={show(bb)} sub={t('asli 150', 'true 150')} />
          </div>
          <div className="grid items-end gap-x-5 sm:grid-cols-2">
            <Slider label="Learning rate η" value={llr} min={-6} max={0} step={0.1} onChange={v => { setLlr(v); reset() }} display={lr >= 0.01 ? fxt(lr, 3) : t(lr.toExponential(1).replace('.', ','), lr.toExponential(1))} />
            <Toggle checked={std} onChange={v => { setStd(v); reset() }}>{t('Standardisasi fitur', 'Standardize features')}</Toggle>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Btn primary onClick={play}>{playing ? t('❚❚ Jeda', '❚❚ Pause') : ep >= 200 ? t('▶ Latih ulang', '▶ Train again') : ep ? t('▶ Lanjutkan', '▶ Continue') : t('▶ Latih 200 epoch', '▶ Train 200 epochs')}</Btn>
            <Btn onClick={reset}>{t('Ulang', 'Reset')}</Btn><Badge tone={tone}>{label}</Badge>
            {ep > 0 && <span className="text-[13.5px] text-soft">epoch {ep} · MSE {bad ? '—' : fx(last, 1)}</span>}
          </div>
          <Say className="mt-3">{say}</Say>
          <Hint>{t('Data dibuat di browser dengan aturan yang sama, sehingga angkanya sedikit berbeda dari output Python di bawah. Skala learning rate logaritmik: 10⁻⁶ sampai 1.', 'The data is generated in the browser with the same rule, so the numbers differ slightly from the Python output below. The learning rate scale is logarithmic: 10⁻⁶ to 1.')}</Hint>
        </div>
      </div>
    </Lab>
  )
}
