import { useRef, useState } from 'react'
import { useLang, useT } from '../../../lib/i18n'
import { fx, nf } from '../../../lib/format'
import { loadJson } from '../../../lib/xgb'
import { Badge, Btn, Chips, Hint, Lab, LabBody, Legend, Readout, Readouts, Say, Side, Slider, Toggle } from '../../ui/Lab'
import { Loading, useLoaded } from '../modul9/serve'

const pct = (x: number, d = 1) => `${fx(x * 100, d)}%`
type Seg = { n: number; pos: number; fraud_value: number; tp: number[]; fp: number[]; tpv: number[] }
type Audit = { thresholds: number[]; seg: Record<'all' | 'new' | 'old' | 'night' | 'day', Seg> }
const loadAudit = () => loadJson<Audit>('audit.json')

/** Kebijakan keputusan bertingkat di atas skor model fraud Modul 9. */
function PolicyInner({ d }: { d: Audit }) {
  const t = useT()
  const T = d.thresholds, S = d.seg.all
  const [a, setA] = useState(T.indexOf(0.02)), [b, setB] = useState(T.indexOf(0.1)), [c, setC] = useState(T.indexOf(0.5)), [otp, setOtp] = useState(0.8)
  const ia = Math.min(a, b), ib = Math.max(a, b, ia), ic = Math.max(c, ib)
  const neg = S.n - S.pos
  const tier = (lo: number, hi: number | null) => {
    const tp = S.tp[lo] - (hi === null ? 0 : S.tp[hi]), fp = S.fp[lo] - (hi === null ? 0 : S.fp[hi]), tv = S.tpv[lo] - (hi === null ? 0 : S.tpv[hi])
    return { tp, fp, tv, share: (tp + fp) / S.n }
  }
  const O = tier(ia, ib), R = tier(ib, ic), X = tier(ic, null)
  const prevented = (R.tv + X.tv + otp * O.tv) / S.fraud_value
  const honestHit = (O.fp + R.fp + X.fp) / neg
  const rows = [
    { n: t('Lolos', 'Pass'), c: '#47d7c3', share: 1 - O.share - R.share - X.share, fp: neg - O.fp - R.fp - X.fp, tp: S.pos - O.tp - R.tp - X.tp },
    { n: t('Verifikasi OTP', 'OTP check'), c: '#7aa2ff', ...O }, { n: t('Review manual', 'Manual review'), c: '#ffcf6b', ...R }, { n: t('Tolak', 'Reject'), c: '#ff7b7b', ...X },
  ]
  return (
    <LabBody>
      <div className="min-w-0 border-b border-line p-4 lg:border-b-0 lg:border-r">
        {[{ k: t('pembeli jujur', 'honest buyers'), tot: neg, f: (r: typeof rows[0]) => r.fp }, { k: t('transaksi fraud', 'fraud transactions'), tot: S.pos, f: (r: typeof rows[0]) => r.tp }].map(g => <div key={g.k} className="mb-4">
          <div className="mb-1 text-[12.5px] text-soft">{g.k} ({nf(g.tot)})</div>
          <div className="flex h-8 overflow-hidden rounded-lg">{rows.map(r => <div key={r.n} title={`${r.n}: ${nf(g.f(r))}`} style={{ width: `${(g.f(r) / g.tot) * 100}%`, background: r.c }} />)}</div>
        </div>)}
        <div className="overflow-x-auto"><table className="w-full min-w-[420px] text-[12.5px]">
          <thead><tr className="text-left text-soft"><th className="py-1 pr-2">{t('tingkat', 'tier')}</th><th className="pr-2">{t('porsi transaksi', 'share of transactions')}</th><th className="pr-2">{t('pembeli jujur', 'honest buyers')}</th><th>fraud</th></tr></thead>
          <tbody className="font-mono">{rows.map(r => <tr key={r.n} className="border-t border-line text-ink"><td className="py-1 font-sans"><i className="mr-1.5 inline-block h-2.5 w-2.5 rounded" style={{ background: r.c }} />{r.n}</td><td>{pct(r.share, 2)}</td><td>{nf(r.fp)}</td><td>{nf(r.tp)}</td></tr>)}</tbody>
        </table></div>
      </div>
      <Side>
        <Slider label={t('Mulai OTP dari skor', 'OTP from score')} value={a} min={0} max={T.length - 1} step={1} onChange={setA} display={fx(T[ia], 3)} />
        <Slider label={t('Review manual dari skor', 'Manual review from score')} value={b} min={0} max={T.length - 1} step={1} onChange={setB} display={fx(T[ib], 3)} />
        <Slider label={t('Tolak dari skor', 'Reject from score')} value={c} min={0} max={T.length - 1} step={1} onChange={setC} display={fx(T[ic], 3)} />
        <Slider label={t('Penipu yang gagal OTP (asumsi)', 'Fraudsters who fail OTP (assumption)')} value={otp} min={0} max={1} step={0.05} onChange={setOtp} display={pct(otp, 0)} />
        <Readouts>
          <Readout label={t('nilai fraud tercegah', 'fraud value prevented')} value={pct(prevented)} big />
          <Readout label={t('porsi review', 'review share')} value={<span className={R.share > 0.03 ? 'text-coral' : ''}>{pct(R.share, 2)}</span>} sub={t('batas 3%', 'limit 3%')} />
        </Readouts>
        <Say>{R.share > 0.03 ? t(<><Badge tone="bad">melebihi kapasitas</Badge> Review manual lebih dari 3% transaksi. Naikkan ambang review, atau alihkan skor sedang ke OTP.</>, <><Badge tone="bad">over capacity</Badge> Manual review exceeds 3% of transactions. Raise the review threshold, or move medium scores to OTP.</>)
          : t(<>{pct(honestHit, 1)} pembeli jujur merasakan langkah tambahan, sebagian besar hanya OTP. Skor model bukan keputusan; keputusannya adalah kebijakan bisnis yang memakai skor.</>, <>{pct(honestHit, 1)} of honest buyers face an extra step, mostly just an OTP. The model’s score is not the decision; the decision is a business policy that uses the score.</>)}</Say>
        <Hint>{t('Skor dihitung di Python dengan model fraud Modul 9 pada 200.000 transaksi (seed 10). “Penipu yang gagal OTP” adalah asumsi ilustratif: penipu yang tidak memegang ponsel korban berhenti di sini.', 'Scores were computed in Python with the Module 9 fraud model on 200,000 transactions (seed 10). “Fraudsters who fail OTP” is an illustrative assumption: fraudsters without the victim’s phone stop here.')}</Hint>
      </Side>
    </LabBody>
  )
}
export function PolicyLab() {
  const t = useT(), box = useRef<HTMLDivElement>(null), { v, err } = useLoaded(box, loadAudit)
  return <Lab title={t('Kebijakan keputusan bertingkat', 'A tiered decision policy')} desc={t('Atur tiga ambang skor: verifikasi OTP, review manual, dan tolak. Lihat siapa yang terkena setiap tingkat, pembeli jujur maupun penipu.', 'Set three score thresholds: an OTP check, manual review, and reject. See who lands in each tier, honest buyers and fraudsters alike.')}><div ref={box}>{v ? <PolicyInner d={v} /> : <Loading err={err} what={t('hasil audit', 'the audit results')} />}</div></Lab>
}

