import { useMemo, useState } from 'react'
import { useLang, useT } from '../../../lib/i18n'
import { fx, nf } from '../../../lib/format'
import { Badge, Hint, Lab, LabBody, Readout, Readouts, Say, Side, Slider, Toggle } from '../../ui/Lab'

/** Rencana sebagai graf dependensi: gelombang paralel lawan eksekusi berurutan. */
export function PlanLab() {
  const t = useT(), lang = useLang()
  const [reviews, setReviews] = useState(false), [reflect, setReflect] = useState(false), [workers, setWorkers] = useState(9), [dur, setDur] = useState(0.5)
  const N = lang === 'id'
    ? { spec: 'spek', price: 'harga', rev: 'ulasan', table: 'tabel_perbandingan', rec: 'rekomendasi', crit: 'refleksi' }
    : { spec: 'specs', price: 'price', rev: 'reviews', table: 'comparison_table', rec: 'recommendation', crit: 'reflection' }
  const plan = useMemo(() => {
    const p: Record<string, string[]> = {}
    const leaves: string[] = []
    for (const k of [N.spec, N.price, ...(reviews ? [N.rev] : [])]) for (const x of 'ABC') { p[`${k}_${x}`] = []; leaves.push(`${k}_${x}`) }
    p[N.table] = leaves; p[N.rec] = [N.table]
    if (reflect) p[N.crit] = [N.rec]
    return p
  }, [reviews, reflect, lang]) // eslint-disable-line react-hooks/exhaustive-deps
  /* Gelombang = TopologicalSorter.get_ready(); dengan batas pekerja, satu gelombang dipecah jadi beberapa batch. */
  const waves = useMemo(() => {
    const done = new Set<string>(), out: string[][] = []
    while (done.size < Object.keys(plan).length) {
      const ready = Object.keys(plan).filter(k => !done.has(k) && plan[k].every(d => done.has(d))).sort()
      out.push(ready); ready.forEach(r => done.add(r))
    }
    return out
  }, [plan])
  const batches = waves.flatMap((w, wi) => Array.from({ length: Math.ceil(w.length / workers) }, (_, b) => ({ wave: wi, items: w.slice(b * workers, (b + 1) * workers) })))
  const n = Object.keys(plan).length, seq = n * dur, par = batches.length * dur
  const W = 640, rowH = 20, H = 30 + n * rowH, x0 = 150, scale = (W - x0 - 12) / seq
  let row = 0
  const bars = batches.flatMap((b, bi) => b.items.map(it => ({ name: it, x: x0 + bi * dur * scale, w: dur * scale, y: 22 + (row++) * rowH, wave: b.wave })))
  const cols = ['#7aa2ff', '#47d7c3', '#ffcf6b', '#b49cff']
  return (
    <Lab title={t('Rencana sebagai graf: paralel per gelombang', 'A plan as a graph: parallel by wave')} desc={t('Rencana untuk “Bandingkan 3 laptop untuk ML, rekomendasikan satu”. Langkah yang semua dependensinya sudah selesai dijalankan bersamaan, seperti TopologicalSorter + asyncio.gather di planning.py.', 'The plan for “Compare 3 laptops for ML, recommend one”. Steps whose dependencies are all done run together, like TopologicalSorter + asyncio.gather in planning.py.')}>
      <LabBody>
        <div className="min-w-0 overflow-x-auto border-b border-line p-3 lg:border-b-0 lg:border-r">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[520px]" role="img" aria-label={t('Diagram Gantt eksekusi paralel', 'Gantt chart of parallel execution')}>
            {(() => { const tick = seq <= 6 ? 0.5 : seq <= 12 ? 1 : 2; return Array.from({ length: Math.floor(seq / tick + 1e-9) + 1 }, (_, i) => i * tick) })().map(s => {
              const x = x0 + s * scale
              return <g key={s}><line x1={x} x2={x} y1={14} y2={H - 4} stroke="#22304a" /><text x={x} y={11} fill="#6f7f9c" fontSize="10" textAnchor="middle">{fx(s, 1)}s</text></g>
            })}
            {bars.map(b => <g key={b.name}>
              <text x={x0 - 8} y={b.y + 12} fill="#9aa8c2" fontSize="11" textAnchor="end" fontFamily="JetBrains Mono, monospace">{b.name}</text>
              <rect x={b.x + 1} y={b.y + 2} width={Math.max(2, b.w - 2)} height={rowH - 5} rx={4} fill={cols[b.wave % 4]} opacity={0.85} />
            </g>)}
            <line x1={x0 + par * scale} x2={x0 + par * scale} y1={14} y2={H - 4} stroke="#47d7c3" strokeDasharray="4 3" />
          </svg>
          <div className="mt-2 grid gap-1 text-[12.5px] text-soft">
            {waves.map((w, i) => <div key={i}><b style={{ color: cols[i % 4] }}>{t('gelombang', 'wave')} {i + 1}</b> ({w.length}): <span className="font-mono">{w.join(', ')}</span></div>)}
          </div>
        </div>
        <Side>
          <Toggle checked={reviews} onChange={setReviews}>{t('Tambah langkah ulasan_A/B/C', 'Add reviews_A/B/C steps')}</Toggle>
          <Toggle checked={reflect} onChange={setReflect}>{t('Tambah langkah refleksi di akhir', 'Add a reflection step at the end')}</Toggle>
          <Slider label={t('Pekerja paralel maksimum', 'Maximum parallel workers')} value={workers} min={1} max={9} step={1} onChange={setWorkers} />
          <Slider label={t('Durasi per langkah', 'Duration per step')} value={dur} min={0.25} max={2} step={0.25} onChange={setDur} display={`${fx(dur, 2)} s`} />
          <Readouts>
            <Readout label={t('berurutan', 'sequential')} value={`${fx(seq, 1)} s`} />
            <Readout label={t('paralel', 'parallel')} value={`${fx(par, 1)} s`} big sub={`${nf(n)} ${t('langkah', 'steps')} · ${batches.length} batch`} />
          </Readouts>
          <Say>{workers === 1 ? t('Dengan satu pekerja, paralel sama saja dengan berurutan.', 'With one worker, parallel is the same as sequential.')
            : reflect ? t('Refleksi menambah satu gelombang di ujung, karena ia butuh rekomendasi yang sudah jadi. Langkah yang saling bergantung tidak bisa diparalelkan.', 'Reflection adds one wave at the end, because it needs the finished recommendation. Steps that depend on each other cannot run in parallel.')
              : <>{t('Percepatan', 'Speed-up')} <Badge>{fx(seq / par, 1)}×</Badge>. {reviews ? t('Tiga langkah ulasan masuk gelombang 1, jadi waktu total tidak berubah.', 'The three review steps join wave 1, so the total time does not change.') : t('Jumlah gelombang ditentukan oleh rantai dependensi terpanjang, bukan jumlah langkah.', 'The number of waves is set by the longest dependency chain, not by the number of steps.')}</>}</Say>
          <Hint>{t('Di dunia nyata, paralelisme juga dibatasi rate limit API. Itulah arti slider “pekerja”, mirip semaphore di asyncio.', 'In practice, parallelism is also limited by API rate limits. That is what the “workers” slider means, similar to a semaphore in asyncio.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}

const est = (s: string) => Math.max(1, Math.floor(s.length / 4))

/** Memori jangka pendek: jendela pesan terbaru dalam anggaran token + ringkasan + state terstruktur. */
export function MemoryLab() {
  const t = useT(), lang = useLang()
  const [budget, setBudget] = useState(200), [state, setState] = useState(false)
  const hist = useMemo(() => Array.from({ length: 40 }, (_, i) => lang === 'id'
    ? (i % 2 === 0 ? `Pengguna: pertanyaan nomor ${i} tentang pesanan TK-100${i % 3 + 1} dan detail pengirimannya` : `Asisten: jawaban nomor ${i} yang menjelaskan status dan langkah berikutnya untuk pembeli`)
    : (i % 2 === 0 ? `User: question number ${i} about order TK-100${i % 3 + 1} and its shipping details` : `Assistant: answer number ${i} explaining the status and the next step for the buyer`)), [lang])
  const total = hist.reduce((s, m) => s + est(m), 0)
  let used = 0, keep = 0
  for (let i = hist.length - 1; i >= 0; i--) { const k = est(hist[i]); if (used + k > budget) break; used += k; keep++ }
  const old = hist.length - keep
  const summary = old ? (lang === 'id' ? `[Ringkasan ${old} pesan lama] pengguna menanyakan beberapa pesanan TK-100x` : `[Summary of ${old} older messages] the user asked about several TK-100x orders`) : ''
  const stateLine = lang === 'id' ? 'STATE: {"nomor_pesanan_awal": "TK-1001", "keluhan": "paket belum sampai"}' : 'STATE: {"first_order_number": "TK-1001", "complaint": "parcel has not arrived"}'
  const ctx = [...(state ? [stateLine] : []), ...(summary ? [summary] : []), ...hist.slice(old)]
  const ctxTok = ctx.reduce((s, m) => s + est(m), 0)
  const firstVisible = state || old === 0
  return (
    <Lab title={t('Memori jangka pendek: jendela, ringkasan, dan state', 'Short-term memory: window, summary, and state')} desc={t('Percakapan 40 pesan dari memori.py. Pesan terbaru disimpan selama muat dalam anggaran token, sisanya diganti satu baris ringkasan. Token diperkirakan kasar: 4 karakter ≈ 1 token.', 'The 40-message conversation from memory.py. The latest messages are kept while they fit in the token budget, the rest are replaced by a one-line summary. Tokens are estimated roughly: 4 characters ≈ 1 token.')}>
      <LabBody>
        <div className="min-w-0 border-b border-line p-4 lg:border-b-0 lg:border-r">
          <div className="mb-3 grid grid-cols-[repeat(20,minmax(0,1fr))] gap-1" aria-label={t('40 pesan: tersimpan atau diringkas', '40 messages: kept or summarized')}>
            {hist.map((m, i) => <div key={i} title={m} className={`h-5 rounded ${i >= old ? 'bg-mint/80' : 'bg-line2'}`} />)}
          </div>
          <div className="mb-3 flex flex-wrap gap-3 text-[12px] text-soft"><span><i className="mr-1 inline-block h-2.5 w-2.5 rounded bg-mint/80" />{t('dikirim utuh', 'sent in full')}</span><span><i className="mr-1 inline-block h-2.5 w-2.5 rounded bg-line2" />{t('diganti ringkasan', 'replaced by summary')}</span></div>
          <div className="max-h-[260px] overflow-y-auto rounded-lg border border-line bg-[#0d1422] p-2.5 font-mono text-[12px] leading-relaxed">
            {ctx.slice(0, 4).map((m, i) => <div key={i} className={m.startsWith('STATE') ? 'text-violet' : m.startsWith('[') ? 'text-sun' : 'text-soft'}>{m}</div>)}
            {ctx.length > 6 && <div className="text-mute">… {ctx.length - 6} {t('entri lain', 'more entries')} …</div>}
            {ctx.length > 4 && ctx.slice(Math.max(4, ctx.length - 2)).map((m, i) => <div key={'e' + i} className="text-soft">{m}</div>)}
          </div>
        </div>
        <Side>
          <Slider label={t('Anggaran token konteks', 'Context token budget')} value={budget} min={40} max={900} step={20} onChange={setBudget} />
          <Toggle checked={state} onChange={setState}>{t('Simpan fakta penting di state terstruktur', 'Keep key facts in structured state')}</Toggle>
          <Readouts>
            <Readout label={t('riwayat penuh', 'full history')} value={`${nf(total)} tok`} />
            <Readout label={t('konteks dikirim', 'context sent')} value={`${nf(ctxTok)} tok`} big sub={`${ctx.length} ${t('entri', 'entries')}`} />
          </Readouts>
          <Say>{t('Nomor pesanan dari pesan pertama', 'Order number from the first message')}: <Badge tone={firstVisible ? 'ok' : 'bad'}>{firstVisible ? t('terlihat', 'visible') : t('hilang di ringkasan', 'lost in the summary')}</Badge>. {firstVisible && !state ? t('Anggarannya cukup untuk seluruh riwayat, tapi biayanya ikut besar.', 'The budget covers the whole history, but so does the cost.') : state ? t('State terstruktur selalu ikut dikirim, apa pun isi ringkasannya.', 'Structured state is always sent, whatever the summary says.') : t('Ringkasan “beberapa pesanan TK-100x” tidak menyimpan detailnya. Nyalakan state terstruktur.', 'The summary “several TK-100x orders” does not keep the details. Turn on structured state.')}</Say>
          <Hint>{t('Di anggaran 200, hasilnya sama dengan memori.py. Di sistem nyata ringkasannya dibuat LLM, dan kualitas ringkasan itulah yang menentukan apa yang hilang.', 'At a budget of 200, the result matches memory.py. In a real system an LLM writes the summary, and the quality of that summary decides what gets lost.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}
