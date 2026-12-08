import { useMemo, useRef, useState } from 'react'
import { useT } from '../../../lib/i18n'
import { useCanvas, useRaf, useVisible } from '../../../lib/canvas'
import { C, dot, txt } from '../../../lib/draw'
import { fx, reducedMotion } from '../../../lib/format'
import { rng } from '../../../lib/rng'
import { Badge, Btn, Chips, Hint, Lab, LabBody, Legend, Readout, Readouts, Say, Side, Slider, Stage } from '../../ui/Lab'

/* ---------------- BPE langkah demi langkah ---------------- */
const DEFAULT = 'makan makanan dimakan pemakan makan minum minuman diminum'
type Merge = { a: string; b: string; n: number; total: number }
function bpe(text: string, maxSteps = 40) {
  let words = text.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 40).map(w => [...w, '_'])
  const states = [words], merges: Merge[] = []
  for (let s = 0; s < maxSteps; s++) {
    const cnt = new Map<string, number>()
    for (const w of words) for (let i = 0; i < w.length - 1; i++) { const k = w[i] + '\u0000' + w[i + 1]; cnt.set(k, (cnt.get(k) ?? 0) + 1) }
    let best = '', bn = 1
    for (const [k, n] of cnt) if (n > bn) { best = k; bn = n } // urutan kemunculan pertama memecah seri, seperti Counter.most_common
    if (!best) break
    const [a, b] = best.split('\u0000')
    words = words.map(w => { const o: string[] = []; for (let i = 0; i < w.length; i++) { if (i < w.length - 1 && w[i] === a && w[i + 1] === b) { o.push(a + b); i++ } else o.push(w[i]) } return o })
    states.push(words); merges.push({ a, b, n: bn, total: words.reduce((s2, w) => s2 + w.length, 0) })
  }
  return { states, merges }
}
const HUE = (t: string) => { let h = 0; for (const c of t) h = (h * 31 + c.charCodeAt(0)) % 360; return h }

