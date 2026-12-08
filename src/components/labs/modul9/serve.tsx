import { useEffect, useRef, useState } from 'react'
import { useLang, useT } from '../../../lib/i18n'
import { useVisible } from '../../../lib/canvas'
import { fx, nf } from '../../../lib/format'
import { loadFraudModel, type FraudModel } from '../../../lib/xgb'
import { Badge, Btn, Chips, Hint, Lab, LabBody, Readout, Readouts, Say, Side, Slider, Toggle } from '../../ui/Lab'

/** Memuat data atau model saat lab terlihat. */
export function useLoaded<T>(box: React.RefObject<HTMLElement | null>, load: () => Promise<T>) {
  const vis = useVisible(box)
  const [st, setSt] = useState<{ v: T | null; err: boolean }>({ v: null, err: false })
  useEffect(() => {
    if (!vis || st.v) return
    let live = true
    load().then(v => live && setSt({ v, err: false })).catch(() => live && setSt({ v: null, err: true }))
    return () => { live = false }
  }, [vis, st.v]) // eslint-disable-line react-hooks/exhaustive-deps
  return st
}
export function Loading({ err, what }: { err: boolean; what: string }) {
  const t = useT()
  return <div className="grid min-h-[280px] place-items-center p-6 text-center text-sm text-soft">{err ? t('Data gagal dimuat. Periksa koneksi lalu muat ulang halaman.', 'Failed to load the data. Check your connection, then reload the page.') : t(`Memuat ${what}…`, `Loading ${what}…`)}</div>
}

export const VERSION = { id: '20261206-053028', en: '20261208-073250' }
const THRESHOLD = 0.04
type F = { k: string; id: string; en: string; kind: 'float' | 'int' | 'bool'; gt?: number; ge?: number; le?: number }
const FIELDS: F[] = [
  { k: 'nominal', id: 'nominal', en: 'amount', kind: 'float', gt: 0, le: 1e9 },
  { k: 'jam', id: 'jam', en: 'hour', kind: 'int', ge: 0, le: 23 },
  { k: 'jarak', id: 'jarak_km', en: 'distance_km', kind: 'float', ge: 0, le: 20000 },
  { k: 'umur', id: 'umur_akun_hari', en: 'account_age_days', kind: 'int', ge: 0 },
  { k: 'frek', id: 'frek_24jam', en: 'txn_24h', kind: 'int', ge: 0, le: 1000 },
  { k: 'dev', id: 'device_baru', en: 'new_device', kind: 'bool' },
  { k: 'neg', id: 'negara_beda', en: 'foreign_country', kind: 'bool' },
]
type Vals = Record<string, string | boolean>
const NORMAL: Vals = { nominal: '150000', jam: '14', jarak: '3.2', umur: '800', frek: '2', dev: false, neg: false }
const SUS: Vals = { nominal: '9500000', jam: '2', jarak: '40', umur: '3', frek: '12', dev: true, neg: true }

/** Meniru validasi Pydantic v2 dan format galat 422 FastAPI. */
function validate(v: Vals, missing: string | null, lang: 'id' | 'en') {
  const errs: { loc: (string)[]; msg: string }[] = []
  for (const f of FIELDS) {
    const name = f[lang]
    if (f.k === missing) { errs.push({ loc: ['body', name], msg: 'Field required' }); continue }
    if (f.kind === 'bool') continue
    const raw = String(v[f.k]).trim(), x = Number(raw)
    if (raw === '' || !Number.isFinite(x)) { errs.push({ loc: ['body', name], msg: f.kind === 'int' ? 'Input should be a valid integer, unable to parse string as an integer' : 'Input should be a valid number, unable to parse string as a number' }); continue }
    if (f.kind === 'int' && !Number.isInteger(x)) { errs.push({ loc: ['body', name], msg: 'Input should be a valid integer, got a number with a fractional part' }); continue }
    if (f.gt !== undefined && !(x > f.gt)) errs.push({ loc: ['body', name], msg: `Input should be greater than ${f.gt}` })
    else if (f.ge !== undefined && !(x >= f.ge)) errs.push({ loc: ['body', name], msg: `Input should be greater than or equal to ${f.ge}` })
    else if (f.le !== undefined && !(x <= f.le)) errs.push({ loc: ['body', name], msg: `Input should be less than or equal to ${f.le === 1e9 ? '1000000000' : f.le}` })
  }
  return errs
}
const pretty = (o: unknown) => JSON.stringify(o, null, 2)

