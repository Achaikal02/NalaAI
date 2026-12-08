import { useEffect, useRef, useState } from 'react'
import { useT } from '../../lib/i18n'
import { useCanvas } from '../../lib/canvas'
import { C, dot, txt } from '../../lib/draw'
import { ease, fx, fxt, lerp, reducedMotion } from '../../lib/format'
import { Btn, Chips, Hint, Lab, LabBody, Readout, Readouts, Side, Slider, Stage } from '../ui/Lab'

const FNS = [
  { name: 'x²', f: (x: number) => x * x, d: (x: number) => 2 * x },
  { name: '3x² + 2x', f: (x: number) => 3 * x * x + 2 * x, d: (x: number) => 6 * x + 2 },
  { name: 'x³', f: (x: number) => x ** 3, d: (x: number) => 3 * x * x },
]

/** Garis potong → garis singgung saat h mengecil. */
export function DerivativeLab() {
  const t = useT()
  const [fi, setFi] = useState(0), [x0, setX0] = useState(3), [lh, setLh] = useState(0)
  const anim = useRef(0)
  const fn = FNS[fi], h = Math.pow(10, lh)
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    const xa = -1.5, xb = 4.5
    let ya = Infinity, yb = -Infinity
    for (let i = 0; i <= 200; i++) { const y = fn.f(xa + ((xb - xa) * i) / 200); ya = Math.min(ya, y); yb = Math.max(yb, y) }
    ya = Math.min(ya, 0); const pad = (yb - ya) * 0.08; ya -= pad; yb += pad
    const L = 44, Rr = 14, T = 16, B = 30
    const X = (x: number) => L + ((x - xa) / (xb - xa)) * (W - L - Rr), Y = (y: number) => T + ((yb - y) / (yb - ya)) * (H - T - B)
    c.strokeStyle = C.axis; c.lineWidth = 1; c.beginPath(); c.moveTo(X(xa), Y(0)); c.lineTo(X(xb), Y(0)); c.moveTo(X(0), T); c.lineTo(X(0), H - B); c.stroke()
    for (let x = -1; x <= 4; x++) txt(c, String(x), X(x), H - B + 14, C.mute, 'center', 10.5)
    c.save(); c.beginPath(); c.rect(L, T, W - L - Rr, H - T - B); c.clip()
    c.strokeStyle = C.blue; c.lineWidth = 2.6; c.beginPath()
    for (let i = 0; i <= 300; i++) { const x = xa + ((xb - xa) * i) / 300; if (i) c.lineTo(X(x), Y(fn.f(x))); else c.moveTo(X(x), Y(fn.f(x))) }
    c.stroke()
    const y0 = fn.f(x0), x1 = x0 + h, y1 = fn.f(x1), ms = (y1 - y0) / h, mt = fn.d(x0)
    c.setLineDash([6, 5]); c.strokeStyle = C.sun; c.lineWidth = 1.8
    c.beginPath(); c.moveTo(X(xa), Y(y0 + mt * (xa - x0))); c.lineTo(X(xb), Y(y0 + mt * (xb - x0))); c.stroke(); c.setLineDash([])
    c.strokeStyle = C.coral; c.lineWidth = 2.2
    c.beginPath(); c.moveTo(X(xa), Y(y0 + ms * (xa - x0))); c.lineTo(X(xb), Y(y0 + ms * (xb - x0))); c.stroke()
    c.strokeStyle = 'rgba(231,236,246,.6)'; c.lineWidth = 1.2
    c.beginPath(); c.moveTo(X(x0), Y(y0)); c.lineTo(X(x1), Y(y0)); c.lineTo(X(x1), Y(y1)); c.stroke()
    c.restore()
    if (X(x1) - X(x0) > 26) txt(c, 'h', (X(x0) + X(x1)) / 2, Y(y0) + 11, C.soft, 'center', 12, 600)
    if (Math.abs(Y(y1) - Y(y0)) > 22) txt(c, 'Δf', X(x1) + 6, (Y(y0) + Y(y1)) / 2, C.soft, 'left', 12, 600)
    dot(c, X(x0), Y(y0), 5.5, C.ink); dot(c, X(x1), Y(y1), 5.5, C.coral)
  }, [fi, x0, lh])
  useEffect(() => () => cancelAnimationFrame(anim.current), [])
  const animate = () => {
    cancelAnimationFrame(anim.current)
    if (reducedMotion()) { setLh(-3); return }
    const t0 = performance.now()
    const f = (now: number) => { const t = Math.min(1, (now - t0) / 2600); setLh(lerp(0, -3, ease(t))); if (t < 1) anim.current = requestAnimationFrame(f) }
    anim.current = requestAnimationFrame(f)
  }
  const ms = (fn.f(x0 + h) - fn.f(x0)) / h
  return (
    <Lab title={t('Dari garis potong ke garis singgung', 'From secant line to tangent line')} desc={t('Garis potong (koral) melewati dua titik yang berjarak h. Kecilkan h, dan kemiringannya mendekati turunan (garis singgung kuning). Itulah definisi turunan.', 'The secant line (coral) passes through two points a distance h apart. Shrink h and its slope approaches the derivative (the yellow tangent line). That is the definition of a derivative.')}>
      <LabBody>
        <Stage canvasRef={ref} h={360} />
        <Side>
          <Chips className="mb-3.5">{FNS.map((f, i) => <Btn key={f.name} small active={i === fi} onClick={() => setFi(i)}>{f.name}</Btn>)}</Chips>
          <Slider label={t('Titik x', 'Point x')} value={x0} min={-1} max={3.5} step={0.05} onChange={setX0} display={fxt(x0, 2)} />
          <Slider label={t('Jarak h', 'Distance h')} value={lh} min={-3} max={0} step={0.01} onChange={v => { cancelAnimationFrame(anim.current); setLh(v) }} display={fxt(h, 4)} />
          <Readouts><Readout label={t('kemiringan garis potong', 'secant slope')} value={fx(ms, 4)} /><Readout label={t('turunan f′(x)', 'derivative f′(x)')} value={fx(fn.d(x0), 4)} /></Readouts>
          <Btn primary onClick={animate}>▶ {t('Animasikan h → 0', 'Animate h → 0')}</Btn>
          <Hint>{t('Slider h memakai skala log: dari 1 sampai 0,001.', 'The h slider uses a log scale: from 1 down to 0.001.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}

function Node({ id, title, f, g, fon, gon, hot }: { id: string; title: string; f: string; g: string; fon: boolean; gon: boolean; hot: string | null }) {
  return (
    <div className={`flex-1 rounded-2xl border bg-[#0d1422] px-3 py-2.5 text-center transition-all duration-300 ${hot === id ? 'border-sun shadow-[0_0_0_3px_rgba(255,207,107,.18)]' : 'border-line2'}`}>
      <h5 className="mb-1.5 text-[13px] font-semibold text-soft">{title}</h5>
      <div className={`mt-1.5 rounded-lg px-1 py-1 font-mono text-[15px] transition-colors ${fon ? 'bg-[#16284a] text-blue' : 'bg-[#122038] text-[#5d6f92]'}`}>{f}</div>
      <div className={`mt-1.5 rounded-lg px-1 py-1 font-mono text-[15px] transition-colors ${gon ? 'bg-[#3a1b24] text-coral' : 'bg-[#2a1820] text-[#6e5560]'}`}>{g}</div>
    </div>
  )
}
function Arr({ op, loc, on }: { op: string; loc: string; on: boolean }) {
  return (
    <div className="flex flex-none flex-row items-center justify-center gap-2.5 py-1 text-center text-[11.5px] leading-tight text-mute md:w-[84px] md:flex-col md:gap-0">
      <span>{op}</span>
      <svg viewBox="0 0 52 16" className="h-4 w-7 rotate-90 md:w-[52px] md:rotate-0"><path d="M2 8h44" stroke="#4a5c80" strokeWidth="2" /><path d="M44 3l7 5-7 5z" fill="#4a5c80" /></svg>
      <span className={`font-mono text-sun transition-opacity ${on ? 'opacity-100' : 'opacity-35'}`}>{loc}</span>
    </div>
  )
}

/** Computational graph L = (w·x − y)² dengan forward dan backward bertahap. */
export function BackpropLab() {
  const t = useT()
  const X = 2, Y = 10
  const [w, setW] = useState(3), [phase, setPhase] = useState(0), [hot, setHot] = useState<string | null>(null)
  const busy = useRef(false)
  const z = w * X, e = z - Y, L = e * e, dLde = 2 * e, dLdw = 2 * e * X
  const steps = [
    `Forward 1: z = w × x = ${fxt(w, 1)} × ${X} = ${fxt(z, 2)}`,
    `Forward 2: e = z − y = ${fxt(z, 2)} − ${Y} = ${fxt(e, 2)}`,
    `Forward 3: L = e² = ${fxt(L, 2)}`,
    `Backward 1: dL/de = 2e = ${fxt(dLde, 2)}`,
    `Backward 2: dL/dz = dL/de × de/dz = ${fxt(dLde, 2)} × 1 = ${fxt(dLde, 2)}`,
    `Backward 3: dL/dw = dL/dz × dz/dw = ${fxt(dLde, 2)} × ${X} = ${fxt(dLdw, 2)} → ${dLdw < 0 ? t('negatif: naikkan w', 'negative: increase w') : dLdw > 0 ? t('positif: turunkan w', 'positive: decrease w') : t('nol: w sudah optimal', 'zero: w is already optimal')}`,
  ]
  async function seq(list: [number, string][]) {
    busy.current = true
    for (const [p, id] of list) { setPhase(p); setHot(id); if (!reducedMotion()) await new Promise(r => setTimeout(r, 650)) }
    setHot(null); busy.current = false
  }
  return (
    <Lab title={t('Backpropagation langkah demi langkah', 'Backpropagation step by step')} desc={t(<>Tekan <b>Forward</b> untuk mengalirkan nilai ke kanan, lalu <b>Backward</b> untuk mengalirkan gradien ke kiri. Setiap panah mengalikan gradien dengan turunan lokalnya. Ubah w dan lihat gradiennya berubah.</>, <>Press <b>Forward</b> to push values to the right, then <b>Backward</b> to push gradients to the left. Each arrow multiplies the gradient by its local derivative. Change w and watch the gradient change.</>)}>
      <div className="flex flex-col items-stretch gap-0 overflow-x-auto px-4 pb-5 pt-6 md:flex-row md:items-center">
        <div className="flex flex-1 flex-row gap-2 md:min-w-[120px] md:flex-col">
          <Node hot={hot} id="w" title={t('bobot w', 'weight w')} f={`w = ${fxt(w, 1)}`} g={phase >= 6 ? `dL/dw = ${fxt(dLdw, 2)}` : 'dL/dw = ?'} fon gon={phase >= 6} />
          <Node hot={hot} id="x" title="input x" f={`x = ${X}`} g={t('(data)', '(data)')} fon gon={false} />
        </div>
        <Arr op="× x" loc="dz/dw = x" on={phase >= 6} />
        <Node hot={hot} id="z" title={t('prediksi z', 'prediction z')} f={phase >= 1 ? `z = ${fxt(z, 2)}` : 'z = ?'} g={phase >= 5 ? `dL/dz = ${fxt(dLde, 2)}` : 'dL/dz = ?'} fon={phase >= 1} gon={phase >= 5} />
        <Arr op="− y" loc="de/dz = 1" on={phase >= 5} />
        <Node hot={hot} id="e" title="error e" f={phase >= 2 ? `e = ${fxt(e, 2)}` : 'e = ?'} g={phase >= 4 ? `dL/de = ${fxt(dLde, 2)}` : 'dL/de = ?'} fon={phase >= 2} gon={phase >= 4} />
        <Arr op="( )²" loc="dL/de = 2e" on={phase >= 4} />
        <Node hot={hot} id="L" title="loss L" f={phase >= 3 ? `L = ${fxt(L, 2)}` : 'L = ?'} g={phase >= 4 ? 'dL/dL = 1' : 'dL/dL = ?'} fon={phase >= 3} gon={phase >= 4} />
      </div>
      <ol className="m-0 list-decimal px-10 pb-4 text-[14.5px] text-soft">
        {steps.map((s, i) => <li key={i} className={i < phase ? 'text-ink' : 'opacity-40'}>{s}</li>)}
        {phase >= 6 && <li className="list-none text-mint">{t('Cek numerik', 'Numerical check')}: (L(w + {fx(0.01, 2)}) − L(w)) / {fx(0.01, 2)} = {fx((((w + 0.01) * X - Y) ** 2 - L) / 0.01, 2)}</li>}
      </ol>
      <div className="grid items-end gap-3.5 border-t border-line p-5 sm:grid-cols-2">
        <Slider label={t('Bobot w', 'Weight w')} value={w} min={0} max={8} step={0.5} onChange={v => { setW(v); if (!busy.current) setPhase(p => (p >= 6 ? 6 : p >= 3 ? 3 : 0)) }} display={fxt(w, 1)} />
        <Chips className="mb-3.5">
          <Btn primary onClick={() => { if (!busy.current) seq([[1, 'z'], [2, 'e'], [3, 'L']]) }}>Forward →</Btn>
          <Btn onClick={() => { if (busy.current) return; seq(phase < 3 ? [[1, 'z'], [2, 'e'], [3, 'L'], [4, 'e'], [5, 'z'], [6, 'w']] : [[4, 'e'], [5, 'z'], [6, 'w']]) }}>← Backward</Btn>
          <Btn onClick={() => { if (!busy.current) setPhase(0) }}>{t('Ulang', 'Reset')}</Btn>
        </Chips>
      </div>
    </Lab>
  )
}
