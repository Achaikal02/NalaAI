import { useRef, useState } from 'react'
import { useT } from '../../lib/i18n'
import { useCanvas, useDrag } from '../../lib/canvas'
import { C, dot, pill, txt } from '../../lib/draw'
import { clamp, fx, fxt } from '../../lib/format'
import { Btn, Chips, Hint, Lab, LabBody, Legend, Readout, Readouts, Say, Side, Slider, Stage, Toggle } from '../ui/Lab'

const COLS = [C.blue, C.mint, C.sun, C.violet]

/** Variance sebagai rata-rata luas persegi. */
export function VarianceLab() {
  const t = useT()
  const [v, setV] = useState([50, 60, 90, 100])
  const lo = 30, hi = 110
  const geo = useRef({ W: 0, ly: 0 })
  const n = v.length, mu = v.reduce((a, b) => a + b, 0) / n, va = v.reduce((a, x) => a + (x - mu) ** 2, 0) / n
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    const L = 26, R = 26, ly = H - 48, X = (x: number) => L + ((x - lo) / (hi - lo)) * (W - L - R), pu = (W - L - R) / (hi - lo)
    geo.current = { W, ly }
    const md = Math.max(...v.map(x => Math.abs(x - mu)), 1e-9), k = Math.min(1, (ly - 40) / (md * pu))
    c.strokeStyle = C.axis; c.lineWidth = 1.5; c.beginPath(); c.moveTo(L, ly); c.lineTo(W - R, ly); c.stroke()
    for (let x = lo; x <= hi; x += 10) { c.beginPath(); c.moveTo(X(x), ly - 4); c.lineTo(X(x), ly + 4); c.stroke(); txt(c, String(x), X(x), ly + 16, C.mute, 'center', 10.5) }
    v.forEach((x, i) => {
      const d = x - mu, sd = Math.abs(d) * pu * k; if (sd < 0.5) return
      const x0 = d < 0 ? X(x) : X(x) - sd
      c.globalAlpha = 0.22; c.fillStyle = COLS[i]; c.fillRect(x0, ly - sd, sd, sd); c.globalAlpha = 1
      c.strokeStyle = COLS[i]; c.lineWidth = 1.5; c.strokeRect(x0, ly - sd, sd, sd)
      if (sd > 34) txt(c, fx(d * d, 0), x0 + sd / 2, ly - sd / 2, COLS[i], 'center', 11.5, 600)
    })
    c.strokeStyle = C.sun; c.lineWidth = 2; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(X(mu), 16); c.lineTo(X(mu), ly); c.stroke(); c.setLineDash([])
    pill(c, `μ = ${fx(mu, 2)}`, X(mu), 14, C.sun)
    v.forEach((x, i) => { dot(c, X(x), ly, 9, COLS[i]); txt(c, String(x), X(x), ly + 32, C.ink, 'center', 12, 600) })
    if (k < 1) txt(c, t(`persegi diperkecil ×${fx(k, 2)}`, `squares scaled ×${fx(k, 2)}`), W - R, 14, C.mute, 'right', 10.5)
  }, [v, t])
  useDrag(ref, p => {
    const { W, ly } = geo.current
    let best: number | null = null, bd = 26
    v.forEach((x, i) => { const d = Math.hypot(p.x - (26 + ((x - lo) / (hi - lo)) * (W - 52)), p.y - ly); if (d < bd) { bd = d; best = i } })
    return best
  }, (i, p) => { const x = lo + ((p.x - 26) / (geo.current.W - 52)) * (hi - lo); setV(s => s.map((y, j) => (j === i ? clamp(Math.round(x), lo, hi) : y))) })
  return (
    <Lab title={t('Variance adalah rata-rata luas persegi', 'Variance is the average area of the squares')} desc={t('Seret titik nilai siswa. Setiap persegi punya sisi sepanjang jarak nilai itu ke rata-rata, jadi luasnya adalah selisih kuadrat. Variance adalah rata-rata luas persegi-persegi ini.', 'Drag the students’ score dots. Each square’s side is the distance from that score to the mean, so its area is the squared difference. Variance is the average area of these squares.')}>
      <LabBody>
        <Stage canvasRef={ref} h={330} />
        <Side>
          <Readouts><Readout label="mean μ" value={fx(mu, 2)} /><Readout label="variance σ²" value={fx(va, 2)} /><Readout big label={t('standar deviasi σ', 'standard deviation σ')} value={fx(Math.sqrt(va), 2)} /></Readouts>
          <Chips><Btn small onClick={() => setV([74, 75, 75, 76])}>{t('Kelas A', 'Class A')}</Btn><Btn small onClick={() => setV([50, 60, 90, 100])}>{t('Kelas B', 'Class B')}</Btn><Btn small onClick={() => setV([40, 75, 75, 100])}>{t('Satu pencilan', 'One outlier')}</Btn></Chips>
          <Hint>{t('Perhatikan preset “Satu pencilan”: karena jaraknya dikuadratkan, satu nilai yang jauh menyumbang persegi yang sangat besar. Itu sebabnya variance dan MSE sensitif terhadap pencilan.', 'Look at the “One outlier” preset: because the distance is squared, a single far-away value contributes a huge square. That is why variance and MSE are sensitive to outliers.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}

export function erf(x: number) {
  const s = Math.sign(x); x = Math.abs(x)
  const t = 1 / (1 + 0.3275911 * x)
  return s * (1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x))
}

/** Kurva normal, pita ±kσ, dan peluang dua sisi untuk z-score. */
export function NormalLab() {
  const t = useT()
  const [mu, setMu] = useState(8), [sg, setSg] = useState(2), [x, setX] = useState(12)
  const z = (x - mu) / sg, p = 1 - erf(Math.abs(z) / Math.SQRT2), a = Math.abs(z)
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    const xa = -10, xb = 30, L = 16, R = 16, T = 22, B = 40
    const pdf = (t: number) => Math.exp(-0.5 * ((t - mu) / sg) ** 2) / (sg * Math.sqrt(2 * Math.PI)), pk = pdf(mu) * 1.12
    const X = (t: number) => L + ((t - xa) / (xb - xa)) * (W - L - R), Y = (q: number) => T + (1 - q / pk) * (H - T - B)
    const area = (a1: number, b1: number, col: string) => { c.fillStyle = col; c.beginPath(); c.moveTo(X(a1), Y(0)); for (let i = 0; i <= 80; i++) { const t = a1 + ((b1 - a1) * i) / 80; c.lineTo(X(t), Y(pdf(t))) } c.lineTo(X(b1), Y(0)); c.closePath(); c.fill() }
    ;[3, 2, 1].forEach((k, i) => area(Math.max(xa, mu - k * sg), Math.min(xb, mu + k * sg), `rgba(122,162,255,${0.08 + i * 0.07})`))
    const d = Math.abs(x - mu); if (d > 0) { area(xa, Math.max(xa, mu - d), 'rgba(255,123,123,.55)'); area(Math.min(xb, mu + d), xb, 'rgba(255,123,123,.55)') }
    c.strokeStyle = C.blue; c.lineWidth = 2.4; c.beginPath(); for (let i = 0; i <= 300; i++) { const t = xa + ((xb - xa) * i) / 300; if (i) c.lineTo(X(t), Y(pdf(t))); else c.moveTo(X(t), Y(pdf(t))) } c.stroke()
    c.strokeStyle = C.axis; c.lineWidth = 1; c.beginPath(); c.moveTo(L, Y(0)); c.lineTo(W - R, Y(0)); c.stroke()
    for (let t = -10; t <= 30; t += 5) txt(c, String(t), X(t), Y(0) + 14, C.mute, 'center', 10.5)
    if (((W - L - R) / (xb - xa)) * sg > 34) [1, 2, 3].forEach(k => { if (mu - k * sg > xa) txt(c, `−${k}σ`, X(mu - k * sg), T - 6, C.mute, 'center', 10.5); if (mu + k * sg < xb) txt(c, `+${k}σ`, X(mu + k * sg), T - 6, C.mute, 'center', 10.5) })
    c.strokeStyle = C.sun; c.lineWidth = 2; c.beginPath(); c.moveTo(X(x), T + 8); c.lineTo(X(x), Y(0)); c.stroke(); pill(c, `x = ${fxt(x, 1)}`, X(x), H - 12, C.sun)
  }, [mu, sg, x])
  return (
    <Lab title={t('Distribusi normal dan z-score', 'The normal distribution and z-scores')} desc={t('Atur μ dan σ, lalu pilih sebuah nilai. Area merah adalah peluang mendapat nilai sejauh itu atau lebih jauh dari rata-rata, di kedua sisi.', 'Set μ and σ, then pick a value. The red area is the probability of getting a value at least that far from the mean, on either side.')}>
      <LabBody>
        <Stage canvasRef={ref} h={320} />
        <Side>
          <Slider label={t('Rata-rata μ', 'Mean μ')} value={mu} min={0} max={20} step={0.5} onChange={setMu} display={fxt(mu, 1)} />
          <Slider label={t('Standar deviasi σ', 'Standard deviation σ')} value={sg} min={0.5} max={6} step={0.25} onChange={setSg} display={fxt(sg, 2)} />
          <Slider label={t('Nilai x', 'Value x')} value={x} min={-10} max={30} step={0.5} onChange={setX} display={fxt(x, 1)} />
          <Readouts><Readout label="z = (x − μ) / σ" value={fx(z, 2)} /><Readout label={t('peluang sejauh ini', 'probability this far out')} value={p < 0.001 ? fx(p * 100, 3) + '%' : fx(p * 100, 1) + '%'} /></Readouts>
          <Say>{a < 1 ? t(<><b>Dekat rata-rata:</b> sangat biasa.</>, <><b>Close to the mean:</b> very ordinary.</>) : a < 2 ? t(<><b>Masih wajar:</b> cukup sering terjadi.</>, <><b>Still normal:</b> happens fairly often.</>) : a < 3 ? t(<><b>Jarang:</b> hanya {fx(p * 100, 1)}% data sejauh ini.</>, <><b>Rare:</b> only {fx(p * 100, 1)}% of data is this far out.</>) : t(<><b>Sangat jarang (≥ 3σ):</b> hanya {fx(p * 100, 2)}% data sejauh ini. Layak dicurigai sebagai anomali.</>, <><b>Very rare (≥ 3σ):</b> only {fx(p * 100, 2)}% of data is this far out. Worth flagging as an anomaly.</>)}</Say>
          <Hint>{t('Contoh angka: gaji dalam juta rupiah, μ = 8 dan σ = 2. Pita biru menandai ±1σ, ±2σ, dan ±3σ.', 'Example numbers: salary in millions of rupiah, μ = 8 and σ = 2. The blue bands mark ±1σ, ±2σ, and ±3σ.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}

/** 10.000 transaksi: precision saat kejadian langka. */
export function BayesLab() {
  const t = useT()
  const [prev, setPrev] = useState(1), [rec, setRec] = useState(95), [fpr, setFpr] = useState(5), [only, setOnly] = useState(false)
  const N = 10000, F = Math.round((N * prev) / 100), TP = Math.round((F * rec) / 100), FP = Math.round(((N - F) * fpr) / 100), al = TP + FP
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    const cell = Math.min((W - 24) / 100, (H - 24) / 100), ox = (W - cell * 100) / 2, oy = (H - cell * 100) / 2, sz = Math.max(1, cell * 0.74)
    for (let i = 0; i < N; i++) {
      const alarm = i < TP || (i >= F && i < F + FP)
      c.globalAlpha = only && !alarm ? 0.07 : 1
      c.fillStyle = i < TP ? C.mint : i < F ? '#7a3d47' : i < F + FP ? C.sun : '#26324a'
      c.fillRect(ox + (i % 100) * cell, oy + Math.floor(i / 100) * cell, sz, sz)
    }
    c.globalAlpha = 1
  }, [prev, rec, fpr, only])
  return (
    <Lab title={t('10.000 transaksi, satu titik per transaksi', '10,000 transactions, one dot per transaction')} desc={t('Ubah tingkat fraud, recall, dan tingkat salah alarm. Nyalakan “hanya alarm” untuk melihat apa yang sebenarnya diterima tim review.', 'Change the fraud rate, recall, and false alarm rate. Turn on “alarms only” to see what the review team actually receives.')}>
      <LabBody>
        <Stage canvasRef={ref} h={380} />
        <Side>
          <Slider label={t('Tingkat fraud', 'Fraud rate')} value={prev} min={0.1} max={20} step={0.1} onChange={setPrev} display={fxt(prev, 1) + '%'} />
          <Slider label={t('Recall (fraud tertangkap)', 'Recall (fraud caught)')} value={rec} min={50} max={100} step={1} onChange={setRec} display={rec + '%'} />
          <Slider label={t('Salah alarm pada transaksi normal', 'False alarms on normal transactions')} value={fpr} min={0} max={20} step={0.5} onChange={setFpr} display={fxt(fpr, 1) + '%'} />
          <Toggle checked={only} onChange={setOnly}>{t('Tampilkan hanya transaksi yang kena alarm', 'Show only transactions that raised an alarm (alarms only)')}</Toggle>
          <Legend items={[[C.mint, t('Fraud tertangkap', 'Fraud caught')], ['#7a3d47', t('Fraud lolos', 'Fraud missed')], [C.sun, t('Salah alarm', 'False alarm')], ['#26324a', 'Normal']]} />
          <Readouts>
            <Readout label={t('total alarm', 'total alarms')} value={fx(al, 0)} /><Readout label={t('fraud di antara alarm', 'fraud among alarms')} value={fx(TP, 0)} />
            <Readout big label="precision: P(fraud | alarm)" value={al ? fx((TP / al) * 100, 1) + '%' : '–'} />
          </Readouts>
        </Side>
      </LabBody>
    </Lab>
  )
}

/** Kurva likelihood binomial dan puncaknya di k/n. */
export function MleLab() {
  const t = useT()
  const [n, setN] = useState(10), [k, setK] = useState(7), [p, setP] = useState(0.5)
  const geo = useRef({ W: 0 })
  const lc = (q: number) => { let l = 0; for (let i = 1; i <= k; i++) l += Math.log(n - k + i) - Math.log(i); return Math.exp(l + k * Math.log(q) + (n - k) * Math.log(1 - q)) }
  const best = k / n, lv = lc(p)
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    geo.current = { W }
    const L = 20, R = 20, T = 30, B = 34, X = (q: number) => L + q * (W - L - R)
    let mx = 0; const pts: [number, number][] = []
    for (let i = 1; i < 200; i++) { const q = i / 200, v = lc(q); pts.push([q, v]); mx = Math.max(mx, v) }
    mx = Math.max(mx, lc(clamp(best, 1e-9, 1 - 1e-9)))
    const Y = (v: number) => T + (1 - v / (mx * 1.08)) * (H - T - B)
    c.fillStyle = 'rgba(180,156,255,.14)'; c.beginPath(); c.moveTo(X(0), Y(0)); pts.forEach(([q, v]) => c.lineTo(X(q), Y(v))); c.lineTo(X(1), Y(0)); c.closePath(); c.fill()
    c.strokeStyle = C.violet; c.lineWidth = 2.6; c.beginPath(); pts.forEach(([q, v], i) => (i ? c.lineTo(X(q), Y(v)) : c.moveTo(X(q), Y(v)))); c.stroke()
    c.strokeStyle = C.axis; c.lineWidth = 1; c.beginPath(); c.moveTo(L, Y(0)); c.lineTo(W - R, Y(0)); c.stroke()
    for (let q = 0; q <= 1.001; q += 0.2) txt(c, fxt(q, 1), X(q), Y(0) + 14, C.mute, 'center', 10.5)
    c.setLineDash([4, 4]); c.strokeStyle = C.mint; c.beginPath(); c.moveTo(X(best), T); c.lineTo(X(best), Y(0)); c.stroke(); c.setLineDash([])
    pill(c, `MLE = ${k}/${n} = ${fxt(best, 2)}`, clamp(X(best), 70, W - 70), T - 12, C.mint)
    c.strokeStyle = C.sun; c.lineWidth = 2; c.beginPath(); c.moveTo(X(p), Y(0)); c.lineTo(X(p), Y(lv)); c.stroke(); dot(c, X(p), Y(lv), 6, C.sun)
  }, [n, k, p])
  useDrag(ref, () => 0, (_, pt) => setP(Math.round(clamp((pt.x - 20) / (geo.current.W - 40), 0.01, 0.99) * 100) / 100))
  return (
    <Lab title={t('Mencari puncak likelihood', 'Finding the peak of the likelihood')} desc={t('Kurva menunjukkan seberapa mungkin data yang kamu lihat terjadi untuk setiap nilai p. Seret di grafik untuk menggeser tebakan p, atau ubah jumlah lemparan dan jumlah angka. Puncaknya selalu jatuh di k / n.', 'The curve shows how likely the data you saw is for each value of p. Drag on the chart to move your guess for p, or change the number of flips and heads. The peak always lands at k / n.')}>
      <LabBody>
        <Stage canvasRef={ref} h={320} />
        <Side>
          <Slider label={t('Jumlah lemparan n', 'Number of flips n')} value={n} min={1} max={60} step={1} onChange={v => { setN(v); setK(x => Math.min(x, v)) }} />
          <Slider label={t('Jumlah angka k', 'Number of heads k')} value={Math.min(k, n)} min={0} max={n} step={1} onChange={setK} />
          <Slider label={t('Tebakan p', 'Guess p')} value={p} min={0.01} max={0.99} step={0.01} onChange={setP} display={fx(p, 2)} />
          <Readouts><Readout label="likelihood P(data | p)" value={lv < 1e-4 ? t(lv.toExponential(2).replace('.', ','), lv.toExponential(2)) : fx(lv, 4)} /><Readout label={t('p terbaik (MLE)', 'best p (MLE)')} value={fxt(best, 3)} /></Readouts>
          <Hint>{t('Naikkan n sambil menjaga rasio k/n: kurva makin sempit. Semakin banyak data, semakin yakin kita pada estimasi p.', 'Increase n while keeping the k/n ratio: the curve gets narrower. The more data we have, the more confident we are in the estimate of p.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}

/** Cross-entropy vs MSE: loss dan gradien terhadap logit. */
export function CrossEntropyLab() {
  const t = useT()
  const [mode, setMode] = useState<'loss' | 'grad'>('loss'), [p, setP] = useState(0.1)
  const g = mode === 'grad'
  const fa = (q: number) => (g ? 1 - q : -Math.log(q)), fb = (q: number) => (g ? 2 * (1 - q) * q * (1 - q) : (1 - q) ** 2)
  const a = fa(p), b = fb(p)
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    const ym = g ? 1.05 : 4.8, L = 36, R = 14, T = 14, B = 40
    const X = (q: number) => L + q * (W - L - R), Y = (v: number) => T + (1 - v / ym) * (H - T - B)
    for (const v of g ? [0.25, 0.5, 0.75, 1] : [1, 2, 3, 4]) { c.strokeStyle = C.grid; c.beginPath(); c.moveTo(L, Y(v)); c.lineTo(W - R, Y(v)); c.stroke(); txt(c, fxt(v, 2), L - 6, Y(v), C.mute, 'right', 10.5) }
    c.strokeStyle = C.axis; c.beginPath(); c.moveTo(L, Y(0)); c.lineTo(W - R, Y(0)); c.stroke()
    for (let q = 0; q <= 1.001; q += 0.2) txt(c, fxt(q, 1), X(q), Y(0) + 14, C.mute, 'center', 10.5)
    txt(c, t('p untuk jawaban benar', 'p for the correct answer'), W - R, H - 8, C.soft, 'right', 11)
    for (const [fn, col] of [[fa, C.mint], [fb, C.blue]] as const) {
      c.strokeStyle = col; c.lineWidth = 2.6; c.beginPath()
      for (let i = 1; i <= 200; i++) { const q = (i / 200) * 0.995 + 0.005, y = Math.min(fn(q), ym); if (i > 1) c.lineTo(X(q), Y(y)); else c.moveTo(X(q), Y(y)) }
      c.stroke()
    }
    c.strokeStyle = 'rgba(255,207,107,.7)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(X(p), T); c.lineTo(X(p), Y(0)); c.stroke()
    for (const [fn, col] of [[fa, C.mint], [fb, C.blue]] as const) { const y = fn(p); if (y <= ym) dot(c, X(p), Y(y), 6, col) }
  }, [mode, p, t])
  return (
    <Lab title={t('Cross-entropy lawan MSE untuk klasifikasi', 'Cross-entropy vs MSE for classification')} desc={t('Geser probabilitas yang diberikan model untuk jawaban benar. Lalu pindah ke tampilan gradien untuk melihat kenapa klasifikasi memakai cross-entropy.', 'Slide the probability the model gives to the correct answer. Then switch to the gradient view to see why classification uses cross-entropy.')}>
      <LabBody>
        <Stage canvasRef={ref} h={330} />
        <Side>
          <Chips className="mb-3.5"><Btn small active={!g} onClick={() => setMode('loss')}>Loss</Btn><Btn small active={g} onClick={() => setMode('grad')}>{t('Gradien terhadap logit', 'Gradient w.r.t. the logit')}</Btn></Chips>
          <Slider label={t('Probabilitas jawaban benar p', 'Probability of the correct answer p')} value={p} min={0.01} max={0.99} step={0.01} onChange={setP} display={fx(p, 2)} />
          <Legend items={[[C.mint, 'Cross-entropy'], [C.blue, t('MSE setelah sigmoid', 'MSE after sigmoid')]]} />
          <Readouts><Readout label={g ? t('|gradien| CE', '|gradient| CE') : 'loss CE = −ln p'} value={fx(a, 3)} /><Readout label={g ? t('|gradien| MSE', '|gradient| MSE') : 'loss MSE = (1 − p)²'} value={fx(b, 4)} /></Readouts>
          <Say>{g
            ? p < 0.5 ? t(<>Model sedang salah. Gradien CE <b>{fx(a, 3)}</b>, gradien MSE hanya <b>{fx(b, 4)}</b>, sekitar {fx(a / Math.max(b, 1e-9), 0)} kali lebih lemah. Dengan MSE, model belajar paling lambat justru saat paling salah.</>, <>The model is wrong. The CE gradient is <b>{fx(a, 3)}</b>, the MSE gradient only <b>{fx(b, 4)}</b>, about {fx(a / Math.max(b, 1e-9), 0)} times weaker. With MSE, the model learns slowest exactly when it is most wrong.</>) : t('Saat model sudah benar, kedua gradien mengecil. Bedanya terasa saat model salah: geser p ke kiri.', 'When the model is already right, both gradients shrink. The difference shows when the model is wrong: slide p to the left.')
            : t(<>Loss CE = −ln({fx(p, 2)}) = <b>{fx(a, 2)}</b>. MSE paling besar hanya 1, jadi hukuman untuk keyakinan yang salah jauh lebih lunak.</>, <>CE loss = −ln({fx(p, 2)}) = <b>{fx(a, 2)}</b>. MSE is at most 1, so the penalty for confident mistakes is much softer.</>)}</Say>
        </Side>
      </LabBody>
    </Lab>
  )
}
