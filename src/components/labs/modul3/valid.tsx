import { useMemo, useState } from 'react'
import { useT } from '../../../lib/i18n'
import { useCanvas } from '../../../lib/canvas'
import { C, txt } from '../../../lib/draw'
import { fx } from '../../../lib/format'
import { rng } from '../../../lib/rng'
import { Badge, Btn, Chips, Hint, Lab, LabBody, Legend, Readout, Readouts, Say, Side, Slider, Stage } from '../../ui/Lab'

/* 40 sampel berurutan waktu, 8 pelanggan (A–H) × 5 transaksi, 4 fraud. */
const N = 40
const GROUP = Array.from({ length: N }, (_, i) => Math.floor(i / 5))
const FRAUD = new Set([3, 17, 22, 36])
type Scheme = 'kfold' | 'strat' | 'group' | 'time'

function folds(s: Scheme, k: number): { tr: number[]; va: number[] }[] {
  const idx = [...Array(N).keys()]
  if (s === 'time') {
    const sz = Math.floor(N / (k + 1))
    return Array.from({ length: k }, (_, f) => ({ tr: idx.slice(0, sz * (f + 1)), va: idx.slice(sz * (f + 1), sz * (f + 2)) }))
  }
  let assign: number[]
  if (s === 'group') {
    const g = [...Array(8).keys()], r = rng(5); for (let i = 7; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [g[i], g[j]] = [g[j], g[i]] }
    const gf = new Map(g.map((G, i) => [G, i % k])); assign = idx.map(i => gf.get(GROUP[i])!)
  } else {
    const r = rng(11), perm = [...idx]; for (let i = N - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]] }
    assign = Array(N).fill(0)
    if (s === 'strat') {
      const pos = perm.filter(i => FRAUD.has(i)), neg = perm.filter(i => !FRAUD.has(i))
      pos.forEach((i, j) => (assign[i] = j % k)); neg.forEach((i, j) => (assign[i] = (j + pos.length) % k))
    } else {
      // KFold acak biasa: bagi urutan acak menjadi k potong berurutan
      perm.forEach((i, j) => (assign[i] = Math.min(k - 1, Math.floor((j * k) / N))))
    }
  }
  return Array.from({ length: k }, (_, f) => ({ tr: idx.filter(i => assign[i] !== f), va: idx.filter(i => assign[i] === f) }))
}

