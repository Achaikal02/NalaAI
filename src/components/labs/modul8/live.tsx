import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useT } from '../../../lib/i18n'
import { useVisible } from '../../../lib/canvas'
import { fx, nf } from '../../../lib/format'
import { avgLoss, greedy, loadMiniGPT, loadVariant, quantizeModel, type MiniGPT } from '../../../lib/minigpt'
import { Badge, Btn, Chips, Hint, Lab, LabBody, Readout, Readouts, Say, Side, Slider, Toggle } from '../../ui/Lab'

export const HARGA: Record<string, string> = {
  'nasi goreng': 'lima belas', 'sate ayam': 'dua puluh lima', bakso: 'dua belas', 'soto ayam': 'delapan belas',
  'roti bakar': 'sepuluh', 'pisang goreng': 'lima', 'teh manis': 'empat', 'kopi hitam': 'enam',
}
const MENU_EN: Record<string, string> = { 'nasi goreng': 'fried rice', 'sate ayam': 'chicken satay', bakso: 'meatball soup', 'soto ayam': 'chicken soup', 'roti bakar': 'toast', 'pisang goreng': 'fried banana', 'teh manis': 'sweet tea', 'kopi hitam': 'black coffee' }
const NUM_EN: Record<string, string> = { 'lima belas': '15', 'dua puluh lima': '25', 'dua belas': '12', 'delapan belas': '18', sepuluh: '10', lima: '5', empat: '4', enam: '6' }

type Models = { pre: MiniGPT; full: MiniGPT; lora: MiniGPT; replay: MiniGPT }
function useModels(box: React.RefObject<HTMLElement | null>, all: boolean) {
  const vis = useVisible(box)
  const [st, setSt] = useState<{ m: Partial<Models> | null; err: boolean }>({ m: null, err: false })
  useEffect(() => {
    if (!vis || st.m) return
    let live = true
    const p = all ? Promise.all([loadMiniGPT(), loadVariant('full_ft'), loadVariant('lora_r4'), loadVariant('replay')]).then(([pre, full, lora, replay]) => ({ pre, full, lora, replay }))
      : loadMiniGPT().then(pre => ({ pre }))
    p.then(m => live && setSt({ m, err: false })).catch(() => live && setSt({ m: null, err: true }))
    return () => { live = false }
  }, [vis, st.m, all])
  return st
}
function LiveLab({ title, desc, all, size, children }: { title: string; desc: string; all: boolean; size: string; children: (m: Partial<Models>) => ReactNode }) {
  const t = useT(), box = useRef<HTMLDivElement>(null), { m, err } = useModels(box, all)
  return <Lab title={title} desc={desc}><div ref={box}>{m ? children(m) : <div className="grid min-h-[300px] place-items-center p-6 text-center text-sm text-soft">{err ? t('Bobot model gagal dimuat. Periksa koneksi lalu muat ulang halaman.', 'Failed to load the model weights. Check your connection, then reload the page.') : t(`Memuat bobot mini-GPT (${size})…`, `Loading the mini-GPT weights (${size})…`)}</div>}</div></Lab>
}