/** Audit fairness per segmen dari model fraud Modul 9, dengan opsi threshold per segmen. */
function FairInner({ d }: { d: Audit }) {
  const t = useT()
  const T = d.thresholds, base = T.indexOf(0.04)
  const [pair, setPair] = useState<'age' | 'time'>('age'), [ti, setTi] = useState(base), [split, setSplit] = useState(false), [tj, setTj] = useState(base)
  const [ka, kb] = pair === 'age' ? (['new', 'old'] as const) : (['night', 'day'] as const)
  const name = { new: t('akun baru (< 30 hari)', 'new account (< 30 days)'), old: t('akun lama (≥ 30 hari)', 'old account (≥ 30 days)'), night: t('malam (00–05)', 'night (00–05)'), day: t('siang/sore', 'day/evening') }
  const m = (k: 'new' | 'old' | 'night' | 'day', i: number) => { const s = d.seg[k], neg = s.n - s.pos; return { fpr: s.fp[i] / neg, rec: s.tp[i] / s.pos, prec: s.tp[i] / Math.max(1, s.tp[i] + s.fp[i]), base: s.pos / s.n, n: s.n } }
  const A = m(ka, split ? tj : ti), B = m(kb, ti)
  const metrics = [{ k: 'FPR', a: A.fpr, b: B.fpr, max: 0.3 }, { k: 'recall', a: A.rec, b: B.rec, max: 1 }, { k: 'precision', a: A.prec, b: B.prec, max: 0.3 }]
  return (
    <LabBody>
      <div className="min-w-0 border-b border-line p-4 lg:border-b-0 lg:border-r">
        <div className="grid gap-4">
          {metrics.map(x => <div key={x.k}>
            <div className="mb-1 flex justify-between text-[12.5px]"><b className="text-ink">{x.k}</b><span className="font-mono text-soft">{pct(x.a)} · {pct(x.b)} {x.k === 'FPR' && <span className="text-sun">({fx(x.a / Math.max(1e-9, x.b), 1)}×)</span>}</span></div>
            {[[x.a, '#ff7b7b'], [x.b, '#7aa2ff']].map(([v, c], i) => <div key={i} className="mb-1 h-3 rounded bg-line"><div className="h-3 rounded" style={{ width: `${Math.min(100, ((v as number) / x.max) * 100)}%`, background: c as string }} /></div>)}
          </div>)}
        </div>
        <div className="mt-3"><Legend items={[['#ff7b7b', `${name[ka]} · fraud ${pct(A.base, 2)}`], ['#7aa2ff', `${name[kb]} · fraud ${pct(B.base, 2)}`]]} /></div>
      </div>
      <Side>
        <Chips className="mb-3"><Btn small active={pair === 'age'} onClick={() => setPair('age')}>{t('Umur akun', 'Account age')}</Btn><Btn small active={pair === 'time'} onClick={() => setPair('time')}>{t('Jam transaksi', 'Transaction hour')}</Btn></Chips>
        <Slider label={t('Threshold review', 'Review threshold')} value={ti} min={0} max={T.length - 1} step={1} onChange={setTi} display={fx(T[ti], 3)} />
        <Toggle checked={split} onChange={setSplit}>{t('Threshold terpisah untuk segmen merah', 'A separate threshold for the red segment')}</Toggle>
        {split && <Slider label={t('Threshold segmen merah', 'Red segment threshold')} value={tj} min={0} max={T.length - 1} step={1} onChange={setTj} display={fx(T[tj], 3)} />}
        <Readouts><Readout label={t('rasio FPR', 'FPR ratio')} value={`${fx(A.fpr / Math.max(1e-9, B.fpr), 2)}×`} big /><Readout label={t('selisih precision', 'precision gap')} value={`${fx(Math.abs(A.prec - B.prec) * 100, 1)} pt`} /></Readouts>
        <Say>{split ? t('Threshold terpisah mendekatkan FPR, tapi recall dan precision segmen merah ikut bergeser. Menyamakan satu metrik hampir pasti menggeser metrik lain, karena tingkat fraud dasarnya berbeda.', 'A separate threshold brings the FPRs closer, but the red segment’s recall and precision shift too. Equalizing one metric almost certainly moves another, because the base fraud rates differ.')
          : t(<>Precision hampir sama: adil dari sisi tim review. FPR berbeda {fx(A.fpr / Math.max(1e-9, B.fpr), 1)} kali: tidak adil dari sisi pembeli jujur. Keduanya benar sekaligus, dan memilih definisi adil adalah keputusan bisnis, hukum, dan etika.</>, <>Precision is almost the same: fair from the review team’s view. FPR differs by {fx(A.fpr / Math.max(1e-9, B.fpr), 1)} times: unfair from the honest buyer’s view. Both are true at once, and choosing a definition of fairness is a business, legal, and ethical decision.</>)}</Say>
        <Hint>{t('Angka persis dari fairness.py: model fraud Modul 9 pada 200.000 transaksi. Pada threshold 0,04: FPR akun baru 11,7% lawan 6,1%, malam 12,8% lawan 4,9%.', 'Exact numbers from fairness.py: the Module 9 fraud model on 200,000 transactions. At a threshold of 0.04: new-account FPR 11.7% versus 6.1%, night 12.8% versus 4.9%.')}</Hint>
      </Side>
    </LabBody>
  )
}
export function FairnessLab() {
  const t = useT(), box = useRef<HTMLDivElement>(null), { v, err } = useLoaded(box, loadAudit)
  return <Lab title={t('Audit fairness per segmen', 'A per-segment fairness audit')} desc={t('Metrik keseluruhan bisa menyembunyikan beban yang tidak merata. Bandingkan FPR (pembeli jujur yang ikut ditahan), recall, dan precision antar segmen.', 'Overall metrics can hide an uneven burden. Compare FPR (honest buyers who get held), recall, and precision across segments.')}><div ref={box}>{v ? <FairInner d={v} /> : <Loading err={err} what={t('hasil audit', 'the audit results')} />}</div></Lab>
}