function ApiInner({ m }: { m: FraudModel }) {
  const t = useT(), lang = useLang()
  const [v, setV] = useState<Vals>(NORMAL), [missing, setMissing] = useState<string | null>(null), [val, setVal] = useState(true)
  const errs = validate(v, missing, lang)
  const nums = FIELDS.map(f => (f.k === missing ? 0 : f.kind === 'bool' ? (v[f.k] ? 1 : 0) : Number(v[f.k]) || 0))
  const p = m.predict(nums)
  const reject = val && errs.length > 0
  const body: Record<string, unknown> = {}
  for (const f of FIELDS) if (f.k !== missing) body[f[lang]] = f.kind === 'bool' ? v[f.k] : (Number.isFinite(Number(v[f.k])) && String(v[f.k]).trim() !== '' ? Number(v[f.k]) : v[f.k])
  const dec = p >= THRESHOLD ? 'review' : t('lolos', 'pass')
  const resp = reject ? { detail: errs.map(e => ({ type: 'value_error', loc: e.loc, msg: e.msg })) }
    : lang === 'id' ? { probabilitas_fraud: +p.toFixed(4), keputusan: dec, versi_model: VERSION.id } : { fraud_probability: +p.toFixed(4), decision: dec, model_version: VERSION.en }
  const set = (k: string, x: string | boolean) => setV(o => ({ ...o, [k]: x }))
  const preset = (o: Vals, miss: string | null = null) => { setV(o); setMissing(miss) }
  return (
    <LabBody>
      <div className="grid min-w-0 gap-3 border-b border-line p-4 lg:border-b-0 lg:border-r sm:grid-cols-2">
        <div>
          <div className="mb-1 font-mono text-[12px] text-soft">POST /predict</div>
          <pre className="m-0 max-h-[300px] overflow-auto rounded-lg border border-line bg-[#0d1422] p-2.5 font-mono text-[12px] leading-relaxed text-ink">{pretty(body)}</pre>
        </div>
        <div>
          <div className="mb-1 font-mono text-[12px]"><span className={reject ? 'text-coral' : 'text-mint'}>{reject ? '422 Unprocessable Entity' : '200 OK'}</span></div>
          <pre className={`m-0 max-h-[300px] overflow-auto rounded-lg border bg-[#0d1422] p-2.5 font-mono text-[12px] leading-relaxed text-ink ${reject ? 'border-coral/50' : 'border-mint/50'}`}>{pretty(resp)}</pre>
          {!reject && <div className="mt-2">
            <div className="relative h-2.5 rounded bg-line"><div className="absolute inset-y-0 left-0 rounded" style={{ width: `${Math.max(1, p * 100)}%`, background: p >= THRESHOLD ? '#ff7b7b' : '#47d7c3' }} /><div className="absolute -top-1 bottom-[-4px] border-l-2 border-sun" style={{ left: `${THRESHOLD * 100}%` }} /></div>
            <div className="mt-1 text-[11.5px] text-soft">threshold {fx(THRESHOLD, 2)} {t('(dari metadata model)', '(from the model metadata)')}</div>
          </div>}
        </div>
        <div className="grid gap-2 sm:col-span-2 sm:grid-cols-3">
          {FIELDS.filter(f => f.kind !== 'bool').map(f => <label key={f.k} className="text-[12px] text-soft"><span className="font-mono">{f[lang]}</span>
            <input value={String(v[f.k])} disabled={missing === f.k} onChange={e => set(f.k, e.target.value)} inputMode="decimal" spellCheck={false}
              className="mt-1 w-full rounded-[10px] border border-line2 bg-[#0d1422] px-3 py-2 font-mono text-[13px] text-ink outline-none focus:border-blue disabled:opacity-40" /></label>)}
        </div>
      </div>
      <Side>
        <Chips className="mb-3">
          <Btn small onClick={() => preset(NORMAL)}>{t('Transaksi biasa', 'Normal transaction')}</Btn>
          <Btn small onClick={() => preset(SUS)}>{t('Mencurigakan', 'Suspicious')}</Btn>
          <Btn small onClick={() => preset({ ...NORMAL, jam: '27' })}>{lang === 'id' ? 'jam = 27' : 'hour = 27'}</Btn>
          <Btn small onClick={() => preset({ ...NORMAL, nominal: '-50000' })}>{lang === 'id' ? 'nominal negatif' : 'negative amount'}</Btn>
          <Btn small onClick={() => preset(NORMAL, 'nominal')}>{t('field hilang', 'missing field')}</Btn>
        </Chips>
        <Toggle checked={!!v.dev} onChange={x => set('dev', x)}><span className="font-mono">{lang === 'id' ? 'device_baru' : 'new_device'}</span></Toggle>
        <Toggle checked={!!v.neg} onChange={x => set('neg', x)}><span className="font-mono">{lang === 'id' ? 'negara_beda' : 'foreign_country'}</span></Toggle>
        <Toggle checked={val} onChange={setVal}>{t('Validasi Pydantic aktif', 'Pydantic validation on')}</Toggle>
        <Say>{reject ? t(<>Request ditolak <b>sebelum</b> model dipanggil, dan pemanggil langsung tahu field mana yang salah.</>, <>The request is rejected <b>before</b> the model is called, and the caller knows straight away which field is wrong.</>)
          : !val && errs.length ? t(<><Badge tone="bad">diam-diam</Badge> Tanpa validasi, model tetap mengeluarkan angka ({fx(p, 4)}) untuk input yang mustahil. Angka itu kelihatan wajar, padahal tidak bermakna.</>, <><Badge tone="bad">silent</Badge> Without validation, the model still produces a number ({fx(p, 4)}) for an impossible input. It looks reasonable, but it means nothing.</>)
            : p >= THRESHOLD ? t('Skor di atas threshold, jadi transaksi dikirim ke review manual. Versi model ikut di respons supaya keputusan bisa dilacak.', 'The score is above the threshold, so the transaction goes to manual review. The model version is in the response so the decision can be traced.')
              : t('Skor di bawah threshold, transaksi lolos. Coba naikkan nominal, ubah jam ke dini hari, atau nyalakan device baru.', 'The score is below the threshold, so the transaction passes. Try raising the amount, moving the hour to the early morning, or turning on a new device.')}</Say>
        <Hint>{t('Skornya dihitung oleh 300 pohon XGBoost dari model.json mini-project, dievaluasi di browser. Hasilnya sama dengan predict_proba di Python (selisih di bawah 0,000001). Pesan galatnya meniru format FastAPI.', 'The score is computed by the 300 XGBoost trees from the mini-project’s model.json, evaluated in your browser. It matches predict_proba in Python (differences below 0.000001). The error messages mimic FastAPI’s format.')}</Hint>
      </Side>
    </LabBody>
  )
}
export function ApiLab() {
  const t = useT(), box = useRef<HTMLDivElement>(null), { v, err } = useLoaded(box, loadFraudModel)
  return <Lab title={t('Coba API prediksi fraud', 'Try the fraud prediction API')} desc={t('Isi transaksi, lalu lihat request dan respons persis seperti yang dikirim dan diterima aplikasi lain. Modelnya model XGBoost sungguhan dari mini-project.', 'Fill in a transaction, then see the request and response exactly as another app would send and receive them. The model is the real XGBoost model from the mini-project.')}><div ref={box}>{v ? <ApiInner m={v} /> : <Loading err={err} what={t('model (94 KB)', 'the model (94 KB)')} />}</div></Lab>
}