/* ---------------- Empat model, satu pertanyaan ---------------- */
function WarungInner({ ms }: { ms: Models }) {
  const t = useT()
  const OLD = ['Ani minum ', 'Budi pergi ke ', 'Ibu membaca ']
  const [mode, setMode] = useState<{ kind: 'menu' | 'old' | 'free'; v: string }>({ kind: 'menu', v: 'bakso' })
  const [free, setFree] = useState('Kakak makan ')
  const prompt = mode.kind === 'menu' ? `Pembeli bertanya harga ${mode.v}. Penjual menjawab ` : mode.kind === 'old' ? mode.v : free
  const rows = [
    { key: 'pre', name: t('Pretrained (tanpa fine-tuning)', 'Pretrained (no fine-tuning)'), m: ms.pre, stats: [4.771, 0, 0.269], file: '697 KB' },
    { key: 'full', name: 'Full fine-tuning', m: ms.full, stats: [0.118, 1, 1.738], file: '697 KB' },
    { key: 'lora', name: 'LoRA r = 4', m: ms.lora, stats: [0.135, 1, 2.449], file: t('adapter 37 KB', '37 KB adapter') },
    { key: 'replay', name: t('Full FT + 25% data lama', 'Full FT + 25% old data'), m: ms.replay, stats: [0.129, 1, 0.3], file: '697 KB' },
  ]
  const outs = useMemo(() => rows.map(r => greedy(r.m, '\n' + [...prompt].filter(c => c in r.m.stoi).join(''), 40)), [prompt, ms]) // eslint-disable-line react-hooks/exhaustive-deps
  const want = mode.kind === 'menu' ? `${HARGA[mode.v]} ribu` : null
  const fullOld = mode.kind !== 'menu' && / ribu/.test(outs[1])
  return (
    <LabBody>
      <div className="min-w-0 border-b border-line p-4 lg:border-b-0 lg:border-r">
        <div className="mb-3 rounded-lg border border-line bg-[#0d1422] p-2.5 font-mono text-[13px] text-ink">{prompt}<span className="text-mute">▏</span></div>
        <div className="grid gap-2">
          {rows.map((r, i) => {
            const ok = want ? outs[i].startsWith(want) : null
            return <div key={r.key} className={`rounded-xl border p-3 ${ok === true ? 'border-mint/60' : ok === false ? 'border-coral/50' : 'border-line'} bg-[#0d1422]`}>
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2"><b className="text-[13.5px] text-ink">{r.name}</b><span className="text-[11.5px] text-mute">{r.file}</span></div>
              <div className="font-mono text-[13px]"><span className="text-mute">→ </span><span className={ok === true ? 'text-mint' : ok === false ? 'text-coral' : 'text-ink'}>{outs[i] || '…'}</span></div>
              <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-soft">
                <span>{t('loss baru', 'new loss')} <b className="font-mono text-ink">{fx(r.stats[0], 3)}</b></span>
                <span>{t('akurasi harga', 'price accuracy')} <b className="font-mono text-ink">{fx(r.stats[1] * 100, 0)}%</b></span>
                <span>{t('loss lama', 'old loss')} <b className="font-mono text-ink">{fx(r.stats[2], 3)}</b></span>
              </div>
            </div>
          })}
        </div>
      </div>
      <Side>
        <div className="mb-1.5 text-[12.5px] font-semibold text-soft">{t('Tanya harga (pengetahuan baru)', 'Ask a price (new knowledge)')}</div>
        <Chips className="mb-3">{Object.keys(HARGA).map(k => <Btn key={k} small active={mode.kind === 'menu' && mode.v === k} onClick={() => setMode({ kind: 'menu', v: k })}>{t(k, `${k} (${MENU_EN[k]})`)}</Btn>)}</Chips>
        <div className="mb-1.5 text-[12.5px] font-semibold text-soft">{t('Kalimat sehari-hari (kemampuan lama)', 'Everyday sentences (old ability)')}</div>
        <Chips className="mb-3">{OLD.map(o => <Btn key={o} small active={mode.kind === 'old' && mode.v === o} onClick={() => setMode({ kind: 'old', v: o })}>{o.trim()}…</Btn>)}</Chips>
        <input value={free} onChange={e => { setFree(e.target.value); setMode({ kind: 'free', v: '' }) }} onFocus={() => setMode({ kind: 'free', v: '' })} spellCheck={false} aria-label={t('Awal kalimat sendiri', 'Your own sentence start')}
          className="mb-3 w-full rounded-[10px] border border-line2 bg-[#0d1422] px-3 py-2 font-mono text-[13px] text-ink outline-none focus:border-blue" />
        <Say>{mode.kind === 'menu'
          ? t(<>Model pretrained belum pernah melihat harga warung, jadi ia hanya melanjutkan pola lamanya. Ketiga model hasil fine-tuning menjawab <b>{HARGA[mode.v]} ribu</b>.</>, <>The pretrained model has never seen the stall’s prices, so it just continues its old patterns. All three fine-tuned models answer <b>{HARGA[mode.v]} ribu</b> ({NUM_EN[HARGA[mode.v]]} thousand rupiah).</>)
          : fullOld ? t(<><Badge tone="bad">lupa</Badge> Full fine-tuning dan LoRA menyelipkan harga ke kalimat sehari-hari. Model dengan replay masih menulis kalimat yang wajar.</>, <><Badge tone="bad">forgetting</Badge> Full fine-tuning and LoRA slip prices into everyday sentences. The model trained with replay still writes sensible sentences.</>)
            : t('Bandingkan kalimat dari keempat model. Model yang dilatih dengan replay biasanya paling mirip dengan model pretrained.', 'Compare the sentences from the four models. The model trained with replay is usually closest to the pretrained one.')}</Say>
        <Hint>{t('Keempat model berjalan di browser dengan greedy decoding. Angka loss dan akurasi berasal dari evaluasi di Python. Model LoRA dibuat dengan menggabungkan adapter 37 KB ke bobot pretrained di browser.', 'All four models run in your browser with greedy decoding. The loss and accuracy numbers come from the Python evaluation. The LoRA model is built by merging the 37 KB adapter into the pretrained weights in your browser.')}</Hint>
      </Side>
    </LabBody>
  )
}
export function WarungLab() {
  const t = useT()
  return <LiveLab all size="2,1 MB" title={t('Empat model, satu pertanyaan', 'Four models, one question')} desc={t('Mini-GPT pretrained dan tiga hasil fine-tuning dari mini-project, dijalankan langsung di browser. Tanya harga menu untuk menguji pengetahuan baru, lalu beri awal kalimat sehari-hari untuk menguji apakah kemampuan lamanya rusak.', 'The pretrained mini-GPT and three fine-tuned versions from the mini-project, running right in your browser. Ask for a menu price to test the new knowledge, then give the start of an everyday sentence to test whether the old ability broke. The model only speaks Indonesian.')}>{m => <WarungInner ms={m as Models} />}</LiveLab>
}