/** Masking data pribadi dengan regex yang sama seperti pii.py. */
export function PiiLab() {
  const t = useT(), lang = useLang()
  const sample = lang === 'id'
    ? 'Halo, saya Rina (rina.w@contoh.id), NIK 3174012345678901. Kartu 4111 1111 1111 1111 saya terpotong dua kali. Hubungi 0812-3456-7890 atau +6281298765432.'
    : "Hi, I'm Rina (rina.w@contoh.id), NIK 3174012345678901. Card 4111 1111 1111 1111 was charged twice. Call 0812-3456-7890 or +6281298765432."
  const [text, setText] = useState(sample), [cardFirst, setCardFirst] = useState(false)
  const [on, setOn] = useState<Record<string, boolean>>({ EMAIL: true, NIK: true, KARTU: true, TELEPON: true })
  const L = { EMAIL: 'EMAIL', NIK: 'NIK', KARTU: t('KARTU', 'CARD'), TELEPON: t('TELEPON', 'PHONE') }
  const base: [keyof typeof L, RegExp][] = [['EMAIL', /[\w.+-]+@[\w-]+\.[\w.]+/g], ['NIK', /\b\d{16}\b/g], ['KARTU', /\b(?:\d{4}[ -]?){3}\d{4}\b/g], ['TELEPON', /(?:\+62|62|0)8\d{1,2}[- ]?\d{3,4}[- ]?\d{3,5}/g]]
  const order = cardFirst ? [base[0], base[2], base[1], base[3]] : base
  let out = text; const count: Record<string, number> = {}
  for (const [k, re] of order) if (on[k]) out = out.replace(re, () => { count[k] = (count[k] ?? 0) + 1; return `\u0000${L[k]}\u0001` })
  const parts = out.split(/(\u0000[^\u0001]*\u0001)/g)
  return (
    <Lab title={t('Samarkan data pribadi sebelum keluar', 'Mask personal data before it leaves')} desc={t('Pesan pengguna sering berisi data pribadi. Sebelum dikirim ke API LLM pihak ketiga atau disimpan di log, samarkan dulu. Contoh memakai data rekaan; ubah teksnya untuk menguji batas regex.', 'User messages often contain personal data. Mask it before sending it to a third-party LLM API or storing it in logs. The example uses made-up data; edit the text to test the regex’s limits.')}>
      <LabBody>
        <div className="min-w-0 border-b border-line p-4 lg:border-b-0 lg:border-r">
          <textarea value={text} onChange={e => setText(e.target.value)} rows={4} spellCheck={false} aria-label={t('Pesan asli', 'Original message')}
            className="w-full rounded-[10px] border border-line2 bg-[#0d1422] px-3 py-2 text-[13.5px] text-ink outline-none focus:border-blue" />
          <div className="mt-2 text-[12.5px] font-semibold text-soft">{t('Yang dikirim ke LLM', 'What is sent to the LLM')}</div>
          <div className="mt-1 rounded-[10px] border border-mint/40 bg-[#0d1422] px-3 py-2 text-[13.5px] leading-relaxed text-ink">
            {parts.map((p, i) => p.startsWith('\u0000') ? <span key={i} className="rounded bg-violet/25 px-1 font-mono text-[12.5px] text-violet">[{p.slice(1, -1)}]</span> : <span key={i}>{p}</span>)}
          </div>
        </div>
        <Side>
          {(Object.keys(L) as (keyof typeof L)[]).map(k => <Toggle key={k} checked={on[k]} onChange={v => setOn(o => ({ ...o, [k]: v }))}><span className="font-mono">{L[k]}</span> <span className="text-mute">({count[k] ?? 0})</span></Toggle>)}
          <Toggle checked={cardFirst} onChange={setCardFirst}>{t('Cek kartu sebelum NIK', 'Check cards before NIK')}</Toggle>
          <Chips className="mb-3"><Btn small onClick={() => setText(sample)}>{t('Contoh awal', 'Original example')}</Btn><Btn small onClick={() => setText(t('Pesanan 1234567890123456 belum sampai, tolong cek. Alamat saya Jl. Melati No. 5, Depok.', 'Order 1234567890123456 has not arrived, please check. My address is Jl. Melati No. 5, Depok.'))}>{t('Nomor pesanan & alamat', 'Order number & address')}</Btn></Chips>
          <Say>{/1234567890123456/.test(text) ? t('Nomor pesanan 16 digit ikut tersamarkan sebagai NIK (false positive), sementara alamat lolos. Ambil nomor pesanan sebelum masking dan simpan di sesi; alamat butuh NER atau layanan deteksi data pribadi.', 'The 16-digit order number gets masked as a NIK (a false positive), while the address gets through. Extract the order number before masking and keep it in the session; addresses need NER or a personal data detection service.')
            : cardFirst ? t('Dengan kartu dicek lebih dulu, NIK 16 digit ikut tertangkap sebagai kartu. Urutan pola penting.', 'With cards checked first, the 16-digit NIK gets caught as a card. The order of patterns matters.')
              : t('Pola yang jelas tertangkap, tapi nama “Rina” tidak. Regex tidak mengenali nama orang dan alamat.', 'Clear patterns are caught, but the name “Rina” is not. Regex cannot recognize people’s names or addresses.')}</Say>
          <Hint>{t('Regex yang sama dengan pii.py, dijalankan di browser. NIK adalah nomor induk kependudukan Indonesia (16 digit).', 'The same regexes as pii.py, run in your browser. NIK is the Indonesian national ID number (16 digits).')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}
