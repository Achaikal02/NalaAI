import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useT } from '../../../lib/i18n'
import { useCanvas, useVisible } from '../../../lib/canvas'
import { C, txt } from '../../../lib/draw'
import { clamp, fx } from '../../../lib/format'
import { loadMiniGPT, MiniGPT, sampleFrom } from '../../../lib/minigpt'
import { softmax } from '../../../lib/nn'
import { rng } from '../../../lib/rng'
import { Badge, Btn, Chips, Hint, Lab, LabBody, Readout, Readouts, Say, Side, Slider, Stage, Toggle } from '../../ui/Lab'

/** Memuat mini-GPT (0,7 MB) hanya saat lab terlihat. */
function useMiniGPT(box: React.RefObject<HTMLElement | null>) {
  const vis = useVisible(box)
  const [st, setSt] = useState<{ m: MiniGPT | null; err: string | null }>({ m: null, err: null })
  useEffect(() => {
    if (!vis || st.m) return
    let live = true
    loadMiniGPT().then(m => live && setSt({ m, err: null })).catch(() => live && setSt({ m: null, err: 'Bobot model gagal dimuat. Periksa koneksi lalu muat ulang halaman.' }))
    return () => { live = false }
  }, [vis, st.m])
  return st
}
function Loading({ err }: { err: string | null }) {
  const t = useT()
  return <div className="grid min-h-[300px] place-items-center p-6 text-center text-sm text-soft">{err ? t(err, 'Failed to load the model weights. Check your connection, then reload the page.') : t('Memuat bobot mini-GPT (0,7 MB)…', 'Loading the mini-GPT weights (0.7 MB)…')}</div>
}
function Live({ title, desc, children }: { title: string; desc: string; children: (m: MiniGPT) => ReactNode }) {
  const box = useRef<HTMLDivElement>(null), { m, err } = useMiniGPT(box)
  return <Lab title={title} desc={desc}><div ref={box}>{m ? children(m) : <Loading err={err} />}</div></Lab>
}
const show = (ch: string) => (ch === '\n' ? '↵' : ch === ' ' ? '␣' : ch)
const clean = (m: MiniGPT, s: string) => [...s].filter(c => c in m.stoi).join('')