/** Visualisasi K-Fold, Stratified, Group, dan TimeSeriesSplit. */
export function KFoldLab() {
  const t = useT()
  const [s, setS] = useState<Scheme>('kfold'), [k, setK] = useState(4)
  const F = useMemo(() => folds(s, k), [s, k])
  const stats = F.map(f => ({
    pos: f.va.filter(i => FRAUD.has(i)).length,
    leakG: [...new Set(f.va.map(i => GROUP[i]))].filter(g => f.tr.some(i => GROUP[i] === g)).length,
    future: f.tr.some(i => f.va.some(j => i > j)),
  }))
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    const L = 54, R = 12, cw = (W - L - R) / N, top = 34, rh = Math.min(34, (H - top - 30) / k)
    for (let g = 0; g < 8; g++) { const x = L + g * 5 * cw; c.fillStyle = g % 2 ? 'rgba(122,162,255,.06)' : 'rgba(122,162,255,.12)'; c.fillRect(x, 8, 5 * cw, 18); txt(c, (cw * 5 > 70 ? t('pelanggan ', 'customer ') : '') + 'ABCDEFGH'[g], x + 2.5 * cw, 17, C.soft, 'center', Math.min(11, cw * 1.6)) }
    F.forEach((f, r) => {
      const y = top + r * rh
      txt(c, `fold ${r + 1}`, L - 8, y + rh / 2, C.soft, 'right', 11)
      for (let i = 0; i < N; i++) {
        const role = f.va.includes(i) ? 'va' : f.tr.includes(i) ? 'tr' : 'no'
        c.fillStyle = role === 'va' ? C.sun : role === 'tr' ? 'rgba(122,162,255,.55)' : 'rgba(154,168,194,.1)'
        c.fillRect(L + i * cw + 1, y + 3, cw - 2, rh - 6)
        if (FRAUD.has(i)) { c.fillStyle = role === 'va' ? '#5a1620' : C.coral; c.beginPath(); c.arc(L + i * cw + cw / 2, y + rh / 2, Math.min(4, cw / 3), 0, 7); c.fill() }
      }
    })
    txt(c, t('waktu →', 'time →'), W - R, H - 10, C.mute, 'right', 11)
  }, [F, k, t])
  const allPos = stats.every(x => x.pos > 0), anyLeakG = stats.some(x => x.leakG > 0), anyFuture = stats.some(x => x.future)
  const NOTE: Record<Scheme, string> = {
    kfold: t('Data diacak lalu dipotong. Perhatikan kolom fraud: ada fold validasi tanpa fraud sama sekali, dan transaksi pelanggan yang sama muncul di latih dan validasi.', 'The data is shuffled, then cut. Look at the fraud columns: some validation folds have no fraud at all, and the same customer\'s transactions show up in both training and validation.'),
    strat: t('Proporsi fraud dibagi rata ke setiap fold. Wajib untuk data tidak seimbang.', 'The fraud share is spread evenly across every fold. Essential for imbalanced data.'),
    group: t('Semua transaksi satu pelanggan berada di fold yang sama, jadi model tidak bisa “mengenali” pelanggan dari data latih.', 'All of a customer\'s transactions are in the same fold, so the model cannot “recognize” customers from the training data.'),
    time: t('Data latih selalu dari masa sebelum data validasi, dan jendelanya membesar. Wajib untuk data berurutan waktu.', 'Training data always comes from before the validation data, and the window grows. Essential for time-ordered data.'),
  }
  return (
    <Lab title={t('Empat cara membagi data untuk cross-validation', 'Four ways to split data for cross-validation')} desc={t('40 transaksi berurutan waktu dari 8 pelanggan (5 transaksi per pelanggan), 4 di antaranya fraud (titik merah). Biru = data latih, kuning = data validasi, abu-abu = tidak dipakai.', '40 time-ordered transactions from 8 customers (5 transactions each), 4 of them fraud (red dots). Blue = training data, yellow = validation data, grey = unused.')}>
      <LabBody>
        <Stage canvasRef={ref} h={Math.max(220, 64 + k * 34)} />
        <Side>
          <Chips className="mb-3.5">
            {([['kfold', t('K-Fold acak', 'Random K-Fold')], ['strat', 'Stratified'], ['group', 'Group'], ['time', 'Time series']] as [Scheme, string][]).map(([v, l]) => <Btn key={v} small active={s === v} onClick={() => setS(v)}>{l}</Btn>)}
          </Chips>
          <Slider label={t('Jumlah fold k', 'Number of folds k')} value={k} min={3} max={5} step={1} onChange={setK} />
          <div className="mb-3 grid gap-1.5 text-[13.5px]">
            <div className="flex items-center justify-between gap-2"><span className="text-soft">{t('Setiap fold validasi punya fraud', 'Every validation fold has fraud')}</span><Badge tone={allPos ? 'ok' : 'bad'}>{allPos ? t('ya', 'yes') : t('tidak', 'no')}</Badge></div>
            <div className="flex items-center justify-between gap-2"><span className="text-soft">{t('Pelanggan sama di latih & validasi', 'Same customer in training & validation')}</span><Badge tone={anyLeakG ? 'bad' : 'ok'}>{anyLeakG ? t('ada', 'yes') : t('tidak ada', 'no')}</Badge></div>
            <div className="flex items-center justify-between gap-2"><span className="text-soft">{t('Latih memakai data masa depan', 'Training uses future data')}</span><Badge tone={anyFuture ? 'bad' : 'ok'}>{anyFuture ? t('ya', 'yes') : t('tidak', 'no')}</Badge></div>
          </div>
          <Say>{NOTE[s]}</Say>
          <Legend items={[['rgba(122,162,255,.7)', t('latih', 'training')], [C.sun, t('validasi', 'validation')], [C.coral, 'fraud']]} />
        </Side>
      </LabBody>
    </Lab>
  )
}

