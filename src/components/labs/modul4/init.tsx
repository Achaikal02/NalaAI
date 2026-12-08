import { useMemo, useRef, useState } from 'react'
import { useT } from '../../../lib/i18n'
import { useCanvas } from '../../../lib/canvas'
import { C, dot, txt } from '../../../lib/draw'
import { clamp, fx, numberLang } from '../../../lib/format'
import { rng } from '../../../lib/rng'
import { Badge, Btn, Chips, Hint, Lab, LabBody, Readout, Readouts, Say, Side, Slider, Stage, Toggle } from '../../ui/Lab'

/* ---------------- Inisialisasi: sinyal melewati 20 layer ---------------- */
const D = 256, NS = 100, LAYERS = 20
const INITS = {
  kecil: { name: 'Normal(0; 0,01)', s: () => 0.01 },
  besar: { name: 'Normal(0; 1)', s: () => 1 },
  xavier: { name: 'Xavier', s: () => Math.sqrt(2 / (D + D)) },
  he: { name: 'He (Kaiming)', s: () => Math.sqrt(2 / D) },
} as const
type InitK = keyof typeof INITS
type Res = { std: number[]; sat: number[]; acts: Float32Array[] }

let Z: Float32Array[] | null = null, X0: Float32Array | null = null
function base() {
  if (!Z) { const r = rng(21); Z = Array.from({ length: LAYERS }, () => { const a = new Float32Array(D * D); for (let i = 0; i < a.length; i++) a[i] = r.n(); return a }); X0 = new Float32Array(NS * D); for (let i = 0; i < X0.length; i++) X0[i] = r.n() }
  return { Z: Z!, X0: X0! }
}
function simulate(init: InitK, act: 'tanh' | 'relu', ln: boolean): Res {
  const { Z, X0 } = base(), s = INITS[init].s()
  let h = X0
  const std: number[] = [], sat: number[] = [], acts: Float32Array[] = []
  for (let l = 0; l < LAYERS; l++) {
    const Wz = Z[l], out = new Float32Array(NS * D)
    for (let n = 0; n < NS; n++) {
      const ho = n * D
      for (let j = 0; j < D; j++) {
        let acc = 0; const wo = j * D
        for (let i = 0; i < D; i++) acc += h[ho + i] * Wz[wo + i]
        const z = acc * s
        out[ho + j] = act === 'tanh' ? Math.tanh(z) : z > 0 ? z : 0
      }
      if (ln) { let m = 0, v = 0; for (let j = 0; j < D; j++) m += out[ho + j]; m /= D; for (let j = 0; j < D; j++) v += (out[ho + j] - m) ** 2; const sd = Math.sqrt(v / D + 1e-5); for (let j = 0; j < D; j++) out[ho + j] = (out[ho + j] - m) / sd }
    }
    let m = 0, v = 0, st = 0
    for (let i = 0; i < out.length; i++) m += out[i]; m /= out.length
    for (let i = 0; i < out.length; i++) { v += (out[i] - m) ** 2; if (Math.abs(out[i]) > 0.99) st++ }
    std.push(Math.sqrt(v / out.length)); sat.push(st / out.length); acts.push(out); h = out
  }
  return { std, sat, acts }
}
const sci = (v: number) => (!isFinite(v) ? '∞' : v === 0 ? '0' : v >= 0.01 && v < 1000 ? fx(v, 3) : numberLang() === 'en' ? v.toExponential(1) : v.toExponential(1).replace('.', ','))

