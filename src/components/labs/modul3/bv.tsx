import { useMemo, useState } from 'react'
import { useT } from '../../../lib/i18n'
import { useCanvas } from '../../../lib/canvas'
import { C, dot, pow10, txt } from '../../../lib/draw'
import { clamp, fx } from '../../../lib/format'
import { lstsq, mean, mse, solve } from '../../../lib/linalg'
import { rng } from '../../../lib/rng'
import { Badge, Btn, Chips, Hint, Lab, LabBody, Legend, Readout, Readouts, Say, Side, Slider, Stage, Toggle } from '../../ui/Lab'

const NOISE = 0.25
function sample(n: number, seed: number) {
  const r = rng(seed), x: number[] = [], y: number[] = []
  for (let i = 0; i < n; i++) { const v = r(); x.push(v); y.push(Math.sin(2 * Math.PI * v) + NOISE * r.n()) }
  return { x, y }
}
/** Fit polinomial derajat d pada t = 2x − 1 (domain diskalakan seperti numpy Polynomial.fit). */
function polyfit(x: number[], y: number[], d: number) {
  const A = x.map(v => { const t = 2 * v - 1; return Array.from({ length: d + 1 }, (_, k) => t ** k) })
  const c = lstsq(A, y)
  return (v: number) => { const t = 2 * v - 1; let s = 0, p = 1; for (const ck of c) { s += ck * p; p *= t } return s }
}
const VAL = sample(1000, 999)