/* ---------------- Leakage ---------------- */
function fscore(X: number[][], y: number[], rows: number[], j: number) {
  // statistik F ANOVA dua kelas
  let n0 = 0, n1 = 0, s0 = 0, s1 = 0, q0 = 0, q1 = 0
  for (const i of rows) { const v = X[i][j]; if (y[i]) { n1++; s1 += v; q1 += v * v } else { n0++; s0 += v; q0 += v * v } }
  const m0 = s0 / n0, m1 = s1 / n1, m = (s0 + s1) / (n0 + n1)
  const ssb = n0 * (m0 - m) ** 2 + n1 * (m1 - m) ** 2, ssw = q0 - n0 * m0 * m0 + (q1 - n1 * m1 * m1)
  return ssb / (ssw / (n0 + n1 - 2))
}
function topK(X: number[][], y: number[], rows: number[], d: number, k: number) {
  const sc = Array.from({ length: d }, (_, j) => [fscore(X, y, rows, j), j]).sort((a, b) => b[0] - a[0])
  return sc.slice(0, k).map(s => s[1])
}
function logreg(X: number[][], y: number[], rows: number[], feats: number[]) {
  const w = Array(feats.length).fill(0); let b = 0
  const n = rows.length, lam = 1 / n, lr = 0.5
  for (let it = 0; it < 250; it++) {
    const g = Array(feats.length).fill(0); let gb = 0
    for (const i of rows) { const z = b + feats.reduce((s, f, k) => s + w[k] * X[i][f], 0), p = 1 / (1 + Math.exp(-z)), e = p - y[i]; feats.forEach((f, k) => (g[k] += e * X[i][f])); gb += e }
    for (let k = 0; k < w.length; k++) w[k] -= lr * (g[k] / n + lam * w[k]); b -= (lr * gb) / n
  }
  return (i: number) => (b + feats.reduce((s, f, k) => s + w[k] * X[i][f], 0) > 0 ? 1 : 0)
}