export function InitLab() {
  const t = useT()
  const [init, setInit] = useState<InitK>('kecil'), [act, setAct] = useState<'tanh' | 'relu'>('tanh'), [ln, setLn] = useState(false), [layer, setLayer] = useState(10)
  const cache = useRef(new Map<string, Res>())
  const key = `${init}-${act}-${ln}`
  const res = useMemo(() => { if (!cache.current.has(key)) cache.current.set(key, simulate(init, act, ln)); return cache.current.get(key)! }, [key])
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    const top = 10, mid = H * 0.52, L = 46, R = 12
    // std per layer, skala log
    const lo = -18, hi = 22, Ly = (v: number) => top + ((Math.log10(clamp(v, 1e-18, 1e22)) - hi) / (lo - hi)) * (mid - top - 20), Lx = (l: number) => L + ((l - 1) / (LAYERS - 1)) * (W - L - R)
    for (const e of [20, 10, 0, -10]) { c.strokeStyle = e === 0 ? 'rgba(71,215,195,.35)' : C.grid; c.beginPath(); c.moveTo(L, Ly(10 ** e)); c.lineTo(W - R, Ly(10 ** e)); c.stroke(); txt(c, e === 0 ? '1' : `1e${e}`, L - 6, Ly(10 ** e), C.mute, 'right', 10) }
    txt(c, t('std aktivasi per layer (log)', 'activation std per layer (log)'), L + 4, top + 6, C.soft, 'left', 11.5, 600)
    c.strokeStyle = C.sun; c.lineWidth = 2.4; c.beginPath(); res.std.forEach((v, i) => (i ? c.lineTo(Lx(i + 1), Ly(v)) : c.moveTo(Lx(i + 1), Ly(v)))); c.stroke()
    res.std.forEach((v, i) => dot(c, Lx(i + 1), Ly(v), i + 1 === layer ? 5.5 : 2.6, i + 1 === layer ? '#fff' : C.sun))
    for (const l of [1, 5, 10, 15, 20]) txt(c, String(l), Lx(l), mid - 8, C.mute, 'center', 10)
    // histogram layer terpilih
    const a = res.acts[layer - 1], sd = res.std[layer - 1], ext = act === 'tanh' && !ln ? Math.min(1.05, Math.max(1e-30, 4 * sd)) : Math.max(1e-30, 4 * sd)
    const lo2 = act === 'relu' && !ln ? 0 : -ext, nb = 41, bins = new Array(nb).fill(0)
    for (let i = 0; i < a.length; i++) { const b = Math.floor(((a[i] - lo2) / (ext - lo2)) * nb); if (b >= 0 && b < nb) bins[b]++ }
    if (act === 'relu' && !ln) bins[0] = 0 // nol dari ReLU tidak digambar agar bentuknya terlihat
    const mx = Math.max(...bins, 1), T2 = mid + 26, B2 = H - 22, bw = (W - L - R) / nb
    txt(c, t(`sebaran aktivasi layer ${layer}${act === 'relu' && !ln ? ' (nilai 0 dari ReLU tidak digambar)' : ''}`, `activation distribution at layer ${layer}${act === 'relu' && !ln ? ' (ReLU zeros not drawn)' : ''}`), L + 4, mid + 12, C.soft, 'left', 11.5, 600)
    bins.forEach((v, i) => { const hh = (v / mx) * (B2 - T2); const edge = act === 'tanh' && !ln && ext > 1 && (i === 0 || i === nb - 1); c.fillStyle = edge ? C.coral : C.blue; c.fillRect(L + i * bw + 1, B2 - hh, bw - 2, hh) })
    c.strokeStyle = C.axis; c.beginPath(); c.moveTo(L, B2); c.lineTo(W - R, B2); c.stroke()
    txt(c, sci(lo2), L, H - 8, C.mute, 'left', 10); txt(c, sci(ext), W - R, H - 8, C.mute, 'right', 10)
  }, [res, layer, act, ln, t])
  const std = res.std[layer - 1], sat = res.sat[layer - 1]
  const verdict = ln ? t(<><Badge>LayerNorm</Badge> Sinyal dipaksa kembali ke std 1 di setiap layer, apa pun inisialisasinya.</>, <><Badge>LayerNorm</Badge> The signal is forced back to std 1 at every layer, whatever the initialization.</>)
    : std < 1e-3 ? t(<><Badge tone="bad">lenyap</Badge> Sinyal menyusut di setiap layer. Gradiennya ikut lenyap, jadi layer awal tidak belajar.</>, <><Badge tone="bad">vanishing</Badge> The signal shrinks at every layer. The gradient vanishes with it, so the early layers do not learn.</>)
      : std > 50 ? t(<><Badge tone="bad">meledak</Badge> Sinyal membesar di setiap layer sampai angka tak terkendali.</>, <><Badge tone="bad">exploding</Badge> The signal grows at every layer until the numbers are out of control.</>)
        : act === 'tanh' && sat > 0.3 ? t(<><Badge tone="bad">jenuh</Badge> {fx(sat * 100, 0)}% nilai menempel di ±1. Std terlihat sehat, tapi turunan tanh di sana hampir nol.</>, <><Badge tone="bad">saturated</Badge> {fx(sat * 100, 0)}% of values are stuck at ±1. The std looks healthy, but tanh's derivative there is almost zero.</>)
          : t(<><Badge>stabil</Badge> Skala bobot cocok dengan jumlah input neuron, jadi sinyal tetap berukuran wajar sampai layer 20.</>, <><Badge>stable</Badge> The weight scale matches each neuron's number of inputs, so the signal stays a reasonable size all the way to layer 20.</>)
  return (
    <Lab title={t('Inisialisasi: apa yang terjadi pada sinyal setelah 20 layer', 'Initialization: what happens to the signal after 20 layers')} desc={t('100 sampel acak dilewatkan ke 20 layer berisi 256 neuron. Pilih skala bobot awal dan aktivasi, lalu lihat apakah sinyalnya lenyap, meledak, jenuh, atau tetap sehat.', '100 random samples pass through 20 layers of 256 neurons. Choose the initial weight scale and activation, then see whether the signal vanishes, explodes, saturates, or stays healthy.')}>
      <LabBody>
        <Stage canvasRef={ref} h={420} />
        <Side>
          <Chips className="mb-3">{(Object.keys(INITS) as InitK[]).map(k => <Btn key={k} small active={init === k} onClick={() => setInit(k)}>{k === 'kecil' ? t(INITS[k].name, 'Normal(0, 0.01)') : k === 'besar' ? t(INITS[k].name, 'Normal(0, 1)') : INITS[k].name}</Btn>)}</Chips>
          <Chips className="mb-3.5">{(['tanh', 'relu'] as const).map(a => <Btn key={a} small active={act === a} onClick={() => setAct(a)}>{a === 'tanh' ? 'tanh' : 'ReLU'}</Btn>)}</Chips>
          <Toggle checked={ln} onChange={setLn}>{t('Pasang LayerNorm setelah setiap layer', 'Add LayerNorm after every layer')}</Toggle>
          <Slider label={t('Lihat layer', 'Show layer')} value={layer} min={1} max={20} step={1} onChange={setLayer} />
          <Readouts>
            <Readout label={`std layer ${layer}`} value={sci(std)} sub={`layer 1: ${sci(res.std[0])}`} />
            <Readout label={t('nilai jenuh (|h| > 0,99)', 'saturated values (|h| > 0.99)')} value={act === 'tanh' && !ln ? `${fx(sat * 100, 0)}%` : '—'} />
          </Readouts>
          <Say>{verdict}</Say>
          <Hint>{t('Dihitung di browser dengan 256 neuron dan 100 sampel; eksperimen PyTorch di teks memakai 512 neuron dan 1.000 sampel, jadi angkanya sedikit berbeda, tapi polanya sama. Pasangan yang tepat: Xavier untuk tanh, He untuk ReLU.', 'Computed in the browser with 256 neurons and 100 samples; the experiment in the text used 512 neurons and 1,000 samples, so the numbers differ slightly, but the pattern is the same. The right pairing: Xavier for tanh, He for ReLU.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}

/* ---------------- BatchNorm vs LayerNorm ---------------- */
const FEATS = ['umur', 'gaji (juta)', 'klik', 'skor']
const FEATS_EN = ['age', 'salary (mil.)', 'clicks', 'score']
const RAW = (() => { const r = rng(8); return Array.from({ length: 6 }, () => [22 + r() * 35, 4 + r() * 16, Math.round(r() * 45), r()]) })()
export function NormLab() {
  const t = useT()
  const [mode, setMode] = useState<'bn' | 'ln'>('bn'), [B, setB] = useState(4), [sel, setSel] = useState(0)
  const X = RAW.slice(0, B)
  const norm = (v: number[]) => { const m = v.reduce((s, x) => s + x, 0) / v.length, sd = Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / v.length + 1e-5); return v.map(x => (x - m) / sd) }
  const out = mode === 'bn' ? (() => { const cols = FEATS.map((_, j) => norm(X.map(r => r[j]))); return X.map((_, i) => FEATS.map((_, j) => cols[j][i])) })() : X.map(r => norm(r))
  const s = Math.min(sel, mode === 'bn' ? FEATS.length - 1 : B - 1)
  const hit = (i: number, j: number) => (mode === 'bn' ? j === s : i === s)
  const cell = (v: number, on: boolean, n: boolean, k: number) => (
    <td key={k} className={`border border-line px-1.5 py-1.5 text-right font-mono text-[12.5px] ${on ? 'bg-[rgba(255,207,107,.14)] text-ink' : 'text-soft'}`} style={n ? { color: v > 0.05 ? C.mint : v < -0.05 ? C.coral : undefined } : undefined}>{fx(v, n ? 2 : v < 1 ? 2 : 1)}</td>
  )
  const table = (rows: number[][], n: boolean, title: string) => (
    <div className="min-w-0">
      <div className="mb-1.5 text-[13px] font-semibold text-soft">{title}</div>
      <div className="overflow-x-auto"><table className="w-full border-collapse">
        <thead><tr><th />{FEATS.map((f, j) => <th key={f} className={`px-1.5 pb-1 text-right text-[11.5px] font-medium ${mode === 'bn' && j === s ? 'text-sun' : 'text-mute'}`}>{t(f, FEATS_EN[j])}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}><td className={`pr-1.5 text-[11.5px] ${mode === 'ln' && i === s ? 'text-sun' : 'text-mute'}`}>s{i + 1}</td>{r.map((v, j) => cell(v, hit(i, j), n, j))}</tr>)}</tbody>
      </table></div>
    </div>
  )
  const allZero = mode === 'bn' && B === 1
  return (
    <Lab title={t('BatchNorm lawan LayerNorm: arah normalisasinya', 'BatchNorm versus LayerNorm: which way they normalize')} desc={t('Baris = sampel dalam satu batch, kolom = fitur. BatchNorm menormalisasi setiap kolom di seluruh batch; LayerNorm menormalisasi setiap baris di dalam satu sampel. Kotak kuning = satu kelompok yang dinormalisasi bersama.', 'Rows = samples in one batch, columns = features. BatchNorm normalizes each column across the whole batch; LayerNorm normalizes each row within one sample. Yellow cells = one group normalized together.')}>
      <LabBody>
        <div className="grid gap-4 border-b border-line p-4 lg:border-b-0 lg:border-r">
          {table(X, false, t('Sebelum', 'Before'))}
          {table(out, true, t(`Sesudah ${mode === 'bn' ? 'BatchNorm' : 'LayerNorm'} (rata-rata 0, std 1 per kelompok)`, `After ${mode === 'bn' ? 'BatchNorm' : 'LayerNorm'} (mean 0, std 1 per group)`))}
        </div>
        <Side>
          <Chips className="mb-3.5"><Btn small active={mode === 'bn'} onClick={() => setMode('bn')}>BatchNorm</Btn><Btn small active={mode === 'ln'} onClick={() => setMode('ln')}>LayerNorm</Btn></Chips>
          <Slider label={t('Ukuran batch', 'Batch size')} value={B} min={1} max={6} step={1} onChange={setB} />
          <Chips className="mb-3.5">{(mode === 'bn' ? FEATS.map((f, j) => t(f, FEATS_EN[j])) : X.map((_, i) => `s${i + 1}`)).map((lb, i) => <Btn key={lb} small active={s === i} onClick={() => setSel(i)}>{lb}</Btn>)}</Chips>
          <Say>{allZero ? t(<><Badge tone="bad">batch 1</Badge> Setiap kolom hanya punya satu nilai, jadi rata-ratanya adalah nilai itu sendiri dan semua hasilnya 0. Informasinya hilang.</>, <><Badge tone="bad">batch 1</Badge> Each column has only one value, so its mean is that value itself and every result is 0. The information is lost.</>) : mode === 'bn' ? t(<>Statistik dihitung dari <b>{B} sampel</b> sekaligus, jadi hasil satu sampel bergantung pada sampel lain di batch. Itu sebabnya BatchNorm butuh statistik berjalan saat evaluasi.</>, <>The statistics are computed over <b>{B} samples</b> at once, so one sample's result depends on the other samples in the batch. That is why BatchNorm needs running statistics during evaluation.</>) : t(<>Statistik dihitung di dalam <b>satu sampel</b>. Hasilnya tidak bergantung ukuran batch, sama saat training dan inferensi: alasan Transformer memakai LayerNorm.</>, <>The statistics are computed within <b>one sample</b>. The result does not depend on batch size and is the same in training and inference: the reason the Transformer uses LayerNorm.</>)}</Say>
          <Hint>{t('Setelah normalisasi, keduanya mengalikan dengan γ dan menambahkan β yang dipelajari (tidak ditampilkan di sini).', 'After normalizing, both multiply by a learned γ and add a learned β (not shown here).')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}
