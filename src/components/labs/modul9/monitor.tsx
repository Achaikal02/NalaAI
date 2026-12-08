import { useMemo, useRef, useState } from 'react'
import { useLang, useT } from '../../../lib/i18n'
import { fx, nf } from '../../../lib/format'
import { rng } from '../../../lib/rng'
import { loadJson } from '../../../lib/xgb'
import { Badge, Btn, Chips, Hint, Lab, LabBody, Legend, Readout, Readouts, Say, Side, Slider, Toggle } from '../../ui/Lab'
import { Loading, useLoaded } from './serve'

const pct = (x: number, d = 1) => `${fx(x * 100, d)}%`

function quantile(s: number[], q: number) { const h = (s.length - 1) * q, i = Math.floor(h); return i + 1 < s.length ? s[i] + (h - i) * (s[i + 1] - s[i]) : s[i] }
/** PSI persis seperti monitor.py: tepi bin dari kuantil referensi, proporsi dijepit minimal 1e-4. */
export function psi(ref: number[], cur: number[], bins = 10) {
  const binary = new Set(ref).size <= 2
  let edges: number[]
  if (binary) edges = [-0.5, 0.5, 1.5]
  else {
    const s = [...ref].sort((a, b) => a - b)
    edges = [...new Set(Array.from({ length: bins + 1 }, (_, i) => quantile(s, i / bins)))].sort((a, b) => a - b)
    edges[0] = -Infinity; edges[edges.length - 1] = Infinity
  }
  const hist = (a: number[]) => { const h = new Array(edges.length - 1).fill(0); for (const x of a) { let k = edges.length - 2; while (k > 0 && x < edges[k]) k--; if (x >= edges[0] && x <= edges[edges.length - 1]) h[k]++ } return h.map(c => c / a.length) }
  const r = hist(ref).map(v => Math.max(v, 1e-4)), c = hist(cur).map(v => Math.max(v, 1e-4))
  return { value: r.reduce((s, ri, i) => s + (c[i] - ri) * Math.log(c[i] / ri), 0), r, c, edges }
}
/** Statistik KS dua sampel dan p-value asimtotik (distribusi Kolmogorov). */
function ks(a: number[], b: number[]) {
  const x = [...a].sort((p, q) => p - q), y = [...b].sort((p, q) => p - q)
  let i = 0, j = 0, d = 0
  while (i < x.length && j < y.length) { const v = Math.min(x[i], y[j]); while (i < x.length && x[i] <= v) i++; while (j < y.length && y[j] <= v) j++; d = Math.max(d, Math.abs(i / x.length - j / y.length)) }
  const ne = (x.length * y.length) / (x.length + y.length), l = (Math.sqrt(ne) + 0.12 + 0.11 / Math.sqrt(ne)) * d
  let p = 0; for (let k = 1; k <= 100; k++) p += 2 * (-1) ** (k - 1) * Math.exp(-2 * k * k * l * l)
  return { d, p: Math.min(1, Math.max(0, p)) }
}
const stat = (v: number) => (v < 0.1 ? 'ok' : v < 0.2 ? 'warn' : 'bad') as 'ok' | 'warn' | 'bad'

