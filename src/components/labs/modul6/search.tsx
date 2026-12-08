import { useMemo, useState, type ReactNode } from 'react'
import { useLang, useT } from '../../../lib/i18n'
import { fx } from '../../../lib/format'
import { DOCS, QS } from '../../../content/modul-6/data'
import { chunkText, evaluate, makeRetrievers, order, tokenize, type Method } from '../../../lib/retrieval'
import { Badge, Btn, Chips, Hint, Lab, LabBody, Readout, Readouts, Say, Side, Slider } from '../../ui/Lab'

const pct = (v: number) => `${fx(v * 100, 0)}%`

/** Tandai kata dokumen yang juga muncul (setelah tokenisasi) di query. */
function mark(text: string, q: Set<string>, lang: 'id' | 'en'): ReactNode[] {
  return text.split(/(\s+)/).map((w, i) => { const k = tokenize(w, lang)[0]; return k && q.has(k) ? <mark key={i} className="rounded bg-[rgba(255,207,107,.25)] px-0.5 text-ink">{w}</mark> : <span key={i}>{w}</span> })
}

/* Contoh rewrite yang biasa dihasilkan LLM, untuk pertanyaan yang gagal di retriever hybrid. */
const REWRITE: Record<'id' | 'en', Record<string, string>> = {
  id: {
    'Bisa kirim kulkas 50 kg pakai apa?': 'pengiriman barang besar berat di atas 30 kilogram jasa kargo',
    'Berapa lama paket sampai ke Makassar?': 'estimasi waktu pengiriman ke luar Pulau Jawa',
    'Bisakah membayar lewat Indomaret atau Alfamart?': 'metode pembayaran di gerai minimarket',
    'Saya curiga sepatu yang saya terima bukan barang asli': 'melaporkan produk palsu yang diterima',
    'Apakah bisa mengirim barang ke Singapura?': 'pengiriman internasional ke luar negeri',
  },
  en: {
    'How can I ship a 50 kg fridge?': 'shipping large heavy items over 30 kilograms by cargo',
    'Why was my promo rejected at checkout?': 'voucher cannot be used minimum purchase validity quota',
    "I can't remember my login, how do I get back in?": 'forgot password sign in create new password',
    'Can I ship items to Singapore?': 'international shipping abroad outside Indonesia',
    'Where can I check where my parcel is?': 'track package status tracking number',
  },
}
const NAMES = (t: ReturnType<typeof useT>): Record<Method, string> => ({ word: t('TF-IDF kata', 'Word TF-IDF'), bm25: 'BM25', char: t('TF-IDF n-gram karakter', 'Char n-gram TF-IDF'), hybrid: t('Hybrid (RRF)', 'Hybrid (RRF)') })