/* ---------------- Peta attention mini-GPT, dihitung langsung ---------------- */
function AttentionMapLabInner({ m }: { m: MiniGPT }) {
  const t = useT()
  const [text, setText] = useState('Ani minum teh manis'), [lh, setLh] = useState<[number, number]>([0, 2]), [row, setRow] = useState<number | null>(null)
  const input = m ? '\n' + clean(m, text).slice(0, 47) : ''
  const fw = useMemo(() => (m ? m.forward(m.encode(input), true) : null), [m, input])
  const chars = [...input]
  const stats = useMemo(() => {
    if (!fw) return null
    return fw.attn.map(layer => layer.map(A => {
      const T = A.length; let prev = 0, self = 0, sp = 0
      const spaces = chars.map((c, i) => (c === ' ' || c === '\n' ? i : -1)).filter(i => i >= 0)
      for (let t = 0; t < T; t++) { if (t > 0) prev += A[t][t - 1]; self += A[t][t]; if (t > 0) sp += spaces.filter(i => i <= t).reduce((s, i) => s + A[t][i], 0) }
      return { prev: prev / Math.max(1, T - 1), self: self / T, sp: sp / Math.max(1, T - 1) }
    }))
  }, [fw]) // eslint-disable-line react-hooks/exhaustive-deps
  const A = fw?.attn[lh[0]][lh[1]]
  const geo = useRef({ x0: 0, y0: 0, cs: 0, n: 0 })
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    if (!A) return
    const n = A.length, cs = Math.min((W - 40) / n, (H - 44) / n), x0 = 30 + (W - 40 - cs * n) / 2, y0 = 30
    geo.current = { x0, y0, cs, n }
    for (let t = 0; t < n; t++) for (let u = 0; u < n; u++) {
      const v = u <= t ? A[t][u] : -1
      c.fillStyle = v < 0 ? '#0b111c' : `rgba(255,207,107,${0.05 + 0.95 * Math.sqrt(v)})`
      c.fillRect(x0 + u * cs + 0.5, y0 + t * cs + 0.5, cs - 1, cs - 1)
    }
    const fs = clamp(cs * 0.75, 8, 12)
    chars.forEach((ch, i) => { txt(c, show(ch), x0 + i * cs + cs / 2, y0 - 9, ch === ' ' ? C.mute : C.soft, 'center', fs, 500, '"JetBrains Mono",monospace'); txt(c, show(ch), x0 - 8, y0 + i * cs + cs / 2, row === i ? C.sun : ch === ' ' ? C.mute : C.soft, 'right', fs, 500, '"JetBrains Mono",monospace') })
    if (row !== null && row < n) { c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.strokeRect(x0, y0 + row * cs, (row + 1) * cs, cs) }
    txt(c, t('kolom = token yang dilihat · baris = token yang bertanya · segitiga gelap = masa depan (causal mask)', 'columns = tokens looked at · rows = tokens asking · dark triangle = future (causal mask)'), W - 8, H - 6, C.mute, 'right', 10)
  }, [A, row, t])
  const onPick = (ev: React.PointerEvent) => {
    const r = (ev.currentTarget as HTMLElement).getBoundingClientRect(), g = geo.current
    const ti = Math.floor((ev.clientY - r.top - g.y0) / g.cs); if (ti >= 0 && ti < g.n) setRow(ti)
  }
  const s = stats?.[lh[0]][lh[1]]
  const desc = !s ? '' : s.prev > 0.6 ? t('Head ini hampir selalu melihat karakter tepat sebelumnya.', 'This head almost always looks at the character just before.') : s.sp > 0.45 ? t('Head ini banyak melihat spasi, yaitu batas kata.', 'This head looks a lot at spaces, the boundaries between words.') : s.self > 0.5 ? t('Head ini banyak melihat dirinya sendiri.', 'This head mostly looks at itself.') : t('Pola head ini lebih tersebar; coba kalimat lain untuk menebak fungsinya.', 'This head\'s pattern is more spread out; try another sentence to guess what it does.')
  return (
    <LabBody>
          <div className="stage relative min-h-[420px] border-b border-line lg:border-b-0 lg:border-r" onPointerDown={onPick}><canvas ref={ref} className="absolute inset-0 h-full w-full" /></div>
          <Side>
            <input value={text} onChange={e => { setText(e.target.value); setRow(null) }} maxLength={60} spellCheck={false} aria-label={t('Kalimat', 'Sentence')}
              className="mb-1 w-full rounded-[10px] border border-line2 bg-[#0d1422] px-3 py-2 font-mono text-[14px] text-ink outline-none focus:border-blue" />
            <p className="mb-3 text-[12px] text-mute">{t('Karakter di luar vocabulary model (35 karakter) diabaikan. Maksimal 47 karakter.', 'Characters outside the model\'s vocabulary (35 characters) are ignored. Up to 47 characters. The model was trained on Indonesian.')}</p>
            <div className="mb-3 grid grid-cols-[auto_repeat(4,1fr)] items-center gap-1.5 text-[12.5px]">
              <span />{[1, 2, 3, 4].map(h => <span key={h} className="text-center text-mute">head {h}</span>)}
              {[0, 1, 2].map(l => [<span key={'l' + l} className="pr-1 text-mute">layer {l + 1}</span>, ...[0, 1, 2, 3].map(h => {
                const st = stats?.[l][h], on = lh[0] === l && lh[1] === h
                return <button key={`${l}${h}`} onClick={() => setLh([l, h])} className={`min-h-9 rounded-lg border px-1 font-mono text-[11px] ${on ? 'border-sun bg-[rgba(255,207,107,.14)] text-ink' : 'border-line text-soft hover:border-blue'}`}>{st ? `${fx(st.prev * 100, 0)}%` : ''}</button>
              })])}
            </div>
            <p className="-mt-1 mb-3 text-[12px] text-mute">{t('Angka di tombol = rata-rata perhatian ke karakter sebelumnya.', 'Number on each button = average attention to the previous character.')}</p>
            {s && <Readouts>
              <Readout label={t('ke karakter sebelumnya', 'to the previous character')} value={`${fx(s.prev * 100, 0)}%`} />
              <Readout label={t('ke spasi/awal baris', 'to spaces/line start')} value={`${fx(s.sp * 100, 0)}%`} />
            </Readouts>}
            <Say>{row !== null && A && row < A.length ? t(<>Karakter <b>{show(chars[row])}</b> di posisi {row}: perhatian terbesar ke <b>{show(chars[A[row].indexOf(Math.max(...A[row]))])}</b> ({fx(Math.max(...A[row]) * 100, 0)}%). </>, <>Character <b>{show(chars[row])}</b> at position {row}: most attention goes to <b>{show(chars[A[row].indexOf(Math.max(...A[row]))])}</b> ({fx(Math.max(...A[row]) * 100, 0)}%). </>) : null}{desc}</Say>
            <Hint>{t('Teks menyebut layer 1 head 3 (86% ke karakter sebelumnya) dan layer 3 head 1 (banyak ke spasi) untuk kalimat “Ani minum teh manis”. Angka di sini dihitung ulang dari bobot yang sama.', 'The text mentions layer 1 head 3 (86% to the previous character) and layer 3 head 1 (mostly to spaces) for the sentence “Ani minum teh manis”. The numbers here are recomputed from the same weights.')}</Hint>
          </Side>
        </LabBody>
  )
}