function DriftInner({ ref0 }: { ref0: { nominal: number[]; device_baru: number[] } }) {
  const t = useT(), lang = useLang()
  const [med, setMed] = useState(220000), [dev, setDev] = useState(0.25), [seed, setSeed] = useState(3)
  const cur = useMemo(() => {
    const r = rng(seed), n = 20000, nom: number[] = [], d: number[] = []
    for (let i = 0; i < n; i++) {
      const z = Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r())
      nom.push(Math.round((med * Math.exp(0.9 * z)) / 100) * 100); d.push(r() < dev ? 1 : 0)
    }
    return { nom, d }
  }, [med, dev, seed])
  const pn = useMemo(() => psi(ref0.nominal, cur.nom), [ref0, cur])
  const pd = useMemo(() => psi(ref0.device_baru, cur.d), [ref0, cur])
  const kn = useMemo(() => ks(ref0.nominal, cur.nom), [ref0, cur])
  const W = 560, H = 230, L = 40, B = 46, bw = (W - L - 12) / pn.r.length, mx = Math.max(...pn.r, ...pn.c) * 1.15
  const lbl = (e: number) => (e >= 1e6 ? `${fx(e / 1e6, 1)}jt` : `${fx(e / 1000, 0)}rb`)
  const lblEn = (e: number) => (e >= 1e6 ? `${fx(e / 1e6, 1)}M` : `${fx(e / 1000, 0)}k`)
  const tl = lang === 'id' ? lbl : lblEn
  const worst = Math.max(pn.value, pd.value)
  return (
    <LabBody>
      <div className="min-w-0 border-b border-line p-3 lg:border-b-0 lg:border-r">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={t('Proporsi per bin nominal: referensi lawan sekarang', 'Share per amount bin: reference versus current')}>
          {[0, 0.05, 0.1, 0.15, 0.2].filter(v => v <= mx).map(v => <g key={v}><line x1={L} x2={W - 12} y1={H - B - (v / mx) * (H - B - 10)} y2={H - B - (v / mx) * (H - B - 10)} stroke="#22304a" /><text x={L - 5} y={H - B - (v / mx) * (H - B - 10) + 4} fill="#6f7f9c" fontSize="10" textAnchor="end">{v * 100}%</text></g>)}
          {pn.r.map((rv, i) => {
            const x = L + i * bw, hr = (rv / mx) * (H - B - 10), hc = (pn.c[i] / mx) * (H - B - 10)
            return <g key={i}>
              <rect x={x + 3} y={H - B - hr} width={bw / 2 - 4} height={hr} fill="#6f7f9c" rx={2} />
              <rect x={x + bw / 2 + 1} y={H - B - hc} width={bw / 2 - 4} height={hc} fill="#47d7c3" rx={2} />
              {i < pn.r.length - 1 && <text x={x + bw} y={H - B + 14} fill="#6f7f9c" fontSize="9.5" textAnchor="middle">{tl(pn.edges[i + 1])}</text>}
            </g>
          })}
          <text x={(W + L) / 2} y={H - 8} fill="#9aa8c2" fontSize="11" textAnchor="middle">{t('nominal, dibagi 10 bin dari kuantil data referensi', 'amount, split into 10 bins from the reference data quantiles')}</text>
        </svg>
        <Legend items={[['#6f7f9c', t('referensi (data latih, 5.000)', 'reference (training data, 5,000)')], ['#47d7c3', t('sekarang (20.000)', 'current (20,000)')]]} />
      </div>
      <Side>
        <Slider label={t('Median nominal sekarang', 'Current median amount')} value={med} min={100000} max={400000} step={10000} onChange={setMed} display={`Rp${nf(med)}`} />
        <Slider label={t('Porsi device baru sekarang', 'Current new-device share')} value={dev} min={0.05} max={0.4} step={0.01} onChange={setDev} display={pct(dev, 0)} />
        <Chips className="mb-3"><Btn small onClick={() => { setMed(150000); setDev(0.1) }}>{t('Minggu 1', 'Week 1')}</Btn><Btn small onClick={() => { setMed(220000); setDev(0.25) }}>{t('Minggu 8', 'Week 8')}</Btn><Btn small onClick={() => setSeed(s => s + 1)}>{t('Sampel baru', 'New sample')}</Btn></Chips>
        <Readouts>
          <Readout label={t('PSI nominal', 'amount PSI')} value={<span className="flex items-center gap-2">{fx(pn.value, 3)}<Badge tone={stat(pn.value)}>{{ ok: t('stabil', 'stable'), warn: t('waspada', 'watch'), bad: 'DRIFT' }[stat(pn.value)]}</Badge></span>} />
          <Readout label={t('PSI device baru', 'new-device PSI')} value={<span className="flex items-center gap-2">{fx(pd.value, 3)}<Badge tone={stat(pd.value)}>{{ ok: t('stabil', 'stable'), warn: t('waspada', 'watch'), bad: 'DRIFT' }[stat(pd.value)]}</Badge></span>} />
        </Readouts>
        <Readouts><Readout label={t('KS nominal: D · p-value', 'amount KS: D · p-value')} value={`${fx(kn.d, 3)} · ${kn.p < 1e-4 ? kn.p.toExponential(1) : fx(kn.p, 3)}`} /></Readouts>
        <Say>{worst < 0.1 ? t('Semua stabil (PSI < 0,1). Perhatikan: p-value KS bisa tetap kecil untuk perubahan sekecil apa pun kalau datanya banyak, sehingga PSI lebih berguna untuk menilai besarnya perubahan.', 'Everything is stable (PSI < 0.1). Note: the KS p-value can stay tiny for even the smallest change when there is a lot of data, so PSI is more useful for judging how big the change is.')
          : worst < 0.2 ? t('Zona waspada (0,1–0,2). Selidiki apakah perubahannya nyata (inflasi, update aplikasi) atau bug di pipeline data, lalu ukur dampaknya ke porsi review dan performa.', 'The watch zone (0.1–0.2). Find out whether the change is real (inflation, an app update) or a bug in the data pipeline, then measure its effect on the review share and performance.')
            : t(<><Badge tone="bad">drift</Badge> PSI di atas 0,2: perubahan signifikan. Kalau ini bukan bug data, siapkan retrain dan rilis lewat gerbang kualitas.</>, <><Badge tone="bad">drift</Badge> PSI above 0.2: a significant change. If it is not a data bug, prepare a retrain and release it through the quality gate.</>)}</Say>
        <Hint>{t('Referensinya sampel data latih yang disimpan di metadata.json. Data sekarang dibangkitkan di browser dengan resep data.py. Monitor.py di Python: minggu 8 memberi PSI 0,168 (nominal) dan 0,182 (device baru).', 'The reference is the training data sample stored in metadata.json. Current data is generated in your browser with data.py’s recipe. Python’s monitor.py gives week 8 a PSI of 0.168 (amount) and 0.182 (new device).')}</Hint>
      </Side>
    </LabBody>
  )
}
export function DriftLab() {
  const t = useT(), box = useRef<HTMLDivElement>(null), { v, err } = useLoaded(box, () => loadJson<{ nominal: number[]; device_baru: number[] }>('ref.json'))
  return <Lab title={t('Mengukur drift dengan PSI', 'Measuring drift with PSI')} desc={t('PSI = Σ (sᵢ − rᵢ) · ln(sᵢ / rᵢ), dengan rᵢ dan sᵢ porsi data referensi dan data sekarang di setiap bin. Geser kondisi pasar dan lihat PSI dihitung ulang.', 'PSI = Σ (sᵢ − rᵢ) · ln(sᵢ / rᵢ), where rᵢ and sᵢ are the shares of reference and current data in each bin. Shift the market conditions and watch PSI being recomputed.')}><div ref={box}>{v ? <DriftInner ref0={v} /> : <Loading err={err} what={t('data referensi', 'the reference data')} />}</div></Lab>
}

