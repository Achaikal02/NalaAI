import { useState } from 'react'
import { useT } from '../../../lib/i18n'
import { fx, nf } from '../../../lib/format'
import { Badge, Btn, Chips, Hint, Lab, LabBody, Readout, Readouts, Say, Side, Slider, Toggle } from '../../ui/Lab'

/** Kebutuhan → teknik adaptasi. Aturan dari tabel keputusan Bagian 1. */
export function ChooseLab() {
  const t = useT()
  const NEEDS = [
    { k: 'format', l: t('Format atau nada jawaban tertentu', 'A specific answer format or tone'), to: ['prompt'] },
    { k: 'fresh', l: t('Pengetahuan yang sering berubah (harga, kebijakan, stok)', 'Knowledge that changes often (prices, policies, stock)'), to: ['rag'] },
    { k: 'big', l: t('Dokumen pribadi yang sangat banyak', 'A very large set of private documents'), to: ['rag'] },
    { k: 'cite', l: t('Jawaban harus menunjukkan sumbernya', 'Answers must show their sources'), to: ['rag'] },
    { k: 'style', l: t('Gaya yang konsisten di ribuan panggilan, prompt saja tidak cukup', 'A consistent style across thousands of calls, and prompting is not enough'), to: ['ft'] },
    { k: 'narrow', l: t('Tugas sempit bervolume tinggi dengan banyak contoh berlabel', 'A narrow, high-volume task with many labeled examples'), to: ['ft'] },
    { k: 'domain', l: t('Istilah atau bahasa domain yang sangat khusus', 'Very specialized domain terms or language'), to: ['ft', 'rag'] },
  ]
  const [on, setOn] = useState<Record<string, boolean>>({ format: true, fresh: true })
  const pick = new Set(NEEDS.filter(n => on[n.k]).flatMap(n => n.to))
  const T = { prompt: t('Prompting', 'Prompting'), rag: 'RAG', ft: 'Fine-tuning' }
  const why = {
    prompt: t('Murah, cepat diubah, dan selalu jadi langkah pertama.', 'Cheap, quick to change, and always the first step.'),
    rag: t('Pengetahuan diambil saat dibutuhkan; cukup perbarui dokumen, dan ada sitasi.', 'Knowledge is fetched when needed; just update the documents, and you get citations.'),
    ft: t('Mengubah perilaku secara permanen. Butuh data berkualitas dan evaluasi dua sisi.', 'Changes behavior permanently. Needs quality data and two-sided evaluation.'),
  }
  const list = (['prompt', 'rag', 'ft'] as const).filter(k => pick.has(k) || (k === 'prompt' && pick.size > 0))
  return (
    <Lab title={t('Prompting, RAG, atau fine-tuning?', 'Prompting, RAG, or fine-tuning?')} desc={t('Centang kebutuhan sistemmu. Ketiga teknik menyelesaikan masalah yang berbeda: prompting untuk permintaan, RAG untuk pengetahuan, fine-tuning untuk perilaku.', 'Tick your system’s needs. The three techniques solve different problems: prompting for the request, RAG for knowledge, fine-tuning for behavior.')}>
      <LabBody>
        <div className="grid min-w-0 content-start gap-2 border-b border-line p-4 lg:border-b-0 lg:border-r">
          {NEEDS.map(n => <Toggle key={n.k} checked={!!on[n.k]} onChange={v => setOn(o => ({ ...o, [n.k]: v }))}>{n.l}</Toggle>)}
        </div>
        <Side>
          {list.length === 0 ? <Say>{t('Centang minimal satu kebutuhan.', 'Tick at least one need.')}</Say> : <div className="mb-3 grid gap-2">
            {list.map(k => <div key={k} className="rounded-xl border border-line bg-[#0d1422] p-3"><Badge tone={k === 'ft' ? 'warn' : 'ok'}>{T[k]}</Badge><div className="mt-1.5 text-[13px] text-soft">{why[k]}</div></div>)}
          </div>}
          {on.fresh && pick.has('ft') && <Say>{t(<><Badge tone="bad">awas</Badge> Jangan memasukkan pengetahuan yang sering berubah lewat fine-tuning. Biarkan RAG yang menanganinya, dan fine-tuning hanya untuk perilaku.</>, <><Badge tone="bad">careful</Badge> Do not put frequently changing knowledge in through fine-tuning. Let RAG handle it, and keep fine-tuning for behavior.</>)}</Say>}
          {list.length > 1 && <Hint>{t('Kombinasi adalah hal biasa di produksi: fine-tuning untuk format dan gaya, RAG untuk fakta terbaru, prompt untuk detail setiap permintaan.', 'Combinations are normal in production: fine-tuning for format and style, RAG for fresh facts, prompts for the details of each request.')}</Hint>}
        </Side>
      </LabBody>
    </Lab>
  )
}