/** Bias–variance: polinomial derajat 1–12 pada data sinus. */
export function BiasVarianceLab() {
  const t = useT()
  const [deg, setDeg] = useState(3), [n, setN] = useState(20), [seed, setSeed] = useState(2), [ghost, setGhost] = useState(false)
  const tr = useMemo(() => sample(n, seed), [n, seed])
  const curves = useMemo(() => Array.from({ length: 12 }, (_, i) => {
    const f = polyfit(tr.x, tr.y, i + 1)
    return { f, tr: mse(tr.x.map(f), tr.y), va: mse(VAL.x.map(f), VAL.y) }
  }), [tr])
  const ghosts = useMemo(() => (ghost ? Array.from({ length: 8 }, (_, k) => { const s = sample(n, 100 + k); return polyfit(s.x, s.y, deg) }) : []), [ghost, n, deg])
  const cur = curves[deg - 1]
  const best = curves.reduce((b, c, i) => (c.va < curves[b].va ? i : b), 0) + 1
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    const L = 34, R = 12, T = 12, B = 28, X = (v: number) => L + v * (W - L - R), Y = (v: number) => T + ((2.2 - v) / 4.4) * (H - T - B)
    for (const v of [-2, -1, 0, 1, 2]) { c.strokeStyle = v === 0 ? C.axis : C.grid; c.beginPath(); c.moveTo(L, Y(v)); c.lineTo(W - R, Y(v)); c.stroke(); txt(c, String(v), L - 6, Y(v), C.mute, 'right', 10.5) }
    for (const v of [0, 0.5, 1]) txt(c, fx(v, 1), X(v), H - 10, C.mute, 'center', 10.5)
    c.save(); c.beginPath(); c.rect(L, T, W - L - R, H - T - B); c.clip()
    const line = (f: (v: number) => number, col: string, w: number, dash?: number[]) => {
      c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash ?? []); c.beginPath()
      for (let i = 0; i <= 300; i++) { const v = i / 300, y = clamp(f(v), -50, 50); if (i) c.lineTo(X(v), Y(y)); else c.moveTo(X(v), Y(y)) }
      c.stroke(); c.setLineDash([])
    }
    line(v => Math.sin(2 * Math.PI * v), 'rgba(231,236,246,.35)', 1.5, [5, 5])
    ghosts.forEach(g => line(g, 'rgba(180,156,255,.35)', 1.4))
    line(cur.f, C.sun, 2.8)
    c.restore()
    tr.x.forEach((v, i) => dot(c, X(v), Y(tr.y[i]), 4, C.blue))
  }, [deg, tr, ghosts])
  const ch = useCanvas(({ ctx: c, W, H }) => {
    const L = 40, R = 10, T = 10, B = 24, lo = -2, hi = 3.2, X = (d: number) => L + ((d - 1) / 11) * (W - L - R), Y = (v: number) => T + ((hi - clamp(Math.log10(v), lo, hi)) / (hi - lo)) * (H - T - B)
    for (let d = -2; d <= 3; d++) { c.strokeStyle = C.grid; c.beginPath(); c.moveTo(L, Y(10 ** d)); c.lineTo(W - R, Y(10 ** d)); c.stroke(); txt(c, pow10(d), L - 5, Y(10 ** d), C.mute, 'right', 9.5) }
    for (let d = 1; d <= 12; d++) txt(c, String(d), X(d), H - 9, d === deg ? C.ink : C.mute, 'center', 10)
    c.setLineDash([4, 4]); c.strokeStyle = 'rgba(231,236,246,.4)'; c.beginPath(); c.moveTo(L, Y(NOISE ** 2)); c.lineTo(W - R, Y(NOISE ** 2)); c.stroke(); c.setLineDash([])
    for (const [k, col] of [['tr', C.blue], ['va', C.coral]] as const) {
      c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); curves.forEach((cv, i) => { if (i) c.lineTo(X(i + 1), Y(cv[k])); else c.moveTo(X(1), Y(cv[k])) }); c.stroke()
      curves.forEach((cv, i) => dot(c, X(i + 1), Y(cv[k]), i + 1 === deg ? 5 : 2.5, col))
    }
  }, [curves, deg])
  const gap = cur.va / cur.tr
  const diag = cur.tr > 0.15 ? ['underfit', 'warn'] : gap > 2 ? ['overfit', 'bad'] : ['pas', 'ok']
  return (
    <Lab title={t('Bias–variance: polinomial derajat 1–12', 'Bias–variance: polynomials of degree 1–12')} desc={t('Titik biru adalah data latih dari kurva sinus (garis putus-putus) ditambah noise σ = 0,25. Kurva kuning adalah model. Naikkan derajatnya, lalu nyalakan “8 sampel lain” untuk melihat variance: seberapa berbeda model kalau data latihnya diganti.', 'Blue dots are training data from a sine curve (dashed line) plus noise σ = 0.25. The yellow curve is the model. Raise the degree, then turn on “8 other samples” to see variance: how different the model is when the training data changes.')}>
      <LabBody>
        <div className="flex flex-col border-b border-line lg:border-b-0 lg:border-r">
          <Stage canvasRef={ref} h={300} className="border-0 lg:border-r-0" />
          <div className="relative h-[150px] border-t border-line"><canvas ref={ch.ref} className="absolute inset-0 h-full w-full" /></div>
          <div className="px-4 pb-2.5"><Legend items={[[C.blue, t('MSE latih', 'train MSE')], [C.coral, t('MSE validasi (1.000 titik)', 'validation MSE (1,000 points)')], ['rgba(231,236,246,.5)', t('batas noise 0,0625', 'noise floor 0.0625')]]} /></div>
        </div>
        <Side>
          <Slider label={t('Derajat polinomial', 'Polynomial degree')} value={deg} min={1} max={12} step={1} onChange={setDeg} />
          <Slider label={t('Jumlah data latih', 'Training set size')} value={n} min={12} max={200} step={4} onChange={setN} />
          <Toggle checked={ghost} onChange={setGhost}>{t('Tampilkan 8 sampel lain (variance)', 'Show 8 other samples (variance)')}</Toggle>
          <Chips className="mb-3"><Btn small onClick={() => setSeed(s => s + 1)}>{t('Ambil data latih baru', 'Draw new training data')}</Btn><Btn small onClick={() => { setDeg(3); setN(20); setSeed(2) }}>{t('Kembali ke awal', 'Reset')}</Btn></Chips>
          <Readouts>
            <Readout label={t('MSE latih', 'train MSE')} value={fx(cur.tr, 3)} />
            <Readout label={t('MSE validasi', 'validation MSE')} value={cur.va > 1000 ? fx(cur.va, 0) : fx(cur.va, 3)} />
          </Readouts>
          <div className="mb-3 flex items-center gap-2 text-sm text-soft">Diagnosis: <Badge tone={diag[1] as 'ok' | 'warn' | 'bad'}>{diag[0] === 'pas' ? t('pas', 'just right') : diag[0]}</Badge> <span className="text-mute">· {t('validasi terbaik di derajat', 'best validation at degree')} {best}</span></div>
          <Say>{diag[0] === 'underfit' ? t(<>Kurva terlalu kaku untuk gelombang sinus: error latih dan validasi <b>sama-sama tinggi</b>.</>, <>The curve is too rigid for the sine wave: training and validation error are <b>both high</b>.</>) : diag[0] === 'overfit' ? t(<>Error latih <b>{cur.tr < 0.0625 ? 'di bawah batas noise' : 'rendah'}</b>, tapi error validasi {fx(gap, 0)}× lebih besar. Model mulai menghafal noise. Coba tambah data latih.</>, <>Training error is <b>{cur.tr < 0.0625 ? 'below the noise floor' : 'low'}</b>, but validation error is {fx(gap, 0)}× larger. The model has started memorizing noise. Try adding training data.</>) : t(<>Error validasi dekat batas noise 0,0625: model menangkap pola tanpa menghafal noise.</>, <>Validation error is close to the 0.0625 noise floor: the model captures the pattern without memorizing noise.</>)}</Say>
          <Hint>{t('Dihitung di browser dengan least squares. Datanya dibuat ulang di sini, jadi angkanya sedikit berbeda dari tabel eksperimen di teks, tapi polanya sama.', 'Computed in the browser with least squares. The data is regenerated here, so the numbers differ slightly from the experiment table in the text, but the pattern is the same.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}

/* ---------------- Regularisasi ---------------- */
const W_TRUE = [3, -2, 1.5, 0, 0, 0, 0, 0, 0, 0]
type Kind = 'ols' | 'ridge' | 'lasso'
function standardize(X: number[][]) {
  const d = X[0].length, mu = Array.from({ length: d }, (_, j) => mean(X.map(r => r[j])))
  const sd = mu.map((m, j) => Math.sqrt(mean(X.map(r => (r[j] - m) ** 2))) || 1)
  return { mu, sd, Z: X.map(r => r.map((v, j) => (v - mu[j]) / sd[j])) }
}
/** Fit pada data terstandardisasi + intercept. Objective mengikuti scikit-learn. */
function fitReg(X: number[][], y: number[], kind: Kind, alpha: number, warm?: number[]) {
  const { mu, sd, Z } = standardize(X), ym = mean(y), yc = y.map(v => v - ym), n = Z.length, d = Z[0].length
  let w: number[]
  if (kind === 'lasso') {
    w = warm ? [...warm] : Array(d).fill(0)
    const r = yc.map((v, i) => v - Z[i].reduce((s, z, j) => s + z * w[j], 0))
    for (let it = 0; it < 300; it++) {
      let maxd = 0
      for (let j = 0; j < d; j++) {
        let rho = 0, zz = 0
        for (let i = 0; i < n; i++) { rho += Z[i][j] * (r[i] + Z[i][j] * w[j]); zz += Z[i][j] ** 2 }
        rho /= n; zz /= n
        const nw = Math.sign(rho) * Math.max(0, Math.abs(rho) - alpha) / zz
        const dw = nw - w[j]
        if (dw) { for (let i = 0; i < n; i++) r[i] -= Z[i][j] * dw; w[j] = nw; maxd = Math.max(maxd, Math.abs(dw)) }
      }
      if (maxd < 1e-7) break
    }
  } else {
    const a = kind === 'ridge' ? alpha : 1e-9
    const A = Array.from({ length: d }, (_, p) => Array.from({ length: d }, (_, q) => Z.reduce((s, z) => s + z[p] * z[q], 0) + (p === q ? a : 0)))
    w = solve(A, Array.from({ length: d }, (_, p) => Z.reduce((s, z, i) => s + z[p] * yc[i], 0)))
  }
  const predict = (Xn: number[][]) => Xn.map(r => ym + r.reduce((s, v, j) => s + ((v - mu[j]) / sd[j]) * w[j], 0))
  return { w, predict }
}
function cvMse(X: number[][], y: number[], kind: Kind, alpha: number) {
  const n = X.length, k = 5, sz = n / k; let tot = 0
  for (let f = 0; f < k; f++) {
    const te = (i: number) => i >= f * sz && i < (f + 1) * sz
    const Xtr = X.filter((_, i) => !te(i)), ytr = y.filter((_, i) => !te(i)), Xte = X.filter((_, i) => te(i)), yte = y.filter((_, i) => te(i))
    tot += mse(fitReg(Xtr, ytr, kind, alpha).predict(Xte), yte)
  }
  return tot / k
}

/** Ridge lawan Lasso: jalur koefisien dan MSE cross-validation terhadap α. */
export function RegularizationLab() {
  const t = useT()
  const data = useMemo(() => {
    const r = rng(1), X = Array.from({ length: 40 }, () => Array.from({ length: 10 }, () => r.n()))
    return { X, y: X.map(row => row.reduce((s, v, j) => s + v * W_TRUE[j], 0) + r.n()) }
  }, [])
  const [kind, setKind] = useState<Kind>('lasso')
  const range = kind === 'ridge' ? [-1, 2.5] : [-3, 0.4]
  const [la, setLa] = useState(Math.log10(0.2))
  const alpha = 10 ** la
  const grid = useMemo(() => {
    if (kind === 'ols') return null
    const pts: { la: number; w: number[]; cv: number }[] = []
    let warm: number[] | undefined
    for (let i = 0; i <= 40; i++) {
      const l = range[0] + ((range[1] - range[0]) * i) / 40, a = 10 ** l
      const f = fitReg(data.X, data.y, kind, a, warm); warm = kind === 'lasso' ? f.w : undefined
      pts.push({ la: l, w: f.w, cv: cvMse(data.X, data.y, kind, a) })
    }
    return pts
  }, [kind, data])
  const cur = useMemo(() => fitReg(data.X, data.y, kind, alpha), [kind, alpha, data])
  const cv = useMemo(() => cvMse(data.X, data.y, kind, alpha), [kind, alpha, data])
  const cvOls = useMemo(() => cvMse(data.X, data.y, 'ols', 0), [data])
  const zeros = cur.w.slice(3).filter(v => Math.abs(v) < 1e-9).length
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    // batang koefisien
    const L = 30, R = 12, T = 18, Hb = H * 0.5, bw = (W - L - R) / 10, Y = (v: number) => T + ((3.4 - v) / 6) * (Hb - T)
    c.strokeStyle = C.axis; c.beginPath(); c.moveTo(L, Y(0)); c.lineTo(W - R, Y(0)); c.stroke()
    txt(c, t('bobot (skala terstandardisasi)', 'weights (standardized scale)'), L, 8, C.soft, 'left', 11, 600)
    cur.w.forEach((v, j) => {
      const x = L + j * bw + bw * 0.18, w = bw * 0.64, useful = j < 3
      c.fillStyle = useful ? C.mint : Math.abs(v) < 1e-9 ? 'rgba(154,168,194,.2)' : C.coral
      const y0 = Y(0), y1 = Y(v); c.fillRect(x, Math.min(y0, y1), w, Math.max(1.5, Math.abs(y1 - y0)))
      if (useful) { c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(x - 3, Y(W_TRUE[j])); c.lineTo(x + w + 3, Y(W_TRUE[j])); c.stroke(); c.setLineDash([]) }
      txt(c, `x${j + 1}`, x + w / 2, Hb + 4, useful ? C.mint : C.mute, 'center', 10)
    })
    if (!grid) { txt(c, t('Pilih Ridge atau Lasso untuk melihat jalur koefisien', 'Choose Ridge or Lasso to see the coefficient path'), W / 2, H * 0.78, C.mute, 'center', 12); return }
    // jalur koefisien
    const T2 = Hb + 26, B2 = 22, X2 = (l: number) => L + ((l - range[0]) / (range[1] - range[0])) * (W - L - R), Y2 = (v: number) => T2 + ((3.4 - v) / 6) * (H - T2 - B2)
    txt(c, t('jalur koefisien terhadap α (skala log)', 'coefficient path versus α (log scale)'), L, T2 - 8, C.soft, 'left', 11, 600)
    c.strokeStyle = C.axis; c.beginPath(); c.moveTo(L, Y2(0)); c.lineTo(W - R, Y2(0)); c.stroke()
    for (let j = 9; j >= 0; j--) {
      c.strokeStyle = j < 3 ? C.mint : 'rgba(255,123,123,.65)'; c.lineWidth = j < 3 ? 2 : 1.3; c.beginPath()
      grid.forEach((p, i) => { if (i) c.lineTo(X2(p.la), Y2(p.w[j])); else c.moveTo(X2(p.la), Y2(p.w[j])) }); c.stroke()
    }
    for (let l = Math.ceil(range[0]); l <= range[1]; l++) txt(c, pow10(l), X2(l), H - 8, C.mute, 'center', 10)
    c.strokeStyle = C.sun; c.lineWidth = 1.5; c.beginPath(); c.moveTo(X2(la), T2); c.lineTo(X2(la), H - B2); c.stroke()
  }, [cur, grid, la, kind, t])
  const bestCv = grid ? grid.reduce((b, p) => (p.cv < b.cv ? p : b), grid[0]) : null
  return (
    <Lab title={t('Ridge lawan Lasso: 10 fitur, hanya 3 yang berguna', 'Ridge versus Lasso: 10 features, only 3 useful')} desc={t('Data: 40 baris, 10 fitur. Aturan aslinya hanya memakai x1–x3 (bobot 3, −2, 1,5; garis putus-putus putih), sisanya noise. Geser α dan lihat bobot fitur noise (koral) mengecil di Ridge atau menjadi tepat nol di Lasso.', 'Data: 40 rows, 10 features. The true rule only uses x1–x3 (weights 3, −2, 1.5; white dashed lines), the rest are noise. Move α and watch the noise feature weights (coral) shrink with Ridge or become exactly zero with Lasso.')}>
      <LabBody>
        <Stage canvasRef={ref} h={430} />
        <Side>
          <Chips className="mb-3.5">
            {(['ols', 'ridge', 'lasso'] as Kind[]).map(k => <Btn key={k} small active={kind === k} onClick={() => { setKind(k); setLa(k === 'ridge' ? Math.log10(2) : Math.log10(0.2)) }}>{{ ols: t('Linear biasa', 'Plain linear'), ridge: 'Ridge (L2)', lasso: 'Lasso (L1)' }[k]}</Btn>)}
          </Chips>
          {kind !== 'ols' && <Slider label={t('Kekuatan denda α', 'Penalty strength α')} value={la} min={range[0]} max={range[1]} step={0.02} onChange={setLa} display={alpha >= 1 ? fx(alpha, 1) : fx(alpha, 3)} />}
          <Readouts>
            <Readout label={t('MSE cross-validation (5-fold)', 'cross-validation MSE (5-fold)')} value={fx(cv, 2)} sub={t(`linear biasa: ${fx(cvOls, 2)}`, `plain linear: ${fx(cvOls, 2)}`)} />
            <Readout label={t('bobot noise tepat nol', 'noise weights exactly zero')} value={t(`${zeros} dari 7`, `${zeros} of 7`)} />
          </Readouts>
          {bestCv && <Say>{t('α terbaik menurut cross-validation ≈', 'Best α by cross-validation ≈')} <b>{fx(10 ** bestCv.la, bestCv.la < 0 ? 3 : 1)}</b> (MSE {fx(bestCv.cv, 2)}). {kind === 'lasso' ? t('Lasso membuang fitur noise sepenuhnya. Naikkan α terus, dan fitur berguna pun ikut dibuang: underfit.', 'Lasso drops the noise features completely. Keep raising α and the useful features get dropped too: underfitting.') : t('Ridge mengecilkan semua bobot, tapi tidak pernah tepat nol. α yang terlalu besar membuat semuanya kecil: underfit.', 'Ridge shrinks every weight, but never to exactly zero. An α that is too large makes everything small: underfitting.')} {cv > cvOls ? <b className="text-coral">{t('Di α ini, regularisasi justru memperburuk.', 'At this α, regularization actually makes things worse.')}</b> : null}</Say>}
          {!bestCv && <Say>{t('Tanpa denda: setiap fitur noise mendapat bobot kecil yang tidak nol, karena model mencoba memanfaatkan kebetulan di data latih.', 'No penalty: every noise feature gets a small non-zero weight, because the model tries to exploit coincidences in the training data.')}</Say>}
          <Hint>{t('Dihitung di browser: Ridge dengan solusi tertutup, Lasso dengan coordinate descent, fitur distandardisasi di dalam setiap fold. Datanya dibuat ulang di sini, jadi angkanya sedikit berbeda dari tabel di teks.', 'Computed in the browser: Ridge with the closed-form solution, Lasso with coordinate descent, features standardized inside each fold. The data is regenerated here, so the numbers differ slightly from the table in the text.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}
