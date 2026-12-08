import { useMemo, useState } from 'react'
import { useLang, useT } from '../../../lib/i18n'
import { fx, nf } from '../../../lib/format'
import { rng } from '../../../lib/rng'
import { Badge, Btn, Chips, Hint, Lab, LabBody, Readout, Readouts, Say, Side, Slider, Toggle } from '../../ui/Lab'

const pct = (x: number, d = 1) => `${fx(x * 100, d)}%`

/** Kerangka tujuh langkah untuk tiga contoh sistem. */
export function FrameworkLab() {
  const t = useT()
  const STEPS = [t('Masalah', 'Problem'), 'Data', 'Baseline', t('Arsitektur', 'Architecture'), t('Evaluasi', 'Evaluation'), t('Operasi', 'Operations'), t('Risiko', 'Risk')]
  const CASES = [
    { n: t('Asisten layanan pelanggan', 'Customer service assistant'), vague: t('“Buat chatbot pintar”', '“Build a smart chatbot”'),
      a: [t('Kurangi tiket ke agen manusia 30% tanpa menurunkan kepuasan; jawaban < 3 detik', 'Cut tickets to human agents by 30% without lowering satisfaction; answers in < 3 seconds'),
        t('2.000 artikel bantuan, 50 ribu tiket lama beserta jawabannya', '2,000 help articles, 50 thousand old tickets with their answers'),
        t('Pencarian kata kunci ke artikel bantuan', 'Keyword search over the help articles'),
        t('RAG + tool cek pesanan + handoff ke agen manusia', 'RAG + an order-lookup tool + handoff to a human agent'),
        t('Golden set 300 pertanyaan, A/B test, rating pengguna', 'A golden set of 300 questions, an A/B test, user ratings'),
        t('Canary, dashboard latency dan biaya per hari', 'Canary, a daily latency and cost dashboard'),
        t('Halusinasi kebijakan refund, kebocoran data pribadi', 'Hallucinated refund policies, personal data leaks')] },
    { n: t('Deteksi fraud', 'Fraud detection'), vague: t('“Deteksi fraud dengan AI”', '“Detect fraud with AI”'),
      a: [t('Tangkap ≥ 60% nilai kerugian fraud, maksimal 3% transaksi masuk review, keputusan < 100 ms', 'Catch ≥ 60% of fraud losses by value, at most 3% of transactions sent to review, decisions in < 100 ms'),
        t('Riwayat transaksi, label chargeback yang datang 2–8 minggu kemudian', 'Transaction history, chargeback labels that arrive 2–8 weeks later'),
        t('Aturan sederhana: nominal besar di akun sangat baru', 'Simple rules: large amounts on very new accounts'),
        t('Feature store + XGBoost + kebijakan bertingkat + fallback aturan', 'A feature store + XGBoost + a tiered policy + a rule fallback'),
        t('Data uji berdasarkan waktu, nilai fraud tertangkap, audit per segmen', 'Time-based test data, fraud value caught, a per-segment audit'),
        t('Shadow lalu canary, PSI dan porsi review harian', 'Shadow then canary, daily PSI and review share'),
        t('Pembeli jujur tertahan, penipu beradaptasi, label bias karena transaksi ditolak', 'Honest buyers held up, fraudsters adapting, biased labels from rejected transactions')] },
    { n: t('Prediksi churn', 'Churn prediction'), vague: t('“Prediksi churn”', '“Predict churn”'),
      a: [t('Daftar 5% pelanggan berisiko tertinggi setiap Senin untuk tim retensi berkapasitas 2.000 panggilan per minggu', 'A list of the riskiest 5% of customers every Monday for a retention team that can make 2,000 calls a week'),
        t('Riwayat pemakaian, tagihan, keluhan; label churn 30 hari ke depan', 'Usage history, billing, complaints; a churn label for the next 30 days'),
        t('Aturan: pemakaian turun > 50% dalam sebulan', 'A rule: usage down > 50% in a month'),
        t('Pipeline batch mingguan + model tabular + daftar ke CRM', 'A weekly batch pipeline + a tabular model + a list into the CRM'),
        t('Precision@2.000 pada data waktu berikutnya; uplift dari panggilan lewat A/B test', 'Precision@2,000 on later-period data; uplift from calls through an A/B test'),
        t('Jadwal mingguan, pantau drift fitur dan tingkat churn aktual', 'A weekly schedule, monitoring feature drift and the actual churn rate'),
        t('Menghubungi pelanggan yang tetap setia malah memicu churn; privasi data pemakaian', 'Calling loyal customers might trigger churn; privacy of usage data')] },
  ]
  const [c, setC] = useState(0), [s, setS] = useState(0)
  const C = CASES[c]
  return (
    <Lab title={t('Tujuh langkah merancang sistem AI', 'Seven steps to designing an AI system')} desc={t('Mulai dari masalah dan cara mengukurnya, bukan dari model. Pilih sebuah sistem, lalu telusuri ketujuh langkahnya.', 'Start from the problem and how to measure it, not from the model. Pick a system, then walk through all seven steps.')}>
      <LabBody>
        <div className="min-w-0 border-b border-line p-4 lg:border-b-0 lg:border-r">
          <div className="mb-3 flex flex-wrap gap-1.5">{STEPS.map((x, i) => <button key={i} onClick={() => setS(i)} className={`rounded-lg border px-2.5 py-1.5 text-[12.5px] font-semibold ${i === s ? 'border-blue bg-blue text-[#0b1120]' : i < s ? 'border-mint/50 text-mint' : 'border-line2 text-soft'}`}>{i + 1}. {x}</button>)}</div>
          <div className="rounded-xl border border-line bg-[#0d1422] p-4">
            <div className="mb-1 text-[12px] font-semibold uppercase tracking-wide text-mute">{t('Langkah', 'Step')} {s + 1} · {STEPS[s]}</div>
            <div className="text-[15px] leading-relaxed text-ink">{C.a[s]}</div>
          </div>
          <div className="mt-3 grid gap-2 text-[13px] sm:grid-cols-2">
            <div className="rounded-lg border border-coral/40 p-2.5"><Badge tone="bad">{t('kabur', 'vague')}</Badge> <span className="text-soft">{C.vague}</span></div>
            <div className="rounded-lg border border-mint/40 p-2.5"><Badge>{t('jelas', 'clear')}</Badge> <span className="text-soft">{C.a[0]}</span></div>
          </div>
        </div>
        <Side>
          <Chips className="mb-3">{CASES.map((x, i) => <Btn key={i} small active={c === i} onClick={() => { setC(i); setS(0) }}>{x.n}</Btn>)}</Chips>
          <Chips className="mb-3"><Btn small onClick={() => setS(v => Math.max(0, v - 1))}>◂ {t('Sebelumnya', 'Previous')}</Btn><Btn small onClick={() => setS(v => Math.min(6, v + 1))}>{t('Berikutnya', 'Next')} ▸</Btn></Chips>
          <Say>{s === 0 ? t('Versi yang jelas selalu menyebut metrik bisnis, batasan (latency, kapasitas, biaya), dan siapa yang memakai hasilnya.', 'The clear version always names a business metric, constraints (latency, capacity, cost), and who uses the result.')
            : s === 2 ? t('Baseline memberi titik pembanding, sistem cadangan saat model gagal, dan kadang solusi yang ternyata sudah cukup.', 'A baseline gives a point of comparison, a fallback when the model fails, and sometimes a solution that turns out to be enough.')
              : s === 6 ? t('Risiko ditulis bersama dampak dan pencegahannya, bukan sekadar daftar kekhawatiran.', 'Risks are written down with their impact and prevention, not just as a list of worries.')
                : t('Setiap langkah menjawab satu pertanyaan kunci. Urutan ini mencegah kesalahan paling mahal: membangun sistem canggih untuk masalah yang salah.', 'Each step answers one key question. This order prevents the most expensive mistake: building a sophisticated system for the wrong problem.')}</Say>
          <Hint>{t('Ketujuh langkah ini juga menjadi kerangka dokumen desain capstone dan jawaban interview desain sistem.', 'These seven steps are also the outline of the capstone design document and of answers in system design interviews.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}

/** Kalkulator estimasi kasar: QPS, biaya LLM, memori vektor, memori GPU. */
export function EstimateLab() {
  const t = useT(), lang = useLang()
  const [tab, setTab] = useState<'llm' | 'mem'>('llm')
  const [dau, setDau] = useState(200000), [qpu, setQpu] = useState(3), [peak, setPeak] = useState(5)
  const [tin, setTin] = useState(2000), [tout, setTout] = useState(250), [pin, setPin] = useState(3), [pout, setPout] = useState(15)
  const [cache, setCache] = useState(0), [route, setRoute] = useState(0)
  const [docs, setDocs] = useState(50000), [chunks, setChunks] = useState(8), [dim, setDim] = useState(768), [params, setParams] = useState(8), [bits, setBits] = useState(16)
  const day = dau * qpu, qps = day / 86400, qpsP = qps * peak
  const big = (tin * pin + tout * pout) / 1e6, small = big / 10
  const per = (route * small + (1 - route) * big) * (1 - cache)
  const month = per * day * 30, monthBase = big * day * 30
  const kurs = 16000
  const vec = docs * chunks, vecGB = (vec * dim * 4) / 1e9, gpuGB = (params * 1e9 * bits) / 8 / 1e9
  const usd = (x: number, d = 0) => `$${x.toLocaleString(lang === 'id' ? 'id-ID' : 'en-US', { maximumFractionDigits: d, minimumFractionDigits: d })}`
  return (
    <Lab title={t('Estimasi kasar dalam lima menit', 'A five-minute back-of-envelope estimate')} desc={t('Hitung dengan angka bulat sebelum membangun. Nilai awal sama dengan Kasus A di teks. Harga token dan kurs adalah ilustrasi.', 'Work it out with round numbers before you build. The starting values match Case A in the text. Token prices and the exchange rate are illustrative.')}>
      <LabBody>
        <div className="min-w-0 border-b border-line p-4 lg:border-b-0 lg:border-r">
          <Chips className="mb-3"><Btn small active={tab === 'llm'} onClick={() => setTab('llm')}>{t('Trafik & biaya LLM', 'Traffic & LLM cost')}</Btn><Btn small active={tab === 'mem'} onClick={() => setTab('mem')}>{t('Memori vektor & GPU', 'Vector & GPU memory')}</Btn></Chips>
          {tab === 'llm' ? <div className="grid gap-x-5 sm:grid-cols-2">
            <Slider label={t('Pengguna aktif harian', 'Daily active users')} value={dau} min={10000} max={2000000} step={10000} onChange={setDau} display={nf(dau)} />
            <Slider label={t('Pertanyaan per pengguna', 'Questions per user')} value={qpu} min={1} max={20} step={1} onChange={setQpu} />
            <Slider label={t('Faktor jam sibuk', 'Peak factor')} value={peak} min={1} max={10} step={1} onChange={setPeak} display={`${peak}×`} />
            <Slider label={t('Token input per permintaan', 'Input tokens per request')} value={tin} min={200} max={8000} step={100} onChange={setTin} display={nf(tin)} />
            <Slider label={t('Token output per permintaan', 'Output tokens per request')} value={tout} min={50} max={2000} step={50} onChange={setTout} display={nf(tout)} />
            <Slider label={t('Harga input ($/juta token)', 'Input price ($/million tokens)')} value={pin} min={0.1} max={15} step={0.1} onChange={setPin} display={`$${fx(pin, 1)}`} />
            <Slider label={t('Harga output ($/juta token)', 'Output price ($/million tokens)')} value={pout} min={0.5} max={75} step={0.5} onChange={setPout} display={`$${fx(pout, 1)}`} />
            <Slider label={t('Cache hit', 'Cache hit')} value={cache} min={0} max={0.6} step={0.05} onChange={setCache} display={pct(cache, 0)} />
            <Slider label={t('Porsi ke model kecil (10× lebih murah)', 'Share sent to a small model (10× cheaper)')} value={route} min={0} max={0.9} step={0.05} onChange={setRoute} display={pct(route, 0)} />
          </div> : <div className="grid gap-x-5 sm:grid-cols-2">
            <Slider label={t('Jumlah dokumen', 'Number of documents')} value={docs} min={1000} max={5000000} step={1000} onChange={setDocs} display={nf(docs)} />
            <Slider label={t('Chunk per dokumen', 'Chunks per document')} value={chunks} min={1} max={50} step={1} onChange={setChunks} />
            <Slider label={t('Dimensi embedding', 'Embedding dimension')} value={dim} min={128} max={3072} step={128} onChange={setDim} />
            <Slider label={t('Parameter LLM (miliar)', 'LLM parameters (billion)')} value={params} min={1} max={70} step={1} onChange={setParams} display={`${params}B`} />
            <div className="mb-3.5"><div className="mb-1.5 text-sm text-soft">{t('Presisi bobot', 'Weight precision')}</div><Chips>{[16, 8, 4].map(b => <Btn key={b} small active={bits === b} onClick={() => setBits(b)}>{b}-bit</Btn>)}</Chips></div>
          </div>}
        </div>
        <Side>
          {tab === 'llm' ? <>
            <Readouts><Readout label={t('permintaan per hari', 'requests per day')} value={nf(day)} /><Readout label={t('QPS rata-rata · puncak', 'average · peak QPS')} value={`${fx(qps, 1)} · ${fx(qpsP, 1)}`} /></Readouts>
            <Readouts><Readout label={t('biaya per permintaan', 'cost per request')} value={usd(per, 5)} sub={`≈ Rp${nf(Math.round(per * kurs))}`} /></Readouts>
            <Readouts><Readout label={t('biaya LLM per bulan', 'LLM cost per month')} value={usd(month)} big sub={month < monthBase ? `${t('tanpa penghematan', 'with no savings')}: ${usd(monthBase)}` : `≈ Rp${fx(month * kurs / 1e9, 2)} ${t('miliar', 'billion')}`} /></Readouts>
            <Say>{t(<>Token input menyumbang {pct((tin * pin) / (tin * pin + tout * pout), 0)} dari biaya model besar. Biaya per permintaan yang terlihat kecil, dikali {nf(day * 30)} permintaan per bulan, menjadi besar.</>, <>Input tokens make up {pct((tin * pin) / (tin * pin + tout * pout), 0)} of the big model’s cost. A cost per request that looks tiny, multiplied by {nf(day * 30)} requests a month, becomes large.</>)}</Say>
            <Hint>{t('Coba routing 70% dan cache 30%: hasilnya $45.455 per bulan, sama dengan estimasi.py.', 'Try 70% routing and a 30% cache: the result is $45,455 a month, matching estimate.py.')}</Hint>
          </> : <>
            <Readouts><Readout label={t('jumlah vektor', 'number of vectors')} value={nf(vec)} /><Readout label={t('memori indeks (float32)', 'index memory (float32)')} value={`${fx(vecGB, vecGB < 10 ? 2 : 0)} GB`} big /></Readouts>
            <Readouts><Readout label={t('bobot LLM', 'LLM weights')} value={`${fx(gpuGB, gpuGB < 10 ? 1 : 0)} GB`} big sub={t('belum termasuk KV cache', 'not counting the KV cache')} /></Readouts>
            <Say>{vecGB > 64 ? t('Indeks sebesar ini tidak muat di memori satu server biasa. Pertimbangkan kuantisasi vektor, indeks yang dipecah ke beberapa mesin, atau vector database dengan penyimpanan disk.', 'An index this size does not fit in an ordinary server’s memory. Consider vector quantization, an index split across machines, or a vector database with disk storage.')
              : t('Indeks ini muat di memori satu server. Untuk skala ini, vector database canggih belum tentu diperlukan.', 'This index fits in one server’s memory. At this scale, a sophisticated vector database may not be needed.')}</Say>
            <Hint>{t('Rumusnya: vektor × dimensi × 4 byte, dan parameter × bit / 8. Sisakan ruang untuk overhead indeks dan KV cache.', 'The formulas: vectors × dimension × 4 bytes, and parameters × bits / 8. Leave room for index overhead and the KV cache.')}</Hint>
          </>}
        </Side>
      </LabBody>
    </Lab>
  )
}

/** Simulasi latency pipeline RAG dengan komponen lognormal (median: asumsi). */
export function LatencyLab() {
  const t = useT()
  const [rewrite, setRewrite] = useState(true), [rerank, setRerank] = useState(true), [gen, setGen] = useState(1200), [fan, setFan] = useState(1), [slo, setSlo] = useState(3000), [seed, setSeed] = useState(1)
  const N = 20000
  const sim = useMemo(() => {
    const r = rng(seed), z = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r())
    const ln = (m: number, s: number) => m * Math.exp(s * z())
    const tot = new Float64Array(N)
    for (let i = 0; i < N; i++) {
      let ret = 0; for (let k = 0; k < fan; k++) ret = Math.max(ret, ln(40, 0.4))
      tot[i] = (rewrite ? ln(300, 0.5) : 0) + ret + (rerank ? ln(80, 0.4) : 0) + ln(gen, 0.5)
    }
    const s = Array.from(tot).sort((a, b) => a - b), q = (p: number) => s[Math.floor(p * (N - 1))]
    return { s, p50: q(0.5), p95: q(0.95), p99: q(0.99), over: s.filter(x => x > slo).length / N }
  }, [rewrite, rerank, gen, fan, slo, seed])
  const W = 560, H = 220, L = 34, B = 30, maxX = 8000, bins = 64, bw = (W - L - 12) / bins
  const hist = new Array(bins).fill(0); for (const x of sim.s) hist[Math.min(bins - 1, Math.floor((x / maxX) * bins))]++
  const mx = Math.max(...hist), X = (ms: number) => L + (Math.min(ms, maxX) / maxX) * (W - L - 12)
  return (
    <Lab title={t('Latency: rata-rata menipu, ekor yang menentukan', 'Latency: averages mislead, the tail decides')} desc={t('20.000 permintaan disimulasikan di browser. Setiap komponen lognormal dengan median asumsi: rewrite 300 ms, retrieval 40 ms, rerank 80 ms, generate 1.200 ms. Bukan hasil pengukuran layanan sungguhan.', '20,000 requests simulated in your browser. Each component is lognormal with an assumed median: rewrite 300 ms, retrieval 40 ms, rerank 80 ms, generation 1,200 ms. Not measurements of a real service.')}>
      <LabBody>
        <div className="min-w-0 border-b border-line p-3 lg:border-b-0 lg:border-r">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={t('Histogram latency total', 'Histogram of total latency')}>
            {hist.map((h, i) => { const x0 = (i / bins) * maxX, hh = (h / mx) * (H - B - 14); return <rect key={i} x={L + i * bw + 0.5} y={H - B - hh} width={bw - 1} height={hh} fill={x0 >= slo ? '#ff7b7b' : '#47d7c3'} opacity={0.85} /> })}
            {[0, 2000, 4000, 6000, 8000].map(v => <text key={v} x={X(v)} y={H - B + 14} fill="#6f7f9c" fontSize="10" textAnchor="middle">{v / 1000} s</text>)}
            {([['p50', sim.p50, '#9aa8c2'], ['p95', sim.p95, '#ffcf6b'], ['p99', sim.p99, '#b49cff']] as const).map(([n, v, c], k) => <g key={n}><line x1={X(v)} x2={X(v)} y1={10} y2={H - B} stroke={c} strokeDasharray="4 3" /><text x={X(v) + 3} y={18 + k * 12} fill={c} fontSize="10">{n}</text></g>)}
            <line x1={X(slo)} x2={X(slo)} y1={6} y2={H - B} stroke="#ff7b7b" strokeWidth={2} />
            <text x={(W + L) / 2} y={H - 2} fill="#9aa8c2" fontSize="11" textAnchor="middle">{t('latency total per permintaan', 'total latency per request')}</text>
          </svg>
        </div>
        <Side>
          <Toggle checked={rewrite} onChange={setRewrite}>{t('Rewrite query dengan LLM kecil', 'Rewrite the query with a small LLM')}</Toggle>
          <Toggle checked={rerank} onChange={setRerank}>{t('Rerank hasil retrieval', 'Rerank the retrieval results')}</Toggle>
          <Slider label={t('Median generate (≈ panjang jawaban)', 'Median generation (≈ answer length)')} value={gen} min={400} max={2500} step={50} onChange={setGen} display={`${nf(gen)} ms`} />
          <Slider label={t('Retrieval paralel yang ditunggu (fan-out)', 'Parallel retrievals waited on (fan-out)')} value={fan} min={1} max={10} step={1} onChange={setFan} />
          <Slider label={t('Target latency', 'Latency target')} value={slo} min={1000} max={6000} step={250} onChange={setSlo} display={`${fx(slo / 1000, 2)} s`} />
          <Readouts>
            <Readout label="p50 · p95 · p99" value={`${fx(sim.p50 / 1000, 2)} · ${fx(sim.p95 / 1000, 2)} · ${fx(sim.p99 / 1000, 2)} s`} />
            <Readout label={t('melewati target', 'over the target')} value={pct(sim.over)} big sub={`≈ ${nf(Math.round(sim.over * 600000))} ${t('per hari dari 600 rb', 'a day out of 600k')}`} />
          </Readouts>
          <Chips className="mb-3"><Btn small onClick={() => setSeed(s => s + 1)}>{t('Simulasi ulang', 'Simulate again')}</Btn></Chips>
          <Say>{sim.p95 <= slo ? t(<><Badge>memenuhi</Badge> p95 di bawah target. Tetap ada {pct(sim.over)} permintaan yang lebih lambat, dan pengguna merasakan setiap permintaan.</>, <><Badge>meets</Badge> p95 is under the target. There are still {pct(sim.over)} of requests that are slower, and users feel every request.</>)
            : t(<><Badge tone="bad">gagal</Badge> Median {fx(sim.p50 / 1000, 1)} detik terlihat aman, tapi p95 {fx(sim.p95 / 1000, 2)} detik melewati target. Hapus langkah yang tidak wajib, batasi panjang jawaban, atau kurangi fan-out.</>, <><Badge tone="bad">misses</Badge> The {fx(sim.p50 / 1000, 1)} s median looks safe, but the p95 of {fx(sim.p95 / 1000, 2)} s misses the target. Drop optional steps, cap the answer length, or reduce the fan-out.</>)}</Say>
          <Hint>{t('Di Python dengan 100.000 sampel: p95 3.235 ms dan 7,1% di atas 3 detik; tanpa rewrite p95 2.863 ms dan 4,1%. Browser memakai generator acak lain, jadi angkanya sedikit berbeda.', 'In Python with 100,000 samples: p95 3,235 ms and 7.1% over 3 seconds; without rewrite, p95 2,863 ms and 4.1%. The browser uses a different random generator, so its numbers differ slightly.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}
