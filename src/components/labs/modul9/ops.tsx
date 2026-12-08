import { useEffect, useState } from 'react'
import { useLang, useT } from '../../../lib/i18n'
import { fx, nf } from '../../../lib/format'
import { Badge, Btn, Chips, Hint, Lab, LabBody, Readout, Readouts, Say, Side, Slider } from '../../ui/Lab'

/** Siklus hidup model: setiap tahap, kegagalan khasnya, dan pencegahannya. */
export function LifecycleLab() {
  const t = useT()
  const S = [
    { n: t('Data', 'Data'), fail: t('Data latih berbeda dari data produksi, atau ada kebocoran label.', 'Training data differs from production data, or labels leak in.'), fix: t('Versi dan hash data, validasi data sebelum training.', 'Data versions and hashes, data validation before training.'), part: 2 },
    { n: 'Training', fail: t('Hasil terbaik tidak bisa diulang karena parameternya tidak tercatat.', 'The best result cannot be reproduced because its parameters were not recorded.'), fix: t('Experiment tracking: parameter, metrik, versi data dan kode.', 'Experiment tracking: parameters, metrics, data and code versions.'), part: 2 },
    { n: t('Evaluasi', 'Evaluation'), fail: t('Metrik yang dipilih tidak mencerminkan biaya bisnis.', 'The chosen metric does not reflect the business cost.'), fix: t('Metrik yang tepat (PR-AUC, biaya), gerbang kualitas.', 'The right metric (PR-AUC, cost), a quality gate.'), part: 7 },
    { n: 'Registry', fail: t('Threshold dan daftar fitur terpisah dari modelnya.', 'The threshold and feature list are separated from the model.'), fix: t('Paket model dengan metadata dan versi; status staging/production.', 'A model package with metadata and a version; staging/production status.'), part: 3 },
    { n: 'Deploy', fail: t('Model baru yang lebih buruk langsung dipakai semua pengguna; input mustahil masuk ke model.', 'A worse new model goes straight to every user; impossible inputs reach the model.'), fix: t('Validasi API, Docker, shadow dan canary, rollback.', 'API validation, Docker, shadow and canary, rollback.'), part: 4 },
    { n: 'Monitoring', fail: t('Model menua diam-diam: tidak ada error, prediksi pelan-pelan memburuk.', 'The model ages silently: no errors, the predictions slowly get worse.'), fix: t('PSI, metrik operasional seperti porsi review, performa saat label datang.', 'PSI, operational metrics such as the review share, performance once labels arrive.'), part: 6 },
  ]
  const [i, setI] = useState(5)
  const R = 92, cx = 150, cy = 120
  return (
    <Lab title={t('Siklus hidup model di produksi', 'The life cycle of a model in production')} desc={t('Model di produksi berputar terus: data, training, evaluasi, registry, deploy, monitoring, lalu kembali ke data saat dunia berubah. Klik sebuah tahap untuk melihat kegagalan khasnya.', 'A model in production keeps cycling: data, training, evaluation, registry, deploy, monitoring, then back to data when the world changes. Click a stage to see its typical failure.')}>
      <LabBody>
        <div className="min-w-0 border-b border-line p-3 lg:border-b-0 lg:border-r">
          <svg viewBox="0 0 300 240" className="mx-auto w-full max-w-[420px]" role="img" aria-label={t('Diagram siklus hidup model', 'Model life cycle diagram')}>
            <circle cx={cx} cy={cy} r={R} fill="none" stroke="#22304a" strokeWidth={2} strokeDasharray="6 5" />
            {S.map((s, k) => {
              const a = -Math.PI / 2 + (k / S.length) * 2 * Math.PI, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a)
              return <g key={k} onClick={() => setI(k)} style={{ cursor: 'pointer' }}>
                <circle cx={x} cy={y} r={k === i ? 27 : 24} fill={k === i ? '#7aa2ff' : '#141d30'} stroke={k === i ? '#7aa2ff' : '#2a3a5c'} strokeWidth={2} />
                <text x={x} y={y + 4} fill={k === i ? '#0b1120' : '#c9d4ea'} fontSize="10.5" fontWeight={600} textAnchor="middle">{s.n}</text>
              </g>
            })}
            <text x={cx} y={cy + 4} fill="#6f7f9c" fontSize="11" textAnchor="middle">{t('berulang', 'repeats')}</text>
          </svg>
        </div>
        <Side>
          <Chips className="mb-3">{S.map((s, k) => <Btn key={k} small active={k === i} onClick={() => setI(k)}>{s.n}</Btn>)}</Chips>
          <div className="mb-3 rounded-xl border border-coral/40 bg-[#0d1422] p-3 text-[13.5px]"><Badge tone="bad">{t('kegagalan', 'failure')}</Badge><div className="mt-1.5 text-ink">{S[i].fail}</div></div>
          <div className="mb-3 rounded-xl border border-mint/40 bg-[#0d1422] p-3 text-[13.5px]"><Badge>{t('pencegahan', 'prevention')}</Badge><div className="mt-1.5 text-ink">{S[i].fix}</div></div>
          <Hint>{t(`Dibahas di Bagian ${S[i].part}.`, `Covered in Part ${S[i].part}.`)}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}