/** Empat retriever sungguhan pada FAQ TokoKita, dengan evaluasi pada 25 pertanyaan uji. */
export function RetrievalLab() {
  const t = useT(), lang = useLang(), docs = DOCS[lang], qs = QS[lang], ids = docs.map(d => d.id), N = NAMES(t)
  const [k1, setK1] = useState(1.5), [b, setB] = useState(0.75), [m, setM] = useState<Method>('hybrid')
  const [qi, setQi] = useState(4), [custom, setCustom] = useState<string | null>(null), [rw, setRw] = useState(false)
  const R = useMemo(() => makeRetrievers(docs, lang, k1, b), [docs, lang, k1, b])
  const evals = useMemo(() => Object.fromEntries((['word', 'bm25', 'char', 'hybrid'] as Method[]).map(x => [x, evaluate(R.fns[x], qs, ids)])) as Record<Method, ReturnType<typeof evaluate>>, [R, qs, ids])
  const base = custom ?? qs[qi].q, rewrite = custom === null ? REWRITE[lang][base] : undefined
  const query = rw && rewrite ? rewrite : base, gold = custom === null ? qs[qi].gold : null
  const scores = R.fns[m](query), ord = order(scores), top = ord.slice(0, 5)
  const goldRank = gold ? ord.map(i => ids[i]).indexOf(gold) + 1 : 0
  const qset = new Set(tokenize(query, lang))
  const best = (Object.keys(evals) as Method[]).reduce((a, x) => (evals[x].mrr > evals[a].mrr ? x : a), 'word' as Method)
  return (
    <Lab title={t('Retrieval sungguhan: empat metode pada FAQ TokoKita', 'Real retrieval: four methods on the TokoKita FAQ')} desc={t('30 dokumen FAQ dan 25 pertanyaan uji, semua dihitung di browser dengan kode yang sama seperti retrieval.py. Pilih pertanyaan atau ketik sendiri, ganti metode, dan lihat peringkat dokumen yang benar.', '30 FAQ documents and 25 test questions, all computed in the browser with the same code as retrieval.py. Pick a question or type your own, switch methods, and watch the rank of the correct document.')}>
      <LabBody>
        <div className="min-w-0 border-b border-line p-4 lg:border-b-0 lg:border-r">
          <input value={custom ?? base} onChange={e => { setCustom(e.target.value); setRw(false) }} spellCheck={false} aria-label={t('Pertanyaan', 'Question')}
            className="mb-2 w-full rounded-[10px] border border-line2 bg-[#0d1422] px-3 py-2 text-[14px] text-ink outline-none focus:border-blue" />
          {rw && rewrite && <div className="mb-2 text-[12.5px] text-sun">{t('Query setelah rewrite:', 'Query after rewrite:')} <span className="font-mono">{rewrite}</span></div>}
          <div className="grid gap-1.5">
            {top.map((i, r) => { const d = docs[i], isGold = d.id === gold
              return <div key={d.id} className={`rounded-lg border p-2.5 text-[13px] ${isGold ? 'border-mint/60 bg-[rgba(71,215,195,.07)]' : 'border-line bg-[#0d1422]'}`}>
                <div className="mb-0.5 flex items-baseline justify-between gap-2"><span><b className="font-mono text-soft">#{r + 1}</b> <b className="text-ink">[{d.id}] {d.judul}</b> {isGold && <Badge>{t('benar', 'correct')}</Badge>}</span><span className="font-mono text-[12px] text-mute">{fx(scores[i], m === 'hybrid' ? 4 : 3)}</span></div>
                <div className="text-soft">{m === 'word' || m === 'bm25' ? mark(d.isi, qset, lang) : d.isi}</div>
              </div> })}
          </div>
          {gold && goldRank > 5 && <div className="mt-2 text-[13px] text-coral">{t(`Dokumen yang benar (${gold}) ada di peringkat ${goldRank}.`, `The correct document (${gold}) is at rank ${goldRank}.`)}</div>}
        </div>
        <Side>
          <Chips className="mb-3">{(['word', 'bm25', 'char', 'hybrid'] as Method[]).map(x => <Btn key={x} small active={m === x} onClick={() => setM(x)}>{N[x]}</Btn>)}</Chips>
          <select value={custom === null ? qi : -1} onChange={e => { const v = +e.target.value; if (v >= 0) { setQi(v); setCustom(null); setRw(false) } }} aria-label={t('Pertanyaan uji', 'Test question')}
            className="mb-3 min-h-[42px] w-full rounded-[10px] border border-line2 bg-[#0d1422] px-2 text-[13px] text-ink">
            {custom !== null && <option value={-1}>{t('(pertanyaanmu sendiri)', '(your own question)')}</option>}
            {qs.map((q, i) => <option key={i} value={i}>{q.gold} · {q.q}</option>)}
          </select>
          {rewrite && <Chips className="mb-3"><Btn small active={rw} onClick={() => setRw(v => !v)}>{rw ? t('Pakai pertanyaan asli', 'Use the original question') : t('Coba query rewriting', 'Try query rewriting')}</Btn></Chips>}
          {(m === 'bm25' || m === 'hybrid') && <>
            <Slider label="BM25 k₁" value={k1} min={0.2} max={3} step={0.1} onChange={setK1} display={fx(k1, 1)} />
            <Slider label="BM25 b" value={b} min={0} max={1} step={0.05} onChange={setB} display={fx(b, 2)} />
          </>}
          {gold && <Readouts><Readout label={t('peringkat dokumen benar', 'rank of the correct document')} value={goldRank} sub={goldRank === 1 ? t('tepat di atas', 'right at the top') : goldRank <= 3 ? t('masuk top-3', 'inside the top 3') : t('di luar top-3', 'outside the top 3')} /><Readout label="1 / rank" value={fx(1 / goldRank, 3)} /></Readouts>}
          <div className="mb-3 overflow-x-auto rounded-[10px] border border-line">
            <table className="w-full text-[12.5px]"><thead><tr className="text-mute"><th className="px-2 py-1.5 text-left font-medium">{t('Metode', 'Method')}</th><th className="px-2 text-right font-medium">R@1</th><th className="px-2 text-right font-medium">R@3</th><th className="px-2 text-right font-medium">MRR</th></tr></thead>
              <tbody>{(['word', 'bm25', 'char', 'hybrid'] as Method[]).map(x => <tr key={x} className={`border-t border-line ${x === m ? 'bg-[rgba(122,162,255,.1)]' : ''}`}><td className="px-2 py-1.5 text-ink">{N[x]}</td><td className="px-2 text-right font-mono">{pct(evals[x].r1)}</td><td className="px-2 text-right font-mono">{pct(evals[x].r3)}</td><td className={`px-2 text-right font-mono ${x === best ? 'text-mint' : ''}`}>{fx(evals[x].mrr, 3)}</td></tr>)}</tbody>
            </table>
          </div>
          <div className="mb-1 text-[12.5px] text-mute">{t(`Peringkat dokumen benar untuk 25 pertanyaan (${N[m]}). Klik untuk membuka.`, `Rank of the correct document for all 25 questions (${N[m]}). Click to open.`)}</div>
          <div className="mb-3 flex flex-wrap gap-1">{evals[m].ranks.map((r, i) => <button key={i} type="button" onClick={() => { setQi(i); setCustom(null); setRw(false) }} title={qs[i].q}
            className={`min-h-8 min-w-8 rounded-md border font-mono text-[11.5px] ${i === qi && custom === null ? 'border-white' : 'border-transparent'} ${r === 1 ? 'bg-[rgba(71,215,195,.28)] text-ink' : r <= 3 ? 'bg-[rgba(255,207,107,.25)] text-ink' : 'bg-[rgba(255,123,123,.3)] text-ink'}`}>{r}</button>)}</div>
          <Say>{m === 'word' || m === 'bm25' ? t('Metode sparse hanya melihat kata yang sama persis (disorot kuning). Sinonim dan imbuhan berbeda tidak terhitung.', 'Sparse methods only see exactly matching words (highlighted yellow). Synonyms and different word forms do not count.') : m === 'char' ? t('N-gram karakter mencocokkan potongan 3–5 huruf, sehingga bentuk kata yang berbeda tetap berbagi potongan yang sama.', 'Character n-grams match 3–5 letter pieces, so different forms of a word still share pieces.') : t('Hybrid menggabungkan peringkat BM25 dan n-gram karakter dengan RRF (k = 60), tanpa melihat skala skornya.', 'Hybrid combines the BM25 and character n-gram rankings with RRF (k = 60), without looking at the score scales.')}</Say>
          <Hint>{t('Hijau = peringkat 1, kuning = 2–3, merah = di luar top-3. Seri skor dipecah menurut nomor dokumen. Contoh rewrite ditulis seperti yang biasa dihasilkan LLM, bukan dipanggil dari LLM.', 'Green = rank 1, yellow = 2–3, red = outside the top 3. Score ties are broken by document number. The rewrite examples are written the way an LLM typically would, not generated by one.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}

/** Chunking per kata dengan overlap, pada tiga dokumen pertama. */
export function ChunkLab() {
  const t = useT(), lang = useLang()
  const text = DOCS[lang].slice(0, 3).map(d => d.isi).join(' ')
  const [size, setSize] = useState(200), [ov, setOv] = useState(0)
  const chunks = chunkText(text, size, ov)
  const cut = chunks.slice(0, -1).filter(c => !/[.!?]$/.test(c.text)).length
  const COLS = ['rgba(122,162,255,.16)', 'rgba(71,215,195,.16)', 'rgba(255,207,107,.16)', 'rgba(180,156,255,.18)', 'rgba(255,123,123,.16)']
  return (
    <Lab title={t('Chunking: ukuran potongan dan overlap', 'Chunking: chunk size and overlap')} desc={t(`Tiga dokumen pertama (${text.length} karakter) dipotong per kata menjadi chunk sekitar ukuran yang dipilih. Overlap mengulang beberapa kata terakhir chunk sebelumnya, supaya kalimat yang terpotong tetap utuh di salah satu chunk.`, `The first three documents (${text.length} characters) are cut word by word into chunks of about the chosen size. Overlap repeats the last few words of the previous chunk, so a sentence that gets cut stays whole in one of the chunks.`)}>
      <LabBody>
        <div className="grid min-w-0 content-start gap-2 border-b border-line p-4 lg:border-b-0 lg:border-r">
          {chunks.map((c, i) => { const prev = chunks[i - 1], shared = prev ? Math.max(0, prev.end - c.start) : 0, words = c.text.split(' ')
            return <div key={i} className="rounded-lg border border-line p-2.5 text-[13px] leading-relaxed" style={{ background: COLS[i % COLS.length] }}>
              <div className="mb-0.5 font-mono text-[11.5px] text-mute">chunk {i + 1} · {c.text.length} {t('karakter', 'characters')}{shared > 0 && ` · ${shared} ${t('kata overlap', 'overlapping words')}`}</div>
              <span className="text-ink">{shared > 0 && <span className="rounded bg-[rgba(255,255,255,.12)] px-0.5 italic text-soft">{words.slice(0, shared).join(' ')}</span>}{shared > 0 ? ' ' : ''}{words.slice(shared).join(' ')}</span>
              {i < chunks.length - 1 && !/[.!?]$/.test(c.text) && <span className="ml-1 text-coral">✂</span>}
            </div> })}
        </div>
        <Side>
          <Slider label={t('Ukuran chunk (karakter)', 'Chunk size (characters)')} value={size} min={80} max={400} step={20} onChange={setSize} />
          <Slider label={t('Overlap (karakter)', 'Overlap (characters)')} value={ov} min={0} max={120} step={10} onChange={setOv} />
          <Chips className="mb-3"><Btn small onClick={() => { setSize(200); setOv(0) }}>{t('200, tanpa overlap', '200, no overlap')}</Btn><Btn small onClick={() => { setSize(200); setOv(50) }}>{t('200, overlap 50', '200, overlap 50')}</Btn></Chips>
          <Readouts><Readout label={t('jumlah chunk', 'number of chunks')} value={chunks.length} /><Readout label={t('chunk terpotong di tengah kalimat', 'chunks cut mid-sentence')} value={cut} /></Readouts>
          <Say>{ov === 0 ? t(<>Tanpa overlap, kalimat di batas chunk terbelah dua (tanda ✂). Potongan seperti “… melalui menu Pesanan” dan “Saya. …” kehilangan maknanya.</>, <>Without overlap, sentences at chunk boundaries are split in two (marked ✂). Pieces like “… through the My Orders” and “menu. …” lose their meaning.</>) : t(<>Kata-kata yang miring diulang dari chunk sebelumnya. Kalimat yang terbelah kini utuh di salah satu chunk. Harganya: total teks yang di-index bertambah.</>, <>The italic words are repeated from the previous chunk. A sentence that was split is now whole in one of the chunks. The price: more total text to index.</>)}</Say>
          <Hint>{t('Panduan praktis: 200–800 token dengan overlap 10–20%, idealnya dipotong di batas paragraf atau subjudul, dan setiap chunk diberi judul dokumennya.', 'Rule of thumb: 200–800 tokens with 10–20% overlap, ideally cut at paragraph or heading boundaries, with each chunk tagged with its document title.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}