export function BpeLab() {
  const t = useT()
  const [text, setText] = useState(DEFAULT), [step, setStep] = useState(6)
  const { states, merges } = useMemo(() => bpe(text), [text])
  const k = Math.min(step, merges.length), words = states[k]
  const total = words.reduce((s, w) => s + w.length, 0), uniq = new Set(words.flat()).size
  const cur = k > 0 ? merges[k - 1] : null
  return (
    <Lab title={t('BPE: menggabungkan pasangan yang paling sering muncul', 'BPE: merging the pair that appears most often')} desc={t('Mulai dari karakter, lalu setiap langkah menggabungkan pasangan token bersebelahan yang paling sering muncul. Tanda _ menandai akhir kata. Ganti teksnya dengan kalimatmu sendiri.', 'Start from characters, then at each step merge the adjacent pair of tokens that appears most often. The _ marks the end of a word. Replace the text with your own sentences, in any language.')}>
      <LabBody>
        <div className="min-w-0 border-b border-line p-4 lg:border-b-0 lg:border-r">
          <textarea value={text} onChange={e => { setText(e.target.value); setStep(0) }} rows={2} spellCheck={false}
            className="mb-4 w-full resize-y rounded-[10px] border border-line2 bg-[#0d1422] px-3 py-2 font-mono text-[13.5px] text-ink outline-none focus:border-blue" aria-label={t('Teks korpus', 'Corpus text')} />
          <div className="flex flex-wrap gap-x-4 gap-y-3">
            {words.map((w, i) => (
              <div key={i} className="flex flex-wrap gap-[3px]">
                {w.map((tk, j) => {
                  const fresh = cur && tk === cur.a + cur.b
                  return <span key={j} className={`rounded-md px-1.5 py-0.5 font-mono text-[13.5px] ${fresh ? 'ring-2 ring-sun' : ''}`} style={{ background: tk.length > 1 ? `hsla(${HUE(tk)},70%,62%,.22)` : '#141c2c', color: tk.length > 1 ? `hsl(${HUE(tk)},80%,78%)` : C.soft }}>{tk}</span>
                })}
              </div>
            ))}
          </div>
          <div className="mt-5 max-h-[180px] overflow-y-auto rounded-[10px] border border-line">
            <table className="w-full text-[13px]"><tbody>
              {merges.slice(0, 20).map((m, i) => (
                <tr key={i} onClick={() => setStep(i + 1)} className={`cursor-pointer border-b border-line last:border-0 ${i + 1 === k ? 'bg-[rgba(255,207,107,.12)]' : i < k ? '' : 'opacity-45'}`}>
                  <td className="px-2.5 py-1.5 text-mute">{i + 1}</td>
                  <td className="px-2 py-1.5 font-mono text-ink">{m.a} + {m.b} → <b>{m.a + m.b}</b></td>
                  <td className="px-2 py-1.5 text-right text-soft">{m.n}×</td>
                  <td className="px-2.5 py-1.5 text-right font-mono text-mute">{m.total} {t('token', 'tokens')}</td>
                </tr>
              ))}
            </tbody></table>
          </div>
        </div>
        <Side>
          <Slider label={t('Jumlah merge', 'Number of merges')} value={k} min={0} max={Math.max(1, merges.length)} step={1} onChange={setStep} />
          <Chips className="mb-3.5">
            <Btn primary onClick={() => setStep(Math.min(merges.length, k + 1))} disabled={k >= merges.length}>{t('Merge berikutnya ▸', 'Next merge ▸')}</Btn>
            <Btn onClick={() => setStep(0)}>{t('Ulang', 'Reset')}</Btn>
            {text !== DEFAULT && <Btn onClick={() => { setText(DEFAULT); setStep(6) }}>{t('Contoh', 'Example')}</Btn>}
          </Chips>
          <Readouts>
            <Readout label={t('total token', 'total tokens')} value={total} sub={`${t('awal', 'start')}: ${states[0].reduce((s, w) => s + w.length, 0)}`} />
            <Readout label={t('jenis token berbeda', 'distinct tokens')} value={uniq} />
          </Readouts>
          <Say>{cur ? t(<>Pasangan <b>{cur.a} + {cur.b}</b> muncul {cur.n} kali, jadi digabung menjadi token baru <b>{cur.a + cur.b}</b>.</>, <>The pair <b>{cur.a} + {cur.b}</b> appears {cur.n} times, so it is merged into a new token <b>{cur.a + cur.b}</b>.</>) : t('Semua kata masih dipecah per karakter.', 'Every word is still split into characters.')} {k >= merges.length && merges.length > 0 && t('Tidak ada lagi pasangan yang muncul lebih dari sekali.', 'No pair appears more than once anymore.')}</Say>
          <Hint>{t('Contoh bawaan sama dengan tabel di teks: setelah 6 merge, “dimakan” menjadi d · i · makan_. Tokenizer sungguhan menjalankan puluhan ribu merge pada korpus raksasa.', 'The built-in example matches the table in the text: after 6 merges, “dimakan” (eaten) becomes d · i · makan_. Real tokenizers run tens of thousands of merges on huge corpora.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}

/* ---------------- Embedding: kata yang muncul di konteks mirip saling mendekat ---------------- */
const SUBJ = ['Ani', 'Budi', 'Citra', 'Dimas', 'ibu', 'ayah', 'adik', 'kakak', 'guru itu', 'petani itu', 'nelayan itu', 'dokter itu', 'mahasiswa itu', 'anak kecil itu', 'pedagang itu']
const KERJA: Record<string, string[]> = {
  makan: ['nasi goreng', 'sate ayam', 'bakso', 'pisang goreng', 'roti bakar', 'soto ayam'],
  minum: ['teh manis', 'kopi hitam', 'air putih', 'jus jeruk', 'es kelapa'],
  membaca: ['buku cerita', 'koran pagi', 'novel lama', 'majalah sains', 'surat dari nenek'],
  menulis: ['surat panjang', 'puisi pendek', 'laporan harian', 'catatan kuliah', 'cerita lucu'],
  membeli: ['sayur segar', 'ikan laut', 'beras baru', 'buah mangga', 'sepatu hitam'],
  memasak: ['sayur asem', 'rendang', 'nasi uduk', 'sop buntut', 'tempe goreng'],
}
const TEMPAT = ['di rumah', 'di pasar', 'di sekolah', 'di kantor', 'di warung', 'di taman', 'di dapur', 'di perpustakaan']
const WAKTU = ['pagi ini', 'kemarin sore', 'setiap hari', 'pada malam hari', 'minggu lalu', 'sebelum tidur', 'saat hujan']
const RASA = ['senang', 'lelah', 'lapar', 'gembira', 'sedih', 'bersemangat']
const ALASAN = ['karena hari ini libur', 'karena cuaca cerah', 'karena pekerjaannya selesai', 'karena bertemu teman lama', 'karena hujan turun deras', 'karena ujiannya sulit']
const CATS: [string, string, string[]][] = [
  ['orang', C.blue, ['ani', 'budi', 'citra', 'dimas', 'ibu', 'ayah', 'adik', 'kakak', 'guru', 'petani', 'nelayan', 'dokter', 'mahasiswa', 'pedagang']],
  ['makanan', C.coral, ['nasi', 'sate', 'bakso', 'pisang', 'roti', 'soto', 'rendang', 'sop', 'tempe', 'goreng', 'bakar']],
  ['minuman', C.mint, ['teh', 'kopi', 'air', 'jus', 'es', 'kelapa', 'jeruk', 'putih', 'manis']],
  ['bacaan & tulisan', C.violet, ['buku', 'koran', 'novel', 'majalah', 'surat', 'puisi', 'laporan', 'catatan', 'cerita']],
  ['tempat', C.sun, ['rumah', 'pasar', 'sekolah', 'kantor', 'warung', 'taman', 'dapur', 'perpustakaan']],
  ['perasaan', '#ff9ad5', ['senang', 'lelah', 'lapar', 'gembira', 'sedih', 'bersemangat']],
  ['kata kerja', '#9ad06b', ['makan', 'minum', 'membaca', 'menulis', 'membeli', 'memasak']],
]
const CAT_OF = new Map(CATS.flatMap(([n, col, ws]) => ws.map(w => [w, { n, col }] as const)))
const CAT_EN: Record<string, string> = { orang: 'people', makanan: 'food', minuman: 'drinks', 'bacaan & tulisan': 'reading & writing', tempat: 'places', perasaan: 'feelings', 'kata kerja': 'verbs' }
const GLOSS: Record<string, string> = { ibu: 'mother', ayah: 'father', adik: 'younger sibling', kakak: 'older sibling', guru: 'teacher', petani: 'farmer', nelayan: 'fisher', dokter: 'doctor', mahasiswa: 'student', pedagang: 'trader', nasi: 'rice', sate: 'satay', bakso: 'meatballs', pisang: 'banana', roti: 'bread', soto: 'soup', sop: 'soup', tempe: 'tempeh', goreng: 'fried', bakar: 'toasted', teh: 'tea', kopi: 'coffee', air: 'water', jus: 'juice', es: 'ice', kelapa: 'coconut', jeruk: 'orange', putih: 'white', manis: 'sweet', buku: 'book', koran: 'newspaper', majalah: 'magazine', surat: 'letter', puisi: 'poem', laporan: 'report', catatan: 'notes', cerita: 'story', rumah: 'home', pasar: 'market', sekolah: 'school', kantor: 'office', warung: 'food stall', taman: 'park', dapur: 'kitchen', perpustakaan: 'library', senang: 'happy', lelah: 'tired', lapar: 'hungry', gembira: 'cheerful', sedih: 'sad', bersemangat: 'excited', makan: 'eat', minum: 'drink', membaca: 'read', menulis: 'write', membeli: 'buy', memasak: 'cook' }

function corpus() {
  const r = rng(42), pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)], out: string[][] = []
  for (let i = 0; i < 3000; i++) {
    const s = pick(SUBJ), k = pick(Object.keys(KERJA)), o = pick(KERJA[k]), p = r()
    const t = p < 0.4 ? `${s} ${k} ${o} ${pick(TEMPAT)} ${pick(WAKTU)}` : p < 0.7 ? `${s} merasa ${pick(RASA)} ${pick(ALASAN)}` : `${s} suka ${k} ${o} ${pick(TEMPAT)}`
    out.push(t.toLowerCase().split(' '))
  }
  return out
}
const DIM = 8, EPOCHS = 3
type Emb = { vocab: string[]; W: Float32Array; Cx: Float32Array; pairs: Int32Array; neg: Int32Array; done: number; r: () => number }
function setup(): Emb {
  const sents = corpus(), cnt = new Map<string, number>()
  sents.forEach(s => s.forEach(w => cnt.set(w, (cnt.get(w) ?? 0) + 1)))
  const vocab = [...cnt].filter(([, c]) => c >= 20).map(([w]) => w), ix = new Map(vocab.map((w, i) => [w, i]))
  const pr: number[] = []
  sents.forEach(s => s.forEach((w, i) => { if (!ix.has(w)) return; for (let j = Math.max(0, i - 2); j < Math.min(s.length, i + 3); j++) if (j !== i && ix.has(s[j])) pr.push(ix.get(w)!, ix.get(s[j])!) }))
  const r = rng(3), pairs = new Int32Array(pr)
  for (let i = pairs.length / 2 - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); for (const o of [0, 1]) { const t = pairs[2 * i + o]; pairs[2 * i + o] = pairs[2 * j + o]; pairs[2 * j + o] = t } }
  const tab: number[] = []; vocab.forEach((w, i) => { const n = Math.round((cnt.get(w)! ** 0.75) / 4); for (let k = 0; k < n; k++) tab.push(i) })
  const W = new Float32Array(vocab.length * DIM), Cx = new Float32Array(vocab.length * DIM)
  for (let i = 0; i < W.length; i++) { W[i] = r.n() * 0.1; Cx[i] = r.n() * 0.1 }
  return { vocab, W, Cx, pairs, neg: new Int32Array(tab), done: 0, r }
}
function trainSteps(e: Emb, n: number) {
  const { W, Cx, pairs, neg, r } = e, P = pairs.length / 2, total = P * EPOCHS, sig = (x: number) => 1 / (1 + Math.exp(-x)), ga = new Float32Array(DIM)
  for (let s = 0; s < n && e.done < total; s++, e.done++) {
    const lr = 0.05 * (1 - e.done / total) + 0.002, q = e.done % P, a = pairs[2 * q] * DIM
    ga.fill(0)
    for (let k = 0; k < 5; k++) {
      const b = (k === 0 ? pairs[2 * q + 1] : neg[Math.floor(r() * neg.length)]) * DIM, lab = k === 0 ? 1 : 0
      let d = 0; for (let i = 0; i < DIM; i++) d += W[a + i] * Cx[b + i]
      const g = sig(d) - lab
      for (let i = 0; i < DIM; i++) { ga[i] += g * Cx[b + i]; Cx[b + i] -= lr * g * W[a + i] }
    }
    for (let i = 0; i < DIM; i++) W[a + i] -= lr * ga[i]
  }
}
function pca2(e: Emb, idx: number[], prev: number[][] | null) {
  const n = idx.length, mean = new Array(DIM).fill(0)
  idx.forEach(i => { for (let d = 0; d < DIM; d++) mean[d] += e.W[i * DIM + d] / n })
  const X = idx.map(i => Array.from({ length: DIM }, (_, d) => e.W[i * DIM + d] - mean[d]))
  const Cv = Array.from({ length: DIM }, (_, a) => Array.from({ length: DIM }, (_, b) => X.reduce((s, x) => s + x[a] * x[b], 0)))
  const axes: number[][] = []
  for (let k = 0; k < 2; k++) {
    let v = prev ? [...prev[k]] : Array.from({ length: DIM }, (_, i) => Math.cos(i + k))
    for (let it = 0; it < 60; it++) {
      let w = Cv.map(row => row.reduce((s, c, j) => s + c * v[j], 0))
      axes.forEach(u => { const p = w.reduce((s, c, j) => s + c * u[j], 0); w = w.map((c, j) => c - p * u[j]) })
      const nn = Math.hypot(...w) || 1; v = w.map(c => c / nn)
    }
    if (prev && v.reduce((s, c, j) => s + c * prev[k][j], 0) < 0) v = v.map(c => -c)
    axes.push(v)
  }
  return { pts: X.map(x => axes.map(a => a.reduce((s, c, j) => s + c * x[j], 0))), axes }
}

export function EmbeddingLab() {
  const t = useT()
  const E = useRef<Emb | null>(null)
  if (!E.current) E.current = setup()
  const e = E.current
  const shown = useMemo(() => e.vocab.map((w, i) => [w, i] as const).filter(([w]) => CAT_OF.has(w)).map(([, i]) => i), [e])
  const [, tick] = useState(0), [playing, setPlaying] = useState(false), [sel, setSel] = useState('teh')
  const axes = useRef<number[][] | null>(null)
  const box = useRef<HTMLDivElement>(null), vis = useVisible(box)
  const total = (e.pairs.length / 2) * EPOCHS
  useRaf(() => { trainSteps(e, 2500); tick(v => v + 1); if (e.done >= total) setPlaying(false) }, playing && vis)
  const nn = useMemo(() => {
    const i = e.vocab.indexOf(sel); if (i < 0) return []
    const v = (j: number) => e.W.subarray(j * DIM, j * DIM + DIM), a = v(i), na = Math.hypot(...a)
    return e.vocab.map((w, j) => { const b = v(j); let d = 0; for (let k = 0; k < DIM; k++) d += a[k] * b[k]; return { w, s: d / (na * Math.hypot(...b)) } }).filter(o => o.w !== sel).sort((x, y) => y.s - x.s).slice(0, 5)
  }, [sel, e.done]) // eslint-disable-line react-hooks/exhaustive-deps
  const geo = useRef<{ pts: { x: number; y: number; w: string }[] }>({ pts: [] })
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    const p = pca2(e, shown, axes.current); axes.current = p.axes
    const q90 = (a: number[]) => { const b = a.map(Math.abs).sort((u, v) => u - v); return Math.max(b[Math.floor(b.length * 0.9)], 1e-6) }
    const xs = p.pts.map(q => q[0]), ys = p.pts.map(q => q[1]), mx = q90(xs), my = q90(ys), pad = 30
    const X = (v: number) => W / 2 + Math.max(-1.12, Math.min(1.12, v / mx)) * (W / 2 - pad - 40) * 0.88, Y = (v: number) => H / 2 - Math.max(-1.12, Math.min(1.12, v / my)) * (H / 2 - pad) * 0.88
    const near = new Set(nn.map(o => o.w)), narrow = W < 560
    geo.current.pts = []
    const boxes: number[][] = [], labels: [string, number, number, boolean][] = []
    shown.forEach((vi, k) => {
      const w = e.vocab[vi], x = X(p.pts[k][0]), y = Y(p.pts[k][1]), cat = CAT_OF.get(w)!, hot = w === sel || near.has(w)
      geo.current.pts.push({ x, y, w })
      dot(c, x, y, hot ? 5.5 : 3.6, cat.col)
      labels.push([w, x, y, hot])
    })
    // label penting dulu, lalu yang lain hanya jika tidak bertabrakan
    labels.sort((a, b) => Number(b[0] === sel) - Number(a[0] === sel) || Number(b[3]) - Number(a[3])).forEach(([w, x, y, hot]) => {
      if (narrow && !hot) return
      c.font = `${hot ? 600 : 400} ${hot ? 12.5 : 10.5}px Inter`
      const bw = c.measureText(w).width, r = [x + 5, y - 13, x + 7 + bw, y - 1]
      if (w !== sel && boxes.some(b => r[0] < b[2] && r[2] > b[0] && r[1] < b[3] && r[3] > b[1])) return
      boxes.push(r); txt(c, w, x + 6, y - 6, hot ? C.ink : 'rgba(198,208,228,.72)', 'left', hot ? 12.5 : 10.5, hot ? 600 : 400)
    })
    const s = geo.current.pts.find(q => q.w === sel)
    if (s) { c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.beginPath(); c.arc(s.x, s.y, 9, 0, 7); c.stroke() }
    txt(c, `${fx((e.done / total) * 100, 0)}% training`, 10, 14, C.mute, 'left', 11)
  }, [e.done, sel, nn, t])
  const onPick = (ev: React.PointerEvent) => {
    const r = (ev.currentTarget as HTMLElement).getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top
    let best: string | null = null, bd = 22 * 22
    geo.current.pts.forEach(q => { const d = (q.x - x) ** 2 + (q.y - y) ** 2; if (d < bd) { bd = d; best = q.w } })
    if (best) setSel(best)
  }
  return (
    <Lab title={t('Embedding belajar sendiri: kata dengan konteks mirip saling mendekat', 'Embeddings learn by themselves: words with similar contexts move together')} desc={t('Setiap kata dimulai dari vektor acak 8 dimensi. Training gaya word2vec di browser menarik kata yang sering muncul berdekatan dalam 3.000 kalimat korpus mini-project. Peta ini proyeksi 2D (PCA) dari vektor-vektor itu. Tekan Latih, lalu klik sebuah kata.', 'Every word starts as a random 8-dimensional vector. word2vec-style training in the browser pulls together words that often appear near each other in the 3,000 sentences of the mini-project corpus (Indonesian). The map is a 2D projection (PCA) of those vectors. Press Train, then click a word.')}>
      <div ref={box}><LabBody>
        <div className="stage relative min-h-[420px] border-b border-line lg:border-b-0 lg:border-r" onPointerDown={onPick}>
          <canvas ref={ref} className="absolute inset-0 h-full w-full" />
        </div>
        <Side>
          <Chips className="mb-3">
            <Btn primary onClick={() => { if (reducedMotion()) { trainSteps(e, total); tick(v => v + 1); return } if (e.done >= total) { E.current = setup(); axes.current = null } setPlaying(p => !p) }}>{playing ? t('❚❚ Jeda', '❚❚ Pause') : e.done >= total ? t('▶ Latih ulang', '▶ Train again') : t('▶ Latih', '▶ Train')}</Btn>
          </Chips>
          <Chips className="mb-3.5">{['teh', 'nasi', 'pasar', 'senang', 'budi', 'novel'].map(w => <Btn key={w} small active={sel === w} onClick={() => setSel(w)}>{t(w, GLOSS[w] ? `${w} · ${GLOSS[w]}` : w)}</Btn>)}</Chips>
          <div className="mb-3 rounded-[10px] border border-line bg-[#0d1422] p-3">
            <div className="mb-1.5 text-[12.5px] text-mute">{t('Paling mirip dengan', 'Most similar to')} <b className="text-ink">{t(sel, GLOSS[sel] ? `${sel} (${GLOSS[sel]})` : sel)}</b> {t('(cosine similarity, 8 dimensi)', '(cosine similarity, 8 dimensions)')}</div>
            {nn.map(o => <div key={o.w} className="flex justify-between font-mono text-[13px]"><span style={{ color: CAT_OF.get(o.w)?.col ?? C.soft }}>{t(o.w, GLOSS[o.w] ? `${o.w} (${GLOSS[o.w]})` : o.w)}</span><span className="text-soft">{fx(o.s, 2)}</span></div>)}
          </div>
          <Say>{e.done === 0 ? t('Posisi masih acak: tetangga terdekat belum bermakna.', 'Positions are still random: the nearest neighbors mean nothing yet.') : e.done < total ? t('Kata-kata mulai berkelompok…', 'Words are starting to cluster…') : t(<><Badge>selesai</Badge> Tidak ada yang memberi tahu model bahwa teh dan kopi sama-sama minuman. Ia menyimpulkannya karena keduanya muncul setelah “minum”.</>, <><Badge>done</Badge> Nobody told the model that teh (tea) and kopi (coffee) are both drinks. It concluded that because both appear after “minum” (drink).</>)}</Say>
          <Legend items={CATS.map(([n, col]) => [col, t(n, CAT_EN[n])] as [string, string])} />
          <Hint>{t('Kata fungsi seperti “di” dan “itu” ikut dilatih tapi tidak digambar. Proyeksi 2D membuang sebagian informasi, jadi daftar tetangga (dihitung di 8 dimensi) lebih akurat daripada jarak di peta.', 'Function words like “di” (at) and “itu” (that) are trained too but not drawn. The 2D projection throws away some information, so the neighbor list (computed in 8 dimensions) is more accurate than distances on the map.')}</Hint>
        </Side>
      </LabBody></div>
    </Lab>
  )
}