export function AttentionMapLab() {
  const t = useT()
  return <Live title={t('Pola attention mini-GPT, dihitung langsung di browser', 'Mini-GPT attention patterns, computed live in the browser')} desc={t('Mini-GPT dari mini-project (3 layer × 4 head) dijalankan di browser dengan bobot hasil training. Ketik kalimatmu sendiri, pilih head, lalu klik sebuah baris untuk melihat ke mana karakter itu “melihat”.', 'The mini-GPT from the mini-project (3 layers × 4 heads) runs in the browser with its trained weights. Type your own sentence, pick a head, then click a row to see where that character “looks”.')}>{m => <AttentionMapLabInner m={m} />}</Live>
}

/* ---------------- Next-token prediction: setiap posisi adalah soal latihan ---------------- */
function NextTokenLabInner({ m }: { m: MiniGPT }) {
  const t = useT()
  const [text, setText] = useState('Ani minum teh manis di warung.'), [pick, setPick] = useState(12)
  const input = m ? '\n' + clean(m, text).slice(0, 62) : ''
  const res = useMemo(() => {
    const ids = m.encode(input), f = m.forward(ids)
    return ids.slice(1).map((tgt, i) => { const p = softmax(f.logits[i]); const top = p.map((v, k) => [k, v] as const).sort((a, b) => b[1] - a[1]).slice(0, 5); return { inp: ids[i], tgt, p: p[tgt], loss: -Math.log(p[tgt] + 1e-12), top } })
  }, [m, input])
  const mean = res && res.length ? res.reduce((s, r) => s + r.loss, 0) / res.length : 0
  const sel = res ? Math.min(pick, res.length - 1) : 0
  const geo = useRef({ x0: 0, cw: 0 })
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    if (!res || !m) return
    const n = res.length, cw = Math.max(16, Math.min(30, (W - 20) / n)), x0 = 10, base = H - 54
    geo.current = { x0, cw }
    const scroll = Math.max(0, (sel + 1) * cw - (W - 20))
    c.save(); c.translate(-scroll, 0)
    txt(c, t('p(karakter yang benar)', 'p(correct character)'), x0, 14, C.soft, 'left', 11.5, 600)
    res.forEach((r, i) => {
      const x = x0 + i * cw, h = r.p * (base - 34), col = r.p > 0.5 ? C.mint : r.p > 0.1 ? C.sun : C.coral
      c.fillStyle = i === sel ? 'rgba(255,255,255,.08)' : 'transparent'; c.fillRect(x, 22, cw, H - 22)
      c.fillStyle = col; c.fillRect(x + 3, base - h, cw - 6, Math.max(1.5, h))
      txt(c, show(m.m.vocab[r.inp]), x + cw / 2, base + 16, C.soft, 'center', 12, 500, '"JetBrains Mono",monospace')
      txt(c, show(m.m.vocab[r.tgt]), x + cw / 2, base + 38, col, 'center', 12, 600, '"JetBrains Mono",monospace')
    })
    c.restore()
    txt(c, 'input', W - 8, base + 16, C.mute, 'right', 10); txt(c, 'target', W - 8, base + 38, C.mute, 'right', 10)
  }, [res, sel, t])
  const onPick = (ev: React.PointerEvent) => {
    if (!res) return
    const r = (ev.currentTarget as HTMLElement).getBoundingClientRect(), g = geo.current, scroll = Math.max(0, (sel + 1) * g.cw - (r.width - 20))
    const i = Math.floor((ev.clientX - r.left + scroll - g.x0) / g.cw); if (i >= 0 && i < res.length) setPick(i)
  }
  const cur = res?.[sel]
  return (
    <LabBody>
          <div className="stage relative min-h-[300px] border-b border-line lg:border-b-0 lg:border-r" onPointerDown={onPick}><canvas ref={ref} className="absolute inset-0 h-full w-full" /></div>
          <Side>
            <input value={text} onChange={e => setText(e.target.value)} maxLength={70} spellCheck={false} aria-label={t('Kalimat', 'Sentence')}
              className="mb-3 w-full rounded-[10px] border border-line2 bg-[#0d1422] px-3 py-2 font-mono text-[14px] text-ink outline-none focus:border-blue" />
            <Chips className="mb-3.5">{['Ani minum teh manis di warung.', 'Ani minum teh pedas di warung.', 'Budi makan sore.', 'Kucing itu lapar.'].map(s => <Btn key={s} small active={text === s} onClick={() => setText(s)}>{s}</Btn>)}</Chips>
            <Readouts>
              <Readout label={t('loss rata-rata', 'mean loss')} value={fx(mean, 3)} sub={`${res.length} ${t('posisi', 'positions')}`} />
              <Readout label="perplexity = e^loss" value={fx(Math.exp(mean), 2)} />
            </Readouts>
            {cur && <div className="mb-3 rounded-[10px] border border-line bg-[#0d1422] p-3 text-[13px]">
              <div className="mb-1.5 text-mute">{t('Setelah', 'After')} “…{show(input[sel]) }”, {t('model menebak:', 'the model guesses:')}</div>
              {cur.top.map(([k, v]) => <div key={k} className="flex items-center gap-2 font-mono"><span className={`w-5 ${k === cur.tgt ? 'text-mint' : 'text-ink'}`}>{show(m.m.vocab[k])}</span><span className="h-2 rounded-full bg-blue" style={{ width: `${Math.max(2, v * 140)}px` }} /><span className="text-soft">{fx(v * 100, 1)}%</span></div>)}
              <div className="mt-1.5 text-soft">{t('Yang benar', 'Correct')}: <b className="text-ink">{show(m.m.vocab[cur.tgt])}</b> · loss {fx(cur.loss, 2)}</div>
            </div>}
            <Say>{mean < 0.4 ? t(<>Kalimat ini sangat mirip pola korpus, jadi model hampir selalu yakin.</>, <>This sentence closely matches the corpus patterns, so the model is almost always sure.</>) : mean < 1.2 ? t(<>Sebagian posisi mengejutkan model (batang merah). Perplexity {fx(Math.exp(mean), 1)} artinya model rata-rata ragu di antara sekitar {Math.round(Math.exp(mean))} pilihan.</>, <>Some positions surprise the model (red bars). A perplexity of {fx(Math.exp(mean), 1)} means the model hesitates among about {Math.round(Math.exp(mean))} choices on average.</>) : t(<><Badge tone="bad">asing</Badge> Pola ini jarang atau tidak ada di korpus, jadi loss-nya tinggi.</>, <><Badge tone="bad">unfamiliar</Badge> This pattern is rare or absent in the corpus, so the loss is high.</>)}</Say>
            <Hint>{t('Batang hijau: p di atas 50%, kuning 10–50%, merah di bawah 10%. Klik sebuah kolom untuk melihat 5 tebakan teratas. Mini-GPT dilatih hanya pada 3.000 kalimat berpola, jadi kata di luar pola itu terasa asing baginya.', 'Green bars: p above 50%, yellow 10–50%, red below 10%. Click a column to see the top 5 guesses. The mini-GPT was trained only on 3,000 templated Indonesian sentences (e.g. “Ani minum teh manis di warung.” = Ani drinks sweet tea at the food stall.), so words outside those patterns feel foreign to it.')}</Hint>
          </Side>
        </LabBody>
  )
}

