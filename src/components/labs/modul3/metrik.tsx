import { useState } from 'react'
import { useT } from '../../../lib/i18n'
import { useCanvas, useDrag } from '../../../lib/canvas'
import { C, dot, pill, txt } from '../../../lib/draw'
import { clamp, fx, numberLang } from '../../../lib/format'
import { THR } from '../../../content/modul-3/thr'
import { Btn, Chips, Hint, Lab, LabBody, Legend, Readout, Readouts, Say, Side, Slider, Stage } from '../../ui/Lab'

const TOTAL = 10000, POS = 122
const rp = (x: number) => (numberLang() === 'en' ? (x >= 1e6 ? 'Rp' + fx(x / 1e6, 1) + ' million' : 'Rp' + fx(x, 0)) : x >= 1e6 ? 'Rp' + fx(x / 1e6, 1) + ' juta' : 'Rp' + fx(x / 1e3, 0) + ' ribu')

/** Threshold berbasis biaya, memakai hasil sungguhan model XGBoost di eksperimen modul. */
export function ThresholdLab() {
  const t = useT()
  const [i, setI] = useState(THR.findIndex(r => r[0] === 0.5))
  const [cFN, setCFN] = useState(1_000_000), [cFP, setCFP] = useState(20_000)
  const cost = (r: (typeof THR)[number]) => r[3] * cFN + r[2] * cFP
  const best = THR.reduce((b, r, k) => (cost(r) < cost(THR[b]) ? k : b), 0)
  const [thr, tp, fp, fn] = THR[i], tn = TOTAL - POS - fp
  const prec = tp + fp ? tp / (tp + fp) : 1, rec = tp / POS
  const geo = { L: 46, R: 14 }
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    const { L, R } = geo, T = 14, mid = H * 0.5, B = 30
    const X = (tt: number) => L + (Math.log10(tt / 0.005) / Math.log10(0.9 / 0.005)) * (W - L - R)
    // precision & recall
    const Y1 = (v: number) => T + (1 - v) * (mid - T - 10)
    for (const v of [0, 0.5, 1]) { c.strokeStyle = C.grid; c.beginPath(); c.moveTo(L, Y1(v)); c.lineTo(W - R, Y1(v)); c.stroke(); txt(c, fx(v, 1), L - 6, Y1(v), C.mute, 'right', 10) }
    for (const [k, col] of [[1, C.blue], [2, C.mint]] as const) {
      c.strokeStyle = col; c.lineWidth = 2.2; c.beginPath()
      THR.forEach((r, j) => { const v = k === 1 ? (r[1] + r[2] ? r[1] / (r[1] + r[2]) : 1) : r[1] / POS; if (j) c.lineTo(X(r[0]), Y1(v)); else c.moveTo(X(r[0]), Y1(v)) }); c.stroke()
    }
    // biaya
    const costs = THR.map(cost), cmax = Math.max(...costs), cmin = Math.min(...costs)
    const Y2 = (v: number) => mid + 14 + (1 - (v - cmin * 0.9) / (cmax - cmin * 0.9)) * (H - mid - 14 - B)
    txt(c, t('total biaya', 'total cost'), L, mid + 4, C.soft, 'left', 11, 600)
    c.strokeStyle = C.sun; c.lineWidth = 2.4; c.beginPath(); THR.forEach((r, j) => { if (j) c.lineTo(X(r[0]), Y2(costs[j])); else c.moveTo(X(r[0]), Y2(costs[j])) }); c.stroke()
    dot(c, X(THR[best][0]), Y2(costs[best]), 6, C.mint); pill(c, `minimum: t = ${fx(THR[best][0], 3)}`, clamp(X(THR[best][0]), 90, W - 90), Y2(costs[best]) - 16, C.mint)
    for (const tt of [0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 0.9]) txt(c, fx(tt, tt < 0.01 ? 3 : tt < 0.1 ? 2 : 1), X(tt), H - 12, C.mute, 'center', 10)
    // garis threshold
    c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(X(thr), T); c.lineTo(X(thr), H - B + 4); c.stroke()
    dot(c, X(thr), Y2(cost(THR[i])), 5, '#fff')
  }, [i, cFN, cFP, t])
  useDrag(ref, () => 0, (_, p) => {
    const W = ref.current!.getBoundingClientRect().width, u = clamp((p.x - geo.L) / (W - geo.L - geo.R), 0, 1)
    const tt = 0.005 * (0.9 / 0.005) ** u
    setI(THR.reduce((b, r, k) => (Math.abs(Math.log(r[0] / tt)) < Math.abs(Math.log(THR[b][0] / tt)) ? k : b), 0))
  })
  const theory = cFP / (cFP + cFN)
  const Cell = ({ l, v, tone }: { l: string; v: number; tone: string }) => <div className={`rounded-lg px-2.5 py-2 ${tone}`}><span className="block text-[11.5px] opacity-80">{l}</span><b className="font-mono text-lg">{fx(v, 0)}</b></div>
  return (
    <Lab title={t('Memilih threshold berdasarkan biaya', 'Choosing a threshold from costs')} desc={t('Kurva ini dari model XGBoost sungguhan di eksperimen modul: 10.000 transaksi uji, 122 fraud. Seret di grafik untuk memilih threshold (sumbu log), dan ubah biaya kedua jenis kesalahan.', 'These curves come from a real XGBoost model in the module experiment: 10,000 test transactions, 122 fraud. Drag on the chart to choose a threshold (log axis), and change the cost of each kind of mistake.')}>
      <LabBody>
        <Stage canvasRef={ref} h={400} />
        <Side>
          <Legend items={[[C.blue, 'precision'], [C.mint, 'recall'], [C.sun, t('total biaya', 'total cost')]]} />
          <Slider label="Threshold" value={i} min={0} max={THR.length - 1} step={1} onChange={setI} display={fx(thr, 3)} />
          <Slider label={t('Biaya fraud lolos (FN)', 'Cost of a missed fraud (FN)')} value={cFN} min={100_000} max={5_000_000} step={100_000} onChange={setCFN} display={rp(cFN)} />
          <Slider label={t('Biaya alarm palsu (FP)', 'Cost of a false alarm (FP)')} value={cFP} min={5_000} max={300_000} step={5_000} onChange={setCFP} display={rp(cFP)} />
          <div className="mb-3 grid grid-cols-2 gap-1.5 text-ink">
            <Cell l={t('TP: tertangkap', 'TP: caught')} v={tp} tone="bg-mint/15" /><Cell l={t('FN: lolos', 'FN: missed')} v={fn} tone="bg-coral/15" />
            <Cell l={t('FP: alarm palsu', 'FP: false alarm')} v={fp} tone="bg-sun/15" /><Cell l={t('TN: aman', 'TN: fine')} v={tn} tone="bg-panel2" />
          </div>
          <Readouts>
            <Readout label="precision · recall" value={`${fx(prec, 2)} · ${fx(rec, 2)}`} />
            <Readout label={t('total biaya', 'total cost')} value={rp(cost(THR[i]))} />
          </Readouts>
          <Chips className="mb-3"><Btn small onClick={() => setI(THR.findIndex(r => r[0] === 0.5))}>{t('t = 0,5 (default)', 't = 0.5 (default)')}</Btn><Btn small primary onClick={() => setI(best)}>{t('Lompat ke biaya minimum', 'Jump to minimum cost')}</Btn></Chips>
          <Say>{t(<>Biaya minimum di t = <b>{fx(THR[best][0], 3)}</b> ({rp(cost(THR[best]))}). Rumus teori t* = biaya FP / (biaya FP + biaya FN) = <b>{fx(theory, 3)}</b>. Keduanya dekat kalau probabilitas model terkalibrasi.</>, <>Minimum cost at t = <b>{fx(THR[best][0], 3)}</b> ({rp(cost(THR[best]))}). The theoretical formula t* = FP cost / (FP cost + FN cost) = <b>{fx(theory, 3)}</b>. The two are close when the model's probabilities are calibrated.</>)}</Say>
          <Hint>{t('Data per threshold adalah hasil eksekusi modul; hanya biayanya yang dihitung ulang di browser.', 'The per-threshold data is real module output; only the costs are recomputed in the browser.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}