async function sha12(s: string) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 12)
}
/** Tabel run seperti mlflow.search_runs, plus hash data yang dihitung langsung. */
export function TrackingLab() {
  const t = useT(), lang = useLang()
  const RUNS = [
    { run: 'xgb_d3', depth: 3, lr: 0.1, n: 300, pr: 0.134, roc: 0.849, th: 0.04, cost: 117.0 },
    { run: 'xgb_d5', depth: 5, lr: 0.05, n: 400, pr: 0.115, roc: 0.844, th: 0.02, cost: 119.4 },
    { run: 'xgb_d8', depth: 8, lr: 0.1, n: 400, pr: 0.088, roc: 0.801, th: 0.01, cost: 145.3 },
  ]
  const [key, setKey] = useState<'pr' | 'roc' | 'cost'>('pr')
  const sorted = [...RUNS].sort((a, b) => (key === 'cost' ? a.cost - b.cost : b[key] - a[key]))
  const head = lang === 'id' ? 'nominal,jam,jarak_km,fraud' : 'amount,hour,distance_km,fraud'
  const base = `${head}\n150000,14,3.2,0\n9500000,2,40.0,1\n87000,9,1.1,0\n230000,21,6.4,0`
  const [csv, setCsv] = useState(base), [h0, setH0] = useState(''), [h, setH] = useState('')
  useEffect(() => { sha12(base).then(setH0) }, [base])
  useEffect(() => { let live = true; sha12(csv).then(x => live && setH(x)); return () => { live = false } }, [csv])
  useEffect(() => { setCsv(base) }, [base])
  return (
    <Lab title={t('Buku catatan eksperimen', 'An experiment notebook')} desc={t('Tiga run dari train.py, seperti hasil mlflow.search_runs. Di bawahnya, sidik jari data: ubah satu karakter dan hash-nya berubah total.', 'Three runs from train.py, as returned by mlflow.search_runs. Below them, a data fingerprint: change one character and the hash changes completely.')}>
      <LabBody>
        <div className="min-w-0 border-b border-line p-4 lg:border-b-0 lg:border-r">
          <div className="overflow-x-auto"><table className="w-full min-w-[460px] text-[12.5px]">
            <thead><tr className="text-left text-soft"><th className="py-1 pr-2">run</th><th className="pr-2">depth</th><th className="pr-2">lr</th><th className="pr-2">pr_auc</th><th className="pr-2">roc_auc</th><th className="pr-2">threshold</th><th>{t('biaya val', 'val cost')}</th></tr></thead>
            <tbody className="font-mono">{sorted.map((r, k) => <tr key={r.run} className={`border-t border-line ${k === 0 ? 'text-mint' : 'text-ink'}`}><td className="py-1">{r.run}</td><td>{r.depth}</td><td>{r.lr}</td><td>{fx(r.pr, 3)}</td><td>{fx(r.roc, 3)}</td><td>{fx(r.th, 2)}</td><td>Rp{fx(r.cost, 1)} {t('jt', 'M')}</td></tr>)}</tbody>
          </table></div>
          <div className="mt-4 text-[12.5px] font-semibold text-soft">{t('Data (CSV)', 'Data (CSV)')}</div>
          <textarea value={csv} onChange={e => setCsv(e.target.value)} rows={5} spellCheck={false} aria-label="CSV"
            className="mt-1 w-full rounded-[10px] border border-line2 bg-[#0d1422] px-3 py-2 font-mono text-[12.5px] text-ink outline-none focus:border-blue" />
        </div>
        <Side>
          <Chips className="mb-3"><Btn small active={key === 'pr'} onClick={() => setKey('pr')}>{t('urutkan PR-AUC', 'sort by PR-AUC')}</Btn><Btn small active={key === 'roc'} onClick={() => setKey('roc')}>ROC-AUC</Btn><Btn small active={key === 'cost'} onClick={() => setKey('cost')}>{t('biaya', 'cost')}</Btn></Chips>
          <Readouts>
            <Readout label={t('hash awal', 'original hash')} value={<span className="font-mono text-[15px]">{h0}</span>} />
            <Readout label={t('hash sekarang', 'current hash')} value={<span className={`font-mono text-[15px] ${h === h0 ? 'text-mint' : 'text-coral'}`}>{h}</span>} />
          </Readouts>
          <Say>{h && h !== h0 ? t(<><Badge tone="bad">data berubah</Badge> Satu perubahan kecil saja menghasilkan hash yang sama sekali berbeda. Kalau dua model punya hash data berbeda, metriknya tidak bisa dibandingkan begitu saja.</>, <><Badge tone="bad">data changed</Badge> Even a tiny change gives a completely different hash. If two models have different data hashes, their metrics cannot simply be compared.</>)
            : t('Model paling dangkal (depth 3) terbaik di semua metrik; model terdalam overfit. Catatan seperti ini mencegah keputusan berdasarkan ingatan. Coba ubah satu angka di CSV.', 'The shallowest model (depth 3) is best on every metric; the deepest one overfits. Records like these stop decisions being made from memory. Try changing one number in the CSV.')}</Say>
          <Hint>{t('Hash dihitung dengan SHA-256 di browser, 12 karakter pertama, sama seperti train.py yang menghitung hash dari CSV data latih.', 'The hash is computed with SHA-256 in your browser, first 12 characters, just as train.py hashes the CSV of the training data.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}

/** Strategi rilis: berapa transaksi terkena model buruk sebelum masalahnya ketahuan dan di-rollback. */
export function RolloutLab() {
  const t = useT()
  const [strat, setStrat] = useState<'direct' | 'bluegreen' | 'canary' | 'shadow'>('canary'), [share, setShare] = useState(5), [traffic, setTraffic] = useState(10000), [need, setNeed] = useState(2000)
  const rollback = { direct: 0.5, bluegreen: 1 / 60, canary: 1 / 60, shadow: 0 }[strat] /* jam: deploy ulang lawan alihkan trafik */
  const s = strat === 'canary' ? share / 100 : strat === 'shadow' ? 1 : 1
  const detectH = need / (s * traffic) + 0.25                   // waktu kumpul sampel + jeda dasbor
  const decide = strat === 'shadow' ? 0 : s
  const affected = Math.round(decide * traffic * (detectH + rollback))
  const N = { direct: t('Langsung ganti', 'Replace directly'), bluegreen: 'Blue-green', canary: 'Canary', shadow: 'Shadow' }
  return (
    <Lab title={t('Rilis bertahap: siapa yang terkena model buruk?', 'Gradual release: who gets hit by a bad model?')} desc={t('Andaikan model baru ternyata buruk. Masalahnya baru ketahuan setelah terkumpul cukup transaksi di versi baru, lalu butuh waktu untuk rollback. Model ilustratif dan sederhana.', 'Suppose the new model turns out to be bad. The problem is only noticed after enough transactions on the new version have been collected, and then rolling back takes time. A simple, illustrative model.')}>
      <LabBody>
        <div className="min-w-0 border-b border-line p-4 lg:border-b-0 lg:border-r">
          <div className="mb-2 text-[12.5px] text-soft">{t('Pembagian keputusan saat rilis', 'How decisions are split during the release')}</div>
          <div className="flex h-10 overflow-hidden rounded-lg">
            <div className="grid place-items-center text-[12px] font-semibold text-[#0b1120]" style={{ width: `${(1 - decide) * 100}%`, background: '#7aa2ff' }}>{decide < 1 ? t('model lama', 'old model') : ''}</div>
            <div className="grid place-items-center text-[12px] font-semibold text-[#0b1120]" style={{ width: `${decide * 100}%`, background: '#ff7b7b' }}>{decide > 0.08 ? t('model baru', 'new model') : ''}</div>
          </div>
          {strat === 'shadow' && <div className="mt-2 rounded-lg border border-dashed border-violet/60 p-2 text-[12.5px] text-violet">{t('Model baru menerima salinan 100% trafik, tapi keputusannya tidak dipakai.', 'The new model gets a copy of 100% of traffic, but its decisions are not used.')}</div>}
          <div className="mt-4 grid gap-2 text-[13px]">
            <div className="flex justify-between gap-3"><span className="text-soft">{t('waktu sampai masalah ketahuan', 'time until the problem is noticed')}</span><b className="font-mono text-ink">{detectH < 1 ? `${fx(detectH * 60, 0)} ${t('menit', 'min')}` : `${fx(detectH, 1)} ${t('jam', 'h')}`}</b></div>
            <div className="flex justify-between gap-3"><span className="text-soft">{t('waktu rollback', 'rollback time')}</span><b className="font-mono text-ink">{strat === 'shadow' ? '–' : rollback < 0.1 ? `± 1 ${t('menit', 'min')}` : `± 30 ${t('menit', 'min')}`}</b></div>
          </div>
        </div>
        <Side>
          <Chips className="mb-3">{(['direct', 'bluegreen', 'canary', 'shadow'] as const).map(k => <Btn key={k} small active={strat === k} onClick={() => setStrat(k)}>{N[k]}</Btn>)}</Chips>
          {strat === 'canary' && <Slider label={t('Porsi trafik canary', 'Canary traffic share')} value={share} min={1} max={50} step={1} onChange={setShare} display={`${share}%`} />}
          <Slider label={t('Trafik (transaksi per jam)', 'Traffic (transactions per hour)')} value={traffic} min={1000} max={50000} step={1000} onChange={setTraffic} />
          <Slider label={t('Transaksi yang dibutuhkan untuk yakin ada masalah', 'Transactions needed to be sure there is a problem')} value={need} min={200} max={10000} step={100} onChange={setNeed} />
          <Readouts><Readout label={t('transaksi diputuskan model buruk', 'transactions decided by the bad model')} value={nf(affected)} big /></Readouts>
          <Say>{strat === 'shadow' ? t('Nol transaksi terdampak, karena keputusan model baru belum dipakai. Masalahnya juga cepat ketahuan karena model baru melihat seluruh trafik.', 'Zero transactions are affected, because the new model’s decisions are not used yet. The problem is also spotted quickly because the new model sees all of the traffic.')
            : strat === 'canary' ? t(<>Canary memperlambat deteksi ({fx(detectH, 1)} jam), tapi jumlah yang terdampak kira-kira sebesar sampel yang dibutuhkan untuk mendeteksinya. Coba ubah porsinya: angkanya hampir tidak berubah, sedangkan waktunya berubah besar.</>, <>Canary slows detection down ({fx(detectH, 1)} h), but the number affected is roughly the size of the sample needed to detect it. Try changing the share: the number barely moves, while the time changes a lot.</>)
              : strat === 'bluegreen' ? t('Blue-green tetap mengirim semua trafik ke model baru, tapi rollback-nya hanya mengalihkan trafik, sehingga jauh lebih cepat daripada deploy ulang.', 'Blue-green still sends all traffic to the new model, but rolling back only switches traffic, so it is far faster than redeploying.')
                : t('Semua pengguna langsung terkena, dan rollback harus menunggu deploy ulang.', 'Every user is hit at once, and rolling back has to wait for a redeploy.')}</Say>
          <Hint>{t('Urutan umum untuk model fraud: shadow dulu untuk membuktikan model baru tidak lebih buruk, lalu canary, lalu naikkan bertahap.', 'A common order for fraud models: shadow first to show the new model is not worse, then canary, then ramp up gradually.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}