type Curves = { n: number; pos: number; thresholds: number[]; old: [number, number][]; new: [number, number][] }
function RetrainInner({ d }: { d: Curves }) {
  const t = useT()
  const [which, setWhich] = useState<'old' | 'new'>('new'), [ti, setTi] = useState(3), [cap, setCap] = useState(false), [capV, setCapV] = useState(0.2)
  const stats = (w: 'old' | 'new', i: number) => {
    const [tp, fp] = d[w][i], fn = d.pos - tp, rev = (tp + fp) / d.n
    return { tp, fp, fn, recall: tp / d.pos, prec: tp + fp ? tp / (tp + fp) : 0, rev, cost: ((fn * 1e6 + fp * 2e4) / d.n) * 1e4 }
  }
  const best = (w: 'old' | 'new') => { let b = -1; d.thresholds.forEach((_, i) => { const s = stats(w, i); if (cap && s.rev > capV) return; if (b < 0 || s.cost < stats(w, b).cost) b = i }); return b }
  const s = stats(which, ti), none = (d.pos * 1e6 / d.n) * 1e4
  const W = 560, H = 230, L = 52, B = 34, X = (i: number) => L + (i / (d.thresholds.length - 1)) * (W - L - 12), maxC = none * 1.05, Y = (c: number) => H - B - (c / maxC) * (H - B - 12)
  const line = (w: 'old' | 'new') => d.thresholds.map((_, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(stats(w, i).cost).toFixed(1)}`).join('')
  const bo = best('old'), bn = best('new')
  return (
    <LabBody>
      <div className="min-w-0 border-b border-line p-3 lg:border-b-0 lg:border-r">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={t('Biaya per 10 ribu transaksi terhadap threshold', 'Cost per 10 thousand transactions against threshold')}>
          {[0, 100, 200, 300].map(v => <g key={v}><line x1={L} x2={W - 12} y1={Y(v * 1e6)} y2={Y(v * 1e6)} stroke="#22304a" /><text x={L - 6} y={Y(v * 1e6) + 4} fill="#6f7f9c" fontSize="10" textAnchor="end">{v}{t('jt', 'M')}</text></g>)}
          {[0.01, 0.05, 0.1, 0.2, 0.3].map(v => { const i = d.thresholds.findIndex(x => Math.abs(x - v) < 1e-6); return i >= 0 && <text key={v} x={X(i)} y={H - B + 15} fill="#6f7f9c" fontSize="10" textAnchor="middle">{fx(v, 2)}</text> })}
          <text x={(W + L) / 2} y={H - 4} fill="#9aa8c2" fontSize="11" textAnchor="middle">threshold</text>
          <line x1={L} x2={W - 12} y1={Y(none)} y2={Y(none)} stroke="#ff7b7b" strokeDasharray="5 4" />
          <path d={line('old')} fill="none" stroke="#7aa2ff" strokeWidth={2} opacity={which === 'old' ? 1 : 0.45} />
          <path d={line('new')} fill="none" stroke="#47d7c3" strokeWidth={2} opacity={which === 'new' ? 1 : 0.45} />
          {cap && d.thresholds.map((_, i) => stats(which, i).rev > capV && <rect key={i} x={X(i) - 2} y={12} width={4} height={H - B - 12} fill="#ff7b7b" opacity={0.08} />)}
          <circle cx={X(ti)} cy={Y(s.cost)} r={6} fill={which === 'new' ? '#47d7c3' : '#7aa2ff'} stroke="#0b1120" strokeWidth={2} />
        </svg>
        <Legend items={[['#7aa2ff', t('model lama', 'old model')], ['#47d7c3', t('model hasil retrain', 'retrained model')], ['#ff7b7b', t('tanpa model (semua lolos)', 'no model (everything passes)')]]} />
      </div>
      <Side>
        <Chips className="mb-3"><Btn small active={which === 'old'} onClick={() => { setWhich('old'); setTi(7) }}>{t('Model lama', 'Old model')}</Btn><Btn small active={which === 'new'} onClick={() => { setWhich('new'); setTi(3) }}>{t('Hasil retrain', 'Retrained')}</Btn></Chips>
        <Slider label="threshold" value={ti} min={0} max={d.thresholds.length - 1} step={1} onChange={setTi} display={fx(d.thresholds[ti], 3)} />
        <Toggle checked={cap} onChange={setCap}>{t('Kapasitas tim review terbatas', 'Limited review team capacity')}</Toggle>
        {cap && <Slider label={t('Porsi review maksimum', 'Maximum review share')} value={capV} min={0.05} max={0.4} step={0.01} onChange={setCapV} display={pct(capV, 0)} />}
        <Readouts>
          <Readout label="recall · precision" value={`${pct(s.recall)} · ${pct(s.prec)}`} />
          <Readout label={t('porsi review', 'review share')} value={pct(s.rev)} />
        </Readouts>
        <Readouts><Readout label={t('biaya per 10 rb transaksi', 'cost per 10k transactions')} value={`Rp${fx(s.cost / 1e6, 1)} ${t('jt', 'M')}`} big sub={`${t('tanpa model', 'no model')}: Rp${fx(none / 1e6, 1)} ${t('jt', 'M')}`} /></Readouts>
        <Chips className="mb-3"><Btn small onClick={() => setTi(which === 'old' ? bo : bn)}>{t('Threshold termurah', 'Cheapest threshold')}{cap ? t(' (dalam kapasitas)', ' (within capacity)') : ''}</Btn></Chips>
        <Say>{cap ? t(<>Dengan batas review {pct(capV, 0)}, biaya termurah model lama Rp{fx(stats('old', bo).cost / 1e6, 1)} jt dan model retrain Rp{fx(stats('new', bn).cost / 1e6, 1)} jt. Batas operasional ikut menentukan threshold, dan keputusannya milik tim bisnis.</>, <>With a review cap of {pct(capV, 0)}, the cheapest cost is Rp{fx(stats('old', bo).cost / 1e6, 1)}M for the old model and Rp{fx(stats('new', bn).cost / 1e6, 1)}M for the retrained one. Operational limits help set the threshold, and the decision belongs to the business team.</>)
          : t('Retrain menurunkan kurva biaya di hampir semua threshold. Tapi titik termurahnya meminta porsi review 35%. Nyalakan batas kapasitas untuk melihat dampaknya.', 'Retraining lowers the cost curve at almost every threshold. But its cheapest point asks for a 35% review share. Turn on the capacity limit to see the effect.')}</Say>
        <Hint>{t('Dihitung dari skor kedua model pada 20.000 transaksi uji minggu 8 (porsi fraud 3,17%), diekspor dari exp_retrain.py. Fraud lolos Rp1 juta, review Rp20 ribu.', 'Computed from both models’ scores on 20,000 week-8 test transactions (3.17% fraud), exported from exp_retrain.py. A missed fraud costs Rp1 million, a review Rp20 thousand.')}</Hint>
      </Side>
    </LabBody>
  )
}
export function RetrainLab() {
  const t = useT(), box = useRef<HTMLDivElement>(null), { v, err } = useLoaded(box, () => loadJson<Curves>('retrain.json'))
  return <Lab title={t('Latih ulang: buktikan dengan angka', 'Retraining: prove it with numbers')} desc={t('Model lama lawan model yang dilatih ulang dengan data minggu 8, pada data uji yang sama. Geser threshold dan lihat biaya, recall, dan beban review.', 'The old model versus one retrained on week-8 data, on the same test data. Move the threshold and watch the cost, recall, and review load.')}><div ref={box}>{v ? <RetrainInner d={v} /> : <Loading err={err} what={t('skor model', 'the model scores')} />}</div></Lab>
}

/** Pipeline CI dengan gerbang kualitas. */
export function GateLab() {
  const t = useT()
  const [pr, setPr] = useState(0.134), [roc, setRoc] = useState(0.849), [cmp, setCmp] = useState(false), [prod, setProd] = useState(0.134)
  const LIM = { pr_auc: 0.12, roc_auc: 0.8 }
  const fails = [...(pr < LIM.pr_auc ? [t(`pr_auc = ${fx(pr, 3)} di bawah batas 0,12`, `pr_auc = ${fx(pr, 3)} below the limit 0.12`)] : []), ...(roc < LIM.roc_auc ? [t(`roc_auc = ${fx(roc, 3)} di bawah batas 0,8`, `roc_auc = ${fx(roc, 3)} below the limit 0.8`)] : []),
    ...(cmp && pr < prod ? [t(`pr_auc ${fx(pr, 3)} lebih rendah dari model produksi (${fx(prod, 3)})`, `pr_auc ${fx(pr, 3)} is lower than the production model (${fx(prod, 3)})`)] : [])]
  const ok = fails.length === 0
  const steps = ['checkout', 'install', t('latih model', 'train model'), t('gerbang kualitas', 'quality gate'), t('test API', 'API tests'), 'docker build', 'deploy canary']
  const gate = 3
  return (
    <Lab title={t('Gerbang kualitas di pipeline CI', 'A quality gate in the CI pipeline')} desc={t('Setiap push menjalankan langkah-langkah ini. Kalau gerbang kualitas keluar dengan exit code 1, pipeline berhenti dan model lama tetap melayani pengguna.', 'Every push runs these steps. If the quality gate exits with code 1, the pipeline stops and the old model keeps serving users.')}>
      <LabBody>
        <div className="min-w-0 border-b border-line p-4 lg:border-b-0 lg:border-r">
          <div className="grid gap-1.5">
            {steps.map((s, i) => { const st = i < gate ? 'ok' : i === gate ? (ok ? 'ok' : 'bad') : ok ? 'ok' : 'skip'
              return <div key={i} className={`flex items-center gap-3 rounded-lg border px-3 py-2 text-[13px] ${st === 'bad' ? 'border-coral/60' : st === 'skip' ? 'border-line opacity-45' : 'border-line'} bg-[#0d1422]`}>
                <span className={`grid h-5 w-5 place-items-center rounded-full text-[11px] font-bold ${st === 'ok' ? 'bg-mint/80 text-[#0b1120]' : st === 'bad' ? 'bg-coral text-[#0b1120]' : 'bg-line2 text-soft'}`}>{st === 'ok' ? '✓' : st === 'bad' ? '✕' : '–'}</span>
                <span className="font-mono text-ink">{s}</span>{st === 'skip' && <span className="ml-auto text-[11.5px] text-mute">{t('dilewati', 'skipped')}</span>}
              </div> })}
          </div>
          <pre className="mt-3 overflow-x-auto rounded-lg border border-line bg-[#0d1422] p-2.5 font-mono text-[12px] leading-relaxed text-soft">{`$ python -m fraud.quality_gate
pr_auc: ${pr.toFixed(3)} (${t('batas', 'limit')} 0.12)
roc_auc: ${roc.toFixed(3)} (${t('batas', 'limit')} 0.8)
${ok ? t('LOLOS: model boleh dirilis', 'PASSED: the model may be released') : `${t('GAGAL', 'FAILED')}: ${fails.join('; ')}`}
$ echo $?
${ok ? 0 : 1}`}</pre>
        </div>
        <Side>
          <Slider label={t('PR-AUC model baru', 'New model PR-AUC')} value={pr} min={0.05} max={0.2} step={0.001} onChange={setPr} display={fx(pr, 3)} />
          <Slider label={t('ROC-AUC model baru', 'New model ROC-AUC')} value={roc} min={0.7} max={0.9} step={0.001} onChange={setRoc} display={fx(roc, 3)} />
          <Toggle checked={cmp} onChange={setCmp}>{t('Bandingkan juga dengan model produksi', 'Also compare with the production model')}</Toggle>
          {cmp && <Slider label={t('PR-AUC model produksi', 'Production model PR-AUC')} value={prod} min={0.1} max={0.18} step={0.001} onChange={setProd} display={fx(prod, 3)} />}
          <Chips className="mb-3"><Btn small onClick={() => { setPr(0.134); setRoc(0.849) }}>xgb_d3</Btn><Btn small onClick={() => { setPr(0.088); setRoc(0.801) }}>xgb_d8</Btn><Btn small onClick={() => { setPr(0.125); setRoc(0.83); setCmp(true); setProd(0.134) }}>{t('lolos batas, kalah dari produksi', 'clears limits, loses to production')}</Btn></Chips>
          <Readouts><Readout label="exit code" value={ok ? '0' : '1'} big /></Readouts>
          <Say>{ok ? t('Semua syarat terpenuhi: image dibangun dan model dirilis bertahap lewat canary.', 'Every condition is met: the image is built and the model is released gradually through a canary.')
            : t(<><Badge tone="bad">ditolak</Badge> Model buruk berhenti di CI dan tidak pernah sampai ke tahap build. Model yang sedang di produksi tetap melayani pengguna.</>, <><Badge tone="bad">rejected</Badge> The bad model stops in CI and never reaches the build step. The model currently in production keeps serving users.</>)}</Say>
          <Hint>{t('Batas tetap hanya menjamin model “tidak terlalu buruk”. Membandingkan dengan model produksi pada data uji yang sama mencegah rilis yang menurunkan kualitas.', 'Fixed limits only guarantee the model is “not too bad”. Comparing with the production model on the same test data prevents releases that lower quality.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}