/** Seleksi fitur sebelum split lawan di dalam fold, pada data acak murni. */
export function LeakageLab() {
  const t = useT()
  const [ld, setLd] = useState(Math.log10(5000)), [k, setK] = useState(20), [seed, setSeed] = useState(0)
  const d = Math.round(10 ** ld)
  const res = useMemo(() => {
    const r = rng(seed * 7 + 1), n = 100
    const X = Array.from({ length: n }, () => Array.from({ length: d }, () => r.n())), y = Array.from({ length: n }, () => (r() < 0.5 ? 1 : 0))
    const all = [...Array(n).keys()], folds = Array.from({ length: 5 }, (_, f) => all.filter(i => i % 5 === f))
    const leakFeats = topK(X, y, all, d, k)
    const accLeak: number[] = [], accOk: number[] = []
    for (const va of folds) {
      const tr = all.filter(i => !va.includes(i))
      const m1 = logreg(X, y, tr, leakFeats); accLeak.push(va.filter(i => m1(i) === y[i]).length / va.length)
      const m2 = logreg(X, y, tr, topK(X, y, tr, d, k)); accOk.push(va.filter(i => m2(i) === y[i]).length / va.length)
    }
    const avg = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length
    return { leak: avg(accLeak), ok: avg(accOk), accLeak, accOk }
  }, [d, k, seed])
  const Bar = ({ label, v, col, folds }: { label: string; v: number; col: string; folds: number[] }) => (
    <div className="mb-4">
      <div className="mb-1 flex justify-between text-sm"><span className="text-soft">{label}</span><b className="font-mono" style={{ color: col }}>{fx(v * 100, 0)}%</b></div>
      <div className="relative h-7 overflow-hidden rounded-lg bg-[#0d1422]">
        <i className="block h-full rounded-lg transition-all duration-500" style={{ width: `${v * 100}%`, background: col }} />
        <span className="absolute top-0 h-full w-0.5 bg-white/70" style={{ left: '50%' }} />
      </div>
      <div className="mt-1 font-mono text-[11.5px] text-mute">{t('per fold', 'per fold')}: {folds.map(a => fx(a * 100, 0) + '%').join(' · ')}</div>
    </div>
  )
  return (
    <Lab title={t('Kebocoran dari seleksi fitur: akurasi tinggi pada data acak', 'Leakage from feature selection: high accuracy on random data')} desc={t('100 baris dengan fitur dan label yang sama-sama acak murni, jadi akurasi jujurnya sekitar 50% (garis putih). Bandingkan seleksi k fitur terbaik memakai SELURUH data sebelum cross-validation, dengan seleksi di dalam setiap fold.', '100 rows where both features and labels are purely random, so the honest accuracy is about 50% (white line). Compare selecting the k best features using ALL the data before cross-validation with selecting them inside each fold.')}>
      <LabBody>
        <div className="border-b border-line p-5 lg:border-b-0 lg:border-r">
          <Bar label={t('SALAH: seleksi fitur sebelum split', 'WRONG: feature selection before the split')} v={res.leak} col={C.coral} folds={res.accLeak} />
          <Bar label={t('BENAR: seleksi di dalam fold (pipeline)', 'RIGHT: selection inside each fold (pipeline)')} v={res.ok} col={C.mint} folds={res.accOk} />
          <Say>{res.leak > 0.65 ? t(<>Dengan kebocoran, model terlihat <b>{fx(res.leak * 100, 0)}% akurat</b> pada data yang mustahil diprediksi. Di antara {fx(d, 0)} fitur acak, pasti ada {k} yang <b>kebetulan</b> berkorelasi dengan label, dan data validasi ikut memilihnya.</>, <>With leakage, the model looks <b>{fx(res.leak * 100, 0)}% accurate</b> on data that is impossible to predict. Among {fx(d, 0)} random features, there are bound to be {k} that <b>happen</b> to correlate with the label, and the validation data helped choose them.</>) : t(<>Dengan sedikit fitur, peluang kebetulan berkorelasi kecil, sehingga kebocorannya juga kecil. Naikkan jumlah fitur.</>, <>With few features, the chance of a coincidental correlation is small, so the leak is small too. Raise the number of features.</>)}</Say>
        </div>
        <Side>
          <Slider label={t('Jumlah fitur acak', 'Number of random features')} value={ld} min={1.5} max={3.7} step={0.05} onChange={setLd} display={fx(d, 0)} />
          <Slider label={t('Fitur yang dipilih (k)', 'Features selected (k)')} value={k} min={5} max={40} step={5} onChange={setK} />
          <Chips className="mb-3"><Btn small onClick={() => setSeed(s => s + 1)}>{t('Data acak baru', 'New random data')}</Btn></Chips>
          <Readouts><Readout label={t('selisih akurasi', 'accuracy gap')} value={fx((res.leak - res.ok) * 100, 0) + t(' poin', ' points')} /><Readout label={t('tebakan acak', 'random guess')} value="≈ 50%" /></Readouts>
          <Hint>{t('Dihitung sungguhan di browser: statistik F untuk seleksi fitur, regresi logistik untuk klasifikasi, 5-fold cross-validation. Di eksperimen modul dengan scikit-learn hasilnya 85% lawan 48%.', 'Actually computed in the browser: F statistic for feature selection, logistic regression for classification, 5-fold cross-validation. In the module experiment with scikit-learn the result was 85% versus 48%.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}
