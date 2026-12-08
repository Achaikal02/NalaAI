import { useRef, useState } from 'react'
import { useT } from '../../../lib/i18n'
import { useCanvas, useRaf, useVisible } from '../../../lib/canvas'
import { C, pill, txt } from '../../../lib/draw'
import { clamp, ease, fx, reducedMotion } from '../../../lib/format'
import { Btn, Chips, Hint, Lab, LabBody, Readout, Readouts, Say, Side, Slider, Stage } from '../../ui/Lab'

/* Kontribusi SHAP satu transaksi fraud dari eksperimen modul (log-odds). */
const BASE = -4.58
const PARTS: [string, number][] = [['selisih_nominal', 5.412], ['device_baru', 5.043], ['jarak_lokasi', 1.719], ['negara_beda', -0.877], ['6 fitur lainnya', 0.583]]
const NAMES_EN = ['amount_diff', 'new_device', 'location_distance', 'other_country', '6 other features']
const sig = (z: number) => 1 / (1 + Math.exp(-z))

/** Waterfall SHAP: dari base value ke prediksi, plus konversi log-odds ke probabilitas. */
export function ShapLab() {
  const t = useT()
  const [k, setK] = useState(PARTS.length), [tm, setT] = useState(1), [playing, setPlaying] = useState(false)
  const box = useRef<HTMLDivElement>(null), vis = useVisible(box)
  const [b2, setB2] = useState(0), [c2, setC2] = useState(0)
  const st = useRef({ k: PARTS.length, t: 1 })
  useRaf(dt => {
    const s = st.current
    s.t += dt / 650
    if (s.t >= 1) { if (s.k >= PARTS.length) { s.t = 1; setPlaying(false) } else { s.k++; s.t = 0 } }
    setK(s.k); setT(Math.min(1, s.t))
  }, playing && vis)
  const shown = PARTS.slice(0, k)
  const total = BASE + shown.reduce((s, p) => s + p[1], 0)
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    const L = t(120, 150), R = 70, T = 16, rows = PARTS.length + 2, rh = (H - T - 30) / rows, lo = -6, hi = 8.5
    const X = (v: number) => L + ((v - lo) / (hi - lo)) * (W - L - R)
    for (let v = -6; v <= 8; v += 2) { c.strokeStyle = v === 0 ? C.axis : C.grid; c.beginPath(); c.moveTo(X(v), T); c.lineTo(X(v), H - 24); c.stroke(); txt(c, String(v), X(v), H - 12, C.mute, 'center', 10) }
    let acc = BASE
    const bar = (i: number, from: number, to: number, label: string, col: string, valTxt: string) => {
      const y = T + i * rh + rh * 0.18, h = rh * 0.64
      c.fillStyle = col; c.fillRect(Math.min(X(from), X(to)), y, Math.max(2, Math.abs(X(to) - X(from))), h)
      txt(c, label, L - 8, y + h / 2, C.soft, 'right', 11.5, 500, '"JetBrains Mono",monospace')
      txt(c, valTxt, Math.max(X(from), X(to)) + 6, y + h / 2, col, 'left', 11.5, 600)
    }
    bar(0, 0, BASE, 'base value', 'rgba(154,168,194,.6)', fx(BASE, 3))
    PARTS.forEach(([n, v], i) => {
      if (i >= k) return
      const f = i === k - 1 ? ease(clamp(tm, 0, 1)) : 1, to = acc + v * f
      bar(i + 1, acc, to, t(n, NAMES_EN[i]), v > 0 ? C.coral : C.blue, (v > 0 ? '+' : '') + fx(v, 3))
      c.strokeStyle = 'rgba(231,236,246,.3)'; c.setLineDash([2, 3]); c.beginPath(); c.moveTo(X(to), T + (i + 1) * rh + rh * 0.82); c.lineTo(X(to), T + (i + 2) * rh + rh * 0.18); c.stroke(); c.setLineDash([])
      acc = to
    })
    const y = T + (PARTS.length + 1) * rh + rh * 0.5
    txt(c, t('prediksi', 'prediction'), L - 8, y, C.ink, 'right', 12, 700)
    c.fillStyle = C.sun; c.beginPath(); c.arc(X(acc), y, 7, 0, 7); c.fill()
    pill(c, `${fx(acc, 3)} → p = ${fx(sig(acc), 3)}`, clamp(X(acc), L + 70, W - 80), y - 18, C.sun)
  }, [k, tm, t])
  return (
    <Lab title={t('SHAP waterfall: kenapa transaksi ini dianggap fraud?', 'SHAP waterfall: why was this transaction flagged as fraud?')} desc={t('Angka dari eksperimen modul (satu transaksi fraud, nama fitur hanya ilustrasi). Mulai dari base value, setiap fitur mendorong log-odds ke kanan (merah, menaikkan risiko) atau ke kiri (biru). Jumlah akhirnya persis sama dengan output model.', 'Numbers from the module experiment (one fraud transaction; feature names are illustrative). Starting from the base value, each feature pushes the log-odds right (red, raising risk) or left (blue). The final sum is exactly the model output.')}>
      <div ref={box}><LabBody>
        <Stage canvasRef={ref} h={330} />
        <Side>
          <Chips className="mb-3">
            <Btn primary onClick={() => { if (reducedMotion()) { setK(PARTS.length); setT(1); return } st.current = { k: 1, t: 0 }; setK(1); setT(0); setPlaying(true) }}>{t('▶ Bangun satu per satu', '▶ Build one by one')}</Btn>
            <Btn onClick={() => { setPlaying(false); st.current = { k: PARTS.length, t: 1 }; setK(PARTS.length); setT(1) }}>{t('Tampilkan semua', 'Show all')}</Btn>
          </Chips>
          <Readouts><Readout label="log-odds" value={fx(total, 3)} /><Readout label={t('probabilitas', 'probability')} value={fx(sig(total), 3)} /></Readouts>
          <p className="mb-2 mt-4 text-sm font-semibold text-soft">{t('Konversi log-odds → probabilitas', 'Converting log-odds → probability')}</p>
          <Slider label="Base value" value={b2} min={-6} max={2} step={0.1} onChange={setB2} display={fx(b2, 1)} />
          <Slider label={t('Total kontribusi', 'Total contribution')} value={c2} min={-6} max={10} step={0.1} onChange={setC2} display={fx(c2, 1)} />
          <Say>p = 1 / (1 + e<sup>−({fx(b2, 1)} + {fx(c2, 1)})</sup>) = <b>{fx(sig(b2 + c2), 3)}</b>. {t('Log-odds 0 berarti 50%; setiap +1 menaikkan peluang dengan faktor odds e ≈ 2,7.', 'Log-odds 0 means 50%; each +1 multiplies the odds by e ≈ 2.7.')}</Say>
          <Hint>{t('Pakai slider ini untuk mengecek latihan nomor 3 di bawah.', 'Use these sliders to check exercise 3 below.')}</Hint>
        </Side>
      </LabBody></div>
    </Lab>
  )
}