/** Biaya tetap per request lawan biaya per transaksi, dari dua pengukuran TestClient. */
export function BatchLab() {
  const t = useT()
  const o = 4.1818, c = 0.01818 /* ms: dari 4,20 ms (1 transaksi) dan 6,0 ms (100 transaksi) */
  const [b, setB] = useState(100), [rps, setRps] = useState(2000)
  const tReq = o + c * b, per = tReq / b, thr = (1000 / tReq) * b
  const workers = Math.ceil(rps / thr)
  const W = 560, H = 220, L = 52, B = 30, maxB = 500, X = (x: number) => L + (Math.log10(x) / Math.log10(maxB)) * (W - L - 12), Y = (ms: number) => H - B - (Math.log10(ms / 0.02) / Math.log10(5 / 0.02)) * (H - B - 12)
  const path = Array.from({ length: 120 }, (_, i) => { const x = Math.pow(maxB, i / 119); return `${i ? 'L' : 'M'}${X(x).toFixed(1)},${Y((o + c * x) / x).toFixed(1)}` }).join('')
  return (
    <Lab title={t('Batching: biaya tetap dibagi bersama', 'Batching: sharing the fixed cost')} desc={t('Setiap request punya biaya tetap (HTTP, validasi, DataFrame, memanggil model) dan biaya kecil per transaksi. Model sederhana dari dua pengukuran di mesin uji modul: 4,20 ms untuk 1 transaksi dan 6,0 ms untuk 100.', 'Every request has a fixed cost (HTTP, validation, the DataFrame, calling the model) and a small cost per transaction. A simple model from two measurements on the module’s test machine: 4.20 ms for 1 transaction and 6.0 ms for 100.')}>
      <LabBody>
        <div className="min-w-0 border-b border-line p-3 lg:border-b-0 lg:border-r">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={t('Waktu per transaksi terhadap ukuran batch', 'Time per transaction against batch size')}>
            {[0.05, 0.1, 0.5, 1, 5].map(v => <g key={v}><line x1={L} x2={W - 12} y1={Y(v)} y2={Y(v)} stroke="#22304a" /><text x={L - 6} y={Y(v) + 4} fill="#6f7f9c" fontSize="10" textAnchor="end">{fx(v, v < 0.1 ? 2 : v < 1 ? 1 : 0)} ms</text></g>)}
            {[1, 10, 100, 500].map(v => <text key={v} x={X(v)} y={H - B + 15} fill="#6f7f9c" fontSize="10" textAnchor="middle">{v}</text>)}
            <text x={(W + L) / 2} y={H - 2} fill="#9aa8c2" fontSize="11" textAnchor="middle">{t('transaksi per request (skala log)', 'transactions per request (log scale)')}</text>
            <path d={path} fill="none" stroke="#47d7c3" strokeWidth={2.4} />
            <circle cx={X(1)} cy={Y(4.2)} r={4} fill="#ffcf6b" /><circle cx={X(100)} cy={Y(0.06)} r={4} fill="#ffcf6b" />
            <circle cx={X(b)} cy={Y(per)} r={6} fill="#7aa2ff" />
          </svg>
          <div className="mt-1 text-[11.5px] text-soft"><i className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-sun" />{t('titik pengukuran', 'measured points')}</div>
        </div>
        <Side>
          <Slider label={t('Transaksi per request', 'Transactions per request')} value={b} min={1} max={500} step={1} onChange={setB} />
          <Slider label={t('Kebutuhan (transaksi per detik)', 'Demand (transactions per second)')} value={rps} min={100} max={20000} step={100} onChange={setRps} />
          <Readouts>
            <Readout label={t('waktu per request', 'time per request')} value={`${fx(tReq, 2)} ms`} />
            <Readout label={t('per transaksi', 'per transaction')} value={`${fx(per, 3)} ms`} big sub={`${fx(4.2 / per, 0)}× ${t('lebih efisien', 'more efficient')}`} />
          </Readouts>
          <Readouts><Readout label={t('pekerja yang dibutuhkan', 'workers needed')} value={nf(workers)} sub={`${nf(Math.round(thr))} ${t('transaksi/detik per pekerja', 'transactions/s per worker')}`} /></Readouts>
          <Say>{b === 1 ? t('Satu transaksi per request: hampir seluruh waktu habis untuk biaya tetap. Cocok untuk keputusan saat pembayaran, asal latency dipantau.', 'One transaction per request: almost all the time goes to the fixed cost. Right for decisions at payment time, as long as latency is monitored.')
            : t(<>Satu request berisi {b} transaksi butuh {fx(tReq, 1)} ms. Untuk skor jutaan pelanggan setiap malam, batch jauh lebih murah. Tapi transaksi pertama harus menunggu batch-nya penuh, jadi batch tidak cocok untuk keputusan real-time.</>, <>One request with {b} transactions takes {fx(tReq, 1)} ms. For scoring millions of customers every night, batch is far cheaper. But the first transaction has to wait for its batch to fill, so batch does not suit real-time decisions.</>)}</Say>
          <Hint>{t('Model garis lurus ini hanya ilustrasi dari dua titik. Angka nyata bergantung pada mesin, jumlah worker, dan ukuran model.', 'This straight-line model is just an illustration from two points. Real numbers depend on the machine, the number of workers, and the model size.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}