/** Loss masking: hanya token jawaban yang menyumbang loss. */
export function MaskingLab() {
  const t = useT()
  const [ins, setIns] = useState('Pembeli bertanya harga bakso. Penjual menjawab '), [ans, setAns] = useState('dua belas ribu.'), [mask, setMask] = useState(true)
  const text = ins + ans, targets = [...text].slice(1)
  const cut = Math.max(0, ins.length - 1)
  const used = mask ? targets.length - cut : targets.length
  const show = (c: string) => (c === ' ' ? '␣' : c)
  return (
    <Lab title={t('Loss masking: belajar hanya dari jawaban', 'Loss masking: learning only from the answer')} desc={t('Target adalah teks yang digeser satu posisi (Modul 5). Dengan masking, label pada posisi instruksi diganti −100, sehingga diabaikan oleh cross_entropy. Ubah instruksi dan jawabannya.', 'The target is the text shifted by one position (Module 5). With masking, the labels at instruction positions are replaced with −100, so cross_entropy ignores them. Edit the instruction and the answer.')}>
      <LabBody>
        <div className="min-w-0 border-b border-line p-4 lg:border-b-0 lg:border-r">
          <div className="flex flex-wrap gap-[3px] font-mono text-[12.5px]">
            {targets.map((c, i) => {
              const ignored = mask && i < cut
              return <span key={i} title={ignored ? '-100' : c} className={`grid h-7 min-w-[20px] place-items-center rounded px-1 ${ignored ? 'bg-line text-mute line-through decoration-mute/60' : i >= cut ? 'bg-mint/25 text-mint' : 'bg-blue/20 text-ink'}`}>{show(c)}</span>
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-[12px] text-soft">
            <span><i className="mr-1 inline-block h-2.5 w-2.5 rounded bg-mint/40" />{t('jawaban, ikut loss', 'answer, in the loss')}</span>
            {mask ? <span><i className="mr-1 inline-block h-2.5 w-2.5 rounded bg-line" />{t('instruksi, label −100', 'instruction, label −100')}</span> : <span><i className="mr-1 inline-block h-2.5 w-2.5 rounded bg-blue/40" />{t('instruksi, ikut loss', 'instruction, in the loss')}</span>}
          </div>
          <div className="mt-4 grid gap-2">
            <label className="text-[12.5px] text-soft">{t('Instruksi', 'Instruction')}<input value={ins} onChange={e => setIns(e.target.value)} spellCheck={false} className="mt-1 w-full rounded-[10px] border border-line2 bg-[#0d1422] px-3 py-2 font-mono text-[13px] text-ink outline-none focus:border-blue" /></label>
            <label className="text-[12.5px] text-soft">{t('Jawaban', 'Answer')}<input value={ans} onChange={e => setAns(e.target.value)} spellCheck={false} className="mt-1 w-full rounded-[10px] border border-line2 bg-[#0d1422] px-3 py-2 font-mono text-[13px] text-ink outline-none focus:border-blue" /></label>
          </div>
        </div>
        <Side>
          <Toggle checked={mask} onChange={setMask}>{t('Masking instruksi (label −100)', 'Mask the instruction (label −100)')}</Toggle>
          <Readouts>
            <Readout label={t('posisi target', 'target positions')} value={nf(targets.length)} />
            <Readout label={t('ikut dilatih', 'trained on')} value={nf(used)} big sub={`${fx((used / Math.max(1, targets.length)) * 100, 0)}%`} />
          </Readouts>
          <Say>{mask ? t(<>Hanya {used} dari {targets.length} posisi yang menyumbang loss. Seluruh gradien diarahkan ke bagian yang ingin diajarkan: jawaban.</>, <>Only {used} of {targets.length} positions contribute to the loss. All of the gradient goes to the part we want to teach: the answer.</>)
            : t(<>Tanpa masking, {fx((cut / Math.max(1, targets.length)) * 100, 0)}% loss berasal dari instruksi. Model sibuk belajar meniru pertanyaan, dan sinyal untuk jawabannya melemah.</>, <>Without masking, {fx((cut / Math.max(1, targets.length)) * 100, 0)}% of the loss comes from the instruction. The model is busy learning to imitate questions, and the signal for the answer gets weaker.</>)}</Say>
          <Hint>{t('Contoh bawaan sama dengan masking.py: 61 posisi target, 15 ikut dilatih. Posisi pertama jawaban dihitung karena label di posisi terakhir instruksi adalah huruf pertama jawaban.', 'The default example matches masking.py: 61 target positions, 15 trained on. The first answer position counts because the label at the last instruction position is the first letter of the answer.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}

/** Perkiraan memori fine-tuning: full, LoRA, QLoRA. */
export function GpuMemoryLab() {
  const t = useT()
  const [b, setB] = useState(7), [method, setMethod] = useState<'full' | 'lora' | 'qlora'>('full'), [ad, setAd] = useState(1)
  const P = b * 1e9, A = P * ad / 100
  const parts = method === 'full'
    ? [{ k: t('bobot 16-bit', '16-bit weights'), v: 2 * P, c: '#7aa2ff' }, { k: t('gradien 16-bit', '16-bit gradients'), v: 2 * P, c: '#b49cff' }, { k: t('salinan 32-bit', '32-bit copy'), v: 4 * P, c: '#ffcf6b' }, { k: 'Adam m, v', v: 8 * P, c: '#ff7b7b' }]
    : [{ k: method === 'lora' ? t('bobot dasar 16-bit (beku)', '16-bit base weights (frozen)') : t('bobot dasar 4-bit + skala (beku)', '4-bit base weights + scales (frozen)'), v: method === 'lora' ? 2 * P : P * (0.5 + 4 / 64), c: '#7aa2ff' }, { k: t('adapter: bobot, gradien, Adam', 'adapter: weights, gradients, Adam'), v: 16 * A, c: '#47d7c3' }]
  const tot = parts.reduce((s, x) => s + x.v, 0) / 1e9
  const GPUS = [8, 12, 24, 48, 80]
  const max = Math.max(tot * 1.1, 24)
  return (
    <Lab title={t('Berapa memori untuk fine-tuning?', 'How much memory does fine-tuning need?')} desc={t('Perkiraan kasar per parameter dengan Adam dan mixed precision, belum termasuk aktivasi (yang bergantung pada ukuran batch dan panjang konteks). Garis vertikal: kapasitas GPU yang umum, dalam GB.', 'A rough per-parameter estimate with Adam and mixed precision, not counting activations (which depend on batch size and context length). Vertical lines: common GPU capacities, in GB.')}>
      <LabBody>
        <div className="min-w-0 border-b border-line p-4 lg:border-b-0 lg:border-r">
          <div className="relative mb-8 mt-6 h-12 rounded-lg bg-line">
            {(() => { let x = 0; return parts.map(p => { const w = (p.v / 1e9 / max) * 100, el = <div key={p.k} className="absolute top-0 h-12" style={{ left: `${x}%`, width: `${w}%`, background: p.c, opacity: 0.85 }} />; x += w; return el }) })()}
            {GPUS.filter(g => g <= max).map(g => <div key={g} className="absolute -top-5 bottom-[-22px] border-l border-dashed border-soft/60" style={{ left: `${(g / max) * 100}%` }}><span className="absolute -top-0.5 left-1 whitespace-nowrap text-[10.5px] text-soft">{g}</span></div>)}
          </div>
          <div className="grid gap-1.5 text-[13px]">
            {parts.map(p => <div key={p.k} className="flex items-center justify-between gap-3"><span className="flex items-center gap-2 text-soft"><i className="inline-block h-3 w-3 rounded" style={{ background: p.c }} />{p.k}</span><b className="font-mono text-ink">{fx(p.v / 1e9, 1)} GB</b></div>)}
            <div className="mt-1 flex items-center justify-between border-t border-line pt-2"><span className="text-soft">{t('total (tanpa aktivasi)', 'total (no activations)')}</span><b className="font-mono text-[15px] text-ink">{fx(tot, 1)} GB</b></div>
          </div>
        </div>
        <Side>
          <Chips className="mb-3">{(['full', 'lora', 'qlora'] as const).map(m => <Btn key={m} small active={method === m} onClick={() => setMethod(m)}>{{ full: 'Full fine-tuning', lora: 'LoRA', qlora: 'QLoRA' }[m]}</Btn>)}</Chips>
          <Slider label={t('Ukuran model (miliar parameter)', 'Model size (billion parameters)')} value={b} min={0.5} max={70} step={0.5} onChange={setB} display={`${fx(b, 1)}B`} />
          {method !== 'full' && <Slider label={t('Porsi parameter adapter', 'Adapter share of parameters')} value={ad} min={0.1} max={5} step={0.1} onChange={setAd} display={`${fx(ad, 1)}%`} />}
          <Readouts><Readout label={t('perkiraan memori', 'estimated memory')} value={`${fx(tot, 1)} GB`} big sub={GPUS.find(g => g >= tot * 1.2) ? `${t('muat di GPU', 'fits a GPU of')} ${GPUS.find(g => g >= tot * 1.2)} GB*` : t('butuh beberapa GPU', 'needs several GPUs')} /></Readouts>
          <Say>{method === 'full' ? t(<>Setiap parameter butuh sekitar 16 byte: {fx(b, 1)} × 16 ≈ <b>{fx(tot, 0)} GB</b>. Gradien dan state Adam jauh lebih besar daripada bobotnya sendiri.</>, <>Each parameter needs about 16 bytes: {fx(b, 1)} × 16 ≈ <b>{fx(tot, 0)} GB</b>. Gradients and Adam state are far larger than the weights themselves.</>)
            : method === 'lora' ? t('Gradien dan state optimizer hanya untuk adapter. Bobot dasar disimpan sekali, tanpa gradien.', 'Gradients and optimizer state exist only for the adapter. The base weights are stored once, with no gradients.')
              : t('QLoRA menyimpan bobot dasar dalam 4-bit, plus satu skala untuk setiap 64 bobot. Bobot dasar mengecil sekitar 3,6 kali dibanding 16-bit.', 'QLoRA stores the base weights in 4-bit, plus one scale for every 64 weights. The base weights shrink about 3.6 times compared with 16-bit.')}</Say>
          <Hint>{t('* Dengan cadangan 20% untuk aktivasi dan overhead. Angka ini untuk memahami skala; kebutuhan sebenarnya bergantung pada implementasi, ukuran batch, dan panjang konteks.', '* With 20% headroom for activations and overhead. These numbers are for understanding scale; real needs depend on the implementation, batch size, and context length.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}