/* ---------------- Quantization langsung pada mini-GPT ---------------- */
function QuantInner({ pre }: { pre: MiniGPT }) {
  const t = useT()
  const [bits, setBits] = useState(4), [perRow, setPerRow] = useState(true)
  const [val, setVal] = useState<number[] | null>(null)
  const [res, setRes] = useState<{ key: string; loss: number; text: string } | null>(null)
  useEffect(() => {
    let live = true
    fetch(`${import.meta.env.BASE_URL}models/mini-gpt/korpus.txt`).then(r => r.text()).then(s => { if (!live) return; const ids = pre.encode(s); setVal(ids.slice(Math.floor(0.9 * ids.length))) }).catch(() => {})
    return () => { live = false }
  }, [pre])
  const key = `${bits}-${perRow}`
  useEffect(() => {
    if (!val) return
    const id = setTimeout(() => {
      const q = bits === 32 ? pre : quantizeModel(pre, bits, perRow)
      setRes({ key, loss: avgLoss(q, val, 16), text: greedy(q, '\nAni minum ', 40) })
    }, 30)
    return () => clearTimeout(id)
  }, [key, val]) // eslint-disable-line react-hooks/exhaustive-deps
  const two = pre.m.tensors.filter(x => x.shape.length === 2), nP = two.reduce((s, x) => s + x.size, 0), nR = two.reduce((s, x) => s + x.shape[0], 0)
  const mb = bits === 32 ? nP * 4 / 1e6 : (nP * bits / 8 + nR * 4) / 1e6
  const row = [0.42, -1.27, 0.05, 0.88], mi = 2 ** (Math.min(bits, 16) - 1) - 1, s = 1.27 / mi
  const q = row.map(v => Math.round(v / s))
  const busy = !res || res.key !== key
  return (
    <LabBody>
      <div className="min-w-0 border-b border-line p-4 lg:border-b-0 lg:border-r">
        <div className="mb-3 text-[12.5px] font-semibold text-soft">{t('Contoh satu baris bobot', 'Example: one row of weights')}</div>
        <div className="mb-4 overflow-x-auto"><table className="w-full min-w-[360px] font-mono text-[12.5px]">
          <tbody>
            <tr><td className="py-1 pr-3 text-soft">{t('asli', 'original')}</td>{row.map((v, i) => <td key={i} className="text-right text-ink">{fx(v, 2)}</td>)}</tr>
            {bits < 32 && <tr><td className="py-1 pr-3 text-soft">int{bits}</td>{q.map((v, i) => <td key={i} className="text-right text-violet">{v}</td>)}</tr>}
            {bits < 32 && <tr><td className="py-1 pr-3 text-soft">{t('dikembalikan', 'restored')}</td>{q.map((v, i) => <td key={i} className={`text-right ${Math.abs(v * s - row[i]) > 0.02 ? 'text-sun' : 'text-mint'}`}>{fx(v * s, 3)}</td>)}</tr>}
          </tbody>
        </table></div>
        {bits < 32 && <div className="mb-4 text-[12.5px] text-soft">{t('skala', 'scale')} = {fx(1.27, 2)} / {nf(mi)} = <b className="font-mono text-ink">{fx(s, 5)}</b> · {t('tingkat nilai', 'value levels')}: <b className="font-mono text-ink">{nf(2 * mi + 1)}</b></div>}
        <div className="rounded-xl border border-line bg-[#0d1422] p-3">
          <div className="mb-1 text-[12.5px] text-soft">{t('Mini-GPT yang di-quantize melanjutkan “Ani minum”', 'The quantized mini-GPT continues “Ani minum” (Ani drinks)')}</div>
          <div className={`font-mono text-[13.5px] ${busy ? 'text-mute' : 'text-ink'}`}>Ani minum <span className={!busy && res && res.loss > 1 ? 'text-coral' : 'text-mint'}>{busy ? t('menghitung…', 'computing…') : res!.text}</span></div>
        </div>
      </div>
      <Side>
        <Slider label={t('Bit per bobot', 'Bits per weight')} value={bits === 32 ? 9 : bits} min={2} max={9} step={1} onChange={v => setBits(v === 9 ? 32 : v)} display={`${bits}-bit`} />
        <Toggle checked={perRow} onChange={setPerRow}>{t('Satu skala per baris (bukan per matriks)', 'One scale per row (not per matrix)')}</Toggle>
        <Readouts>
          <Readout label={t('ukuran bobot', 'weight size')} value={`${fx(mb, 3)} MB`} sub={`${fx(nP * 4 / 1e6 / mb, 1)}× ${t('lebih kecil', 'smaller')}`} />
          <Readout label={t('loss validasi', 'validation loss')} value={busy ? '…' : fx(res!.loss, 3)} big />
        </Readouts>
        <Say>{busy ? t('Mengukur loss pada 16 potongan teks validasi…', 'Measuring the loss on 16 validation text windows…')
          : bits >= 8 ? t('8-bit: ukurannya sekitar seperempat, kualitasnya tidak berubah.', '8-bit: about a quarter of the size, and the quality does not change.')
            : res!.loss < 0.3 ? t('Masih aman: loss hampir sama dengan model asli (0,270).', 'Still safe: the loss is almost the same as the original model (0.270).')
              : res!.loss < 1.2 ? t(<>Mulai rusak. {perRow ? '' : 'Coba nyalakan skala per baris: satu skala untuk seluruh matriks membuat bobot kecil dibulatkan menjadi 0.'}</>, <>It starts to break. {perRow ? '' : 'Try turning on per-row scales: one scale for the whole matrix rounds small weights to 0.'}</>)
                : t(<><Badge tone="bad">rusak</Badge> Terlalu sedikit tingkat nilai. Sebagian besar bobot menjadi 0 dan model tidak bisa berbahasa lagi.</>, <><Badge tone="bad">broken</Badge> Too few value levels. Most weights become 0 and the model can no longer form sentences.</>)}</Say>
        <Hint>{t('Semua bobot dua dimensi di-quantize ulang di browser setiap kali slider digeser. Hasil di Python dengan batch berbeda: 0,269 / 0,269 / 0,276 / 4,095 untuk 32/8/4/2-bit.', 'All two-dimensional weights are re-quantized in your browser whenever the slider moves. Results in Python, with different batches: 0.269 / 0.269 / 0.276 / 4.095 for 32/8/4/2-bit.')}</Hint>
      </Side>
    </LabBody>
  )
}
export function QuantLab() {
  const t = useT()
  return <LiveLab all={false} size="0,7 MB" title={t('Quantization: integer kecil + skala', 'Quantization: small integers plus a scale')} desc={t('Setiap baris bobot dipetakan ke bilangan bulat −(2ᵇ⁻¹−1) sampai 2ᵇ⁻¹−1 dengan satu skala. Lab ini meng-quantize mini-GPT dari Modul 5 langsung di browser, lalu mengukur loss validasinya.', 'Each row of weights is mapped to integers from −(2ᵇ⁻¹−1) to 2ᵇ⁻¹−1 with one scale. This lab quantizes the mini-GPT from Module 5 right in your browser, then measures its validation loss.')}>{m => <QuantInner pre={m.pre!} />}</LiveLab>
}