export function NextTokenLab() {
  const t = useT()
  return <Live title={t('Next-token prediction: teks menjadi labelnya sendiri', 'Next-token prediction: text becomes its own label')} desc={t('Target adalah input yang digeser satu posisi. Di setiap posisi, mini-GPT memberi probabilitas untuk karakter berikutnya. Loss adalah −ln p(karakter yang benar), dirata-rata di semua posisi. Ketik kalimat yang tidak ada polanya di korpus dan lihat loss-nya naik.', 'The target is the input shifted by one position. At each position, the mini-GPT gives probabilities for the next character. The loss is −ln p(correct character), averaged over all positions. Type a sentence whose pattern is not in the corpus and watch the loss rise.')}>{m => <NextTokenLabInner m={m} />}</Live>
}

/* ---------------- Generate teks: sebelum dan sesudah training ---------------- */
function MiniGptLabInner({ m }: { m: MiniGPT }) {
  const t = useT()
  const [prompt, setPrompt] = useState('Ani'), [T, setT] = useState(0.8), [topK, setTopK] = useState(0), [untrained, setUntrained] = useState(false)
  const [out, setOut] = useState(''), [running, setRunning] = useState(false), [seed, setSeed] = useState(1)
  const [lines, setLines] = useState<Set<string> | null>(null)
  const rand = useMemo(() => m ? MiniGPT.randomLike(m) : null, [m])
  const job = useRef(0)
  useEffect(() => {
    if (!m || lines) return
    fetch(`${import.meta.env.BASE_URL}models/mini-gpt/korpus.txt`).then(r => r.text()).then(t => setLines(new Set(t.split('\n').map(s => s.trim()).filter(Boolean)))).catch(() => {})
  }, [m, lines])
  useEffect(() => () => { job.current++ }, [])
  const run = () => {
    if (!m || !rand) return
    const model = untrained ? rand : m, my = ++job.current, r = rng(seed * 7919)
    let ids = m.encode('\n' + clean(m, prompt)), text = clean(m, prompt)
    setOut(text); setRunning(true); setSeed(s => s + 1)
    let n = 0
    const tick = () => {
      if (job.current !== my) return
      for (let k = 0; k < 3 && n < 240; k++, n++) { const id = sampleFrom(model.next(ids), T, topK || null, r); ids.push(id); text += m.m.vocab[id] }
      setOut(text)
      if (n < 240) requestAnimationFrame(tick); else setRunning(false)
    }
    requestAnimationFrame(tick)
  }
  const sentences = out.split('\n').map(s => s.trim()).filter(Boolean)
  const done = !running && sentences.length > 0
  const lastOpen = !out.endsWith('\n') && running
  const tag = (s: string, i: number): ReactNode => {
    if (!lines || untrained || (i === sentences.length - 1 && (lastOpen || !s.endsWith('.')))) return null
    return lines.has(s) ? <span className="ml-2 rounded bg-panel2 px-1.5 text-[11px] text-mute">{t('ada di data latih', 'in training data')}</span> : <span className="ml-2 rounded bg-[rgba(255,207,107,.16)] px-1.5 text-[11px] text-sun">{t('kalimat baru', 'new sentence')}</span>
  }
  const nNew = lines && !untrained ? sentences.filter((s, i) => s.endsWith('.') && !(i === sentences.length - 1 && lastOpen) && !lines.has(s)).length : 0
  return (
    <LabBody>
          <div className="min-h-[340px] border-b border-line p-4 font-mono text-[14px] leading-[1.75] lg:border-b-0 lg:border-r" aria-live="polite">
            {sentences.length === 0 ? <span className="text-mute">{t('Tekan Tulis.', 'Press Write.')}</span> : sentences.map((s, i) => <div key={i} className="text-ink">{s}{tag(s, i)}</div>)}
            {running && <span className="ml-0.5 inline-block h-4 w-2 animate-pulse bg-sun align-middle" />}
          </div>
          <Side>
            <input value={prompt} onChange={e => setPrompt(e.target.value)} maxLength={30} spellCheck={false} aria-label={t('Awal kalimat', 'Sentence start')}
              className="mb-3 w-full rounded-[10px] border border-line2 bg-[#0d1422] px-3 py-2 font-mono text-[14px] text-ink outline-none focus:border-blue" />
            <Slider label="Temperature" value={T} min={0} max={1.6} step={0.1} onChange={setT} display={T === 0 ? '0 (greedy)' : fx(T, 1)} />
            <Chips className="mb-3"><span className="self-center text-sm text-soft">Top-k:</span>{[0, 3, 10].map(k => <Btn key={k} small active={topK === k} onClick={() => setTopK(k)}>{k || t('mati', 'off')}</Btn>)}</Chips>
            <Toggle checked={untrained} onChange={setUntrained}>{t('Pakai model sebelum training (bobot acak)', 'Use the model before training (random weights)')}</Toggle>
            <Chips className="mb-3"><Btn primary onClick={run} disabled={running}>{running ? t('Menulis…', 'Writing…') : t('▶ Tulis', '▶ Write')}</Btn>{running && <Btn onClick={() => { job.current++; setRunning(false) }}>{t('Berhenti', 'Stop')}</Btn>}</Chips>
            {done && !untrained && lines && <Readouts><Readout label={t('kalimat utuh', 'complete sentences')} value={sentences.filter(s => s.endsWith('.')).length} /><Readout label={t('kalimat baru (tidak ada di korpus)', 'new sentences (not in the corpus)')} value={nNew} /></Readouts>}
            <Say>{untrained ? t('Bobot acak: setiap karakter hampir sama mungkinnya, jadi hasilnya acak, persis “Sebelum training” di output mini-project.', 'Random weights: every character is almost equally likely, so the output is random, just like “Before training” in the mini-project output.') : T >= 1.3 ? t('Temperature tinggi: kesalahan ejaan dan kombinasi aneh mulai muncul.', 'High temperature: spelling mistakes and odd combinations start to appear.') : T === 0 ? t('Greedy selalu memilih karakter paling mungkin, jadi hasilnya sama setiap kali dan cenderung berulang.', 'Greedy always picks the most likely character, so the result is the same every time and tends to repeat.') : t(<>Kalimat bertanda <b>kalimat baru</b> tidak ada di data latih. Sebagian wajar, sebagian salah makna seperti “Budi makan sore.”: itulah mekanisme halusinasi dalam skala kecil.</>, <>Sentences tagged <b>new sentence</b> are not in the training data. Some make sense, some are wrong like “Budi makan sore.” (Budi eats afternoon.): that is the hallucination mechanism on a small scale.</>)}</Say>
            <Hint>{t('Teks lengkap korpus (144 ribu karakter) dimuat untuk memeriksa apakah setiap kalimat pernah dilihat model saat training.', 'The full corpus (144 thousand characters) is loaded to check whether each sentence was seen by the model during training. The output is Indonesian because that is what the model was trained on.')}</Hint>
          </Side>
        </LabBody>
  )
}

export function MiniGptLab() {
  const t = useT()
  return <Live title={t('Mini-GPT menulis kalimat, langsung di browser', 'The mini-GPT writes sentences, live in the browser')} desc={t('Model 348.611 parameter dari mini-project, dengan bobot hasil training 1.500 langkah. Setiap karakter dipilih dari distribusi probabilitas lalu dimasukkan kembali sebagai input. Bandingkan dengan model yang bobotnya masih acak.', 'The 348,611-parameter model from the mini-project, with weights from 1,500 training steps. Each character is sampled from the probability distribution, then fed back in as input. Compare it with a model whose weights are still random.')}>{m => <MiniGptLabInner m={m} />}</Live>
}
