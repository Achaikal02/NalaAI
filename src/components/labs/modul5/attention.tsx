import { useMemo, useRef, useState } from 'react'
import { useT } from '../../../lib/i18n'
import { useCanvas, useDrag } from '../../../lib/canvas'
import { C, arrow, dot, txt } from '../../../lib/draw'
import { clamp, fx } from '../../../lib/format'
import { rng } from '../../../lib/rng'
import { softmax } from '../../../lib/nn'
import { Badge, Btn, Chips, Hint, Lab, LabBody, Readout, Readouts, Say, Side, Slider, Stage, Toggle } from '../../ui/Lab'

/* ---------------- Attention dengan tangan: satu query, tiga key/value ---------------- */
const TOK = ['kucing', 'itu', 'lapar'], TOK_EN = ['cat', 'is', 'hungry'], COL = [C.coral, C.blue, C.sun]
const K0: [number, number][] = [[2, 0], [0, 1], [1, 1]], V: [number, number][] = [[1, 0], [0, 1], [0.5, 0.5]]

export function AttentionCalcLab() {
  const t = useT()
  const [q, setQ] = useState<[number, number]>([1, 0]), [K, setK] = useState(K0), [scale, setScale] = useState(true)
  const raw = K.map(k => q[0] * k[0] + q[1] * k[1]), sc = raw.map(s => (scale ? s / Math.SQRT2 : s)), w = softmax(sc)
  const out: [number, number] = [w.reduce((s, v, i) => s + v * V[i][0], 0), w.reduce((s, v, i) => s + v * V[i][1], 0)]
  const geo = useRef({ cx: 0, cy: 0, u: 1 })
  const TK = t(TOK, TOK_EN)
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    const narrow = W < 560, pw = narrow ? W : W * 0.5, ph = narrow ? H * 0.52 : H
    // bidang Q–K
    const cx = pw * 0.5, cy = ph * 0.55, u = Math.min(pw, ph) / 6.2
    geo.current = { cx, cy, u }
    c.strokeStyle = C.grid; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(cx + i * u, cy - 2.6 * u); c.lineTo(cx + i * u, cy + 2.6 * u); c.stroke(); c.beginPath(); c.moveTo(cx - 3 * u, cy + i * u); c.lineTo(cx + 3 * u, cy + i * u); c.stroke() }
    c.strokeStyle = C.axis; c.beginPath(); c.moveTo(cx - 3 * u, cy); c.lineTo(cx + 3 * u, cy); c.moveTo(cx, cy - 2.6 * u); c.lineTo(cx, cy + 2.6 * u); c.stroke()
    txt(c, t('query dan key', 'query and keys'), 12, 16, C.soft, 'left', 12, 600)
    K.forEach((k, i) => { arrow(c, cx, cy, cx + k[0] * u, cy - k[1] * u, COL[i], 2.2, 9); dot(c, cx + k[0] * u, cy - k[1] * u, 6, COL[i]); txt(c, `K ${TK[i]}`, cx + k[0] * u + 9, cy - k[1] * u - 10, COL[i], 'left', 11.5, 600) })
    arrow(c, cx, cy, cx + q[0] * u, cy - q[1] * u, '#fff', 3, 11); dot(c, cx + q[0] * u, cy - q[1] * u, 7.5, '#fff')
    txt(c, t('Q “lapar”', 'Q “hungry”'), cx + q[0] * u + 10, cy - q[1] * u + 14, '#fff', 'left', 12, 600)
    // bidang value + output
    const ox = narrow ? W * 0.05 : pw + 12, oy = narrow ? ph + 10 : 0, ow = narrow ? W * 0.44 : W - pw - 24, oh = narrow ? H - ph - 20 : ph * 0.5
    const vu = Math.min(ow, oh) * 0.62, vx = ox + (ow - vu) / 2, vy = oy + oh - (oh - vu) / 2 - 6
    txt(c, t('value dan output', 'values and output'), ox, oy + 16, C.soft, 'left', 12, 600)
    c.strokeStyle = 'rgba(154,168,194,.35)'; c.setLineDash([4, 4]); c.beginPath(); V.forEach((v, i) => (i ? c.lineTo(vx + v[0] * vu, vy - v[1] * vu) : c.moveTo(vx + v[0] * vu, vy - v[1] * vu))); c.closePath(); c.stroke(); c.setLineDash([])
    V.forEach((v, i) => { dot(c, vx + v[0] * vu, vy - v[1] * vu, 4 + 12 * w[i], COL[i]); txt(c, `V ${TK[i]}`, vx + v[0] * vu + (i === 0 ? -6 : 8), vy - v[1] * vu + (i === 0 ? 18 : -10), COL[i], i === 0 ? 'right' : 'left', 11) })
    dot(c, vx + out[0] * vu, vy - out[1] * vu, 6.5, '#fff'); txt(c, 'output', vx + out[0] * vu + 9, vy - out[1] * vu + 4, '#fff', 'left', 11.5, 600)
    // bobot
    const bx = narrow ? W * 0.52 : pw + 12, by = narrow ? ph + 28 : ph * 0.56, bw = narrow ? W * 0.45 : W - pw - 24, rowH = Math.min(36, (narrow ? H - ph - 40 : ph * 0.42) / 3.4)
    txt(c, t('bobot softmax', 'softmax weights'), bx, by - 10, C.soft, 'left', 12, 600)
    w.forEach((v, i) => { const y = by + i * (rowH + 6); c.fillStyle = '#141c2c'; c.fillRect(bx, y, bw, rowH); c.fillStyle = COL[i]; c.fillRect(bx, y, bw * v, rowH); txt(c, `${TK[i]} ${fx(v, 3)}`, bx + 6, y + rowH / 2, '#0a0e16', 'left', 11.5, 700) })
  }, [q, K, w, t])
  useDrag(ref, p => {
    const { cx, cy, u } = geo.current
    if (Math.hypot(p.x - (cx + q[0] * u), p.y - (cy - q[1] * u)) < 26) return 'q'
    const i = K.findIndex(k => Math.hypot(p.x - (cx + k[0] * u), p.y - (cy - k[1] * u)) < 20)
    return i >= 0 ? i : null
  }, (id, p) => {
    const { cx, cy, u } = geo.current, v: [number, number] = [Math.round(clamp((p.x - cx) / u, -2.8, 2.8) * 4) / 4, Math.round(clamp((cy - p.y) / u, -2.4, 2.4) * 4) / 4]
    if (id === 'q') setQ(v); else setK(ks => ks.map((k, i) => (i === id ? v : k)) as [number, number][])
  })
  const top = w.indexOf(Math.max(...w))
  return (
    <Lab title={t('Menghitung attention dengan tangan', 'Computing attention by hand')} desc={t('Seret query milik “lapar” (panah putih) atau ujung key. Skor = query · key, dibagi √2, lalu softmax menjadi bobot. Output adalah rata-rata berbobot dari value, jadi selalu berada di dalam segitiga value.', 'Drag the query of “hungry” (white arrow) or the tips of the keys. Score = query · key, divided by √2, then softmax turns it into weights. The output is a weighted average of the values, so it always lies inside the triangle of values.')}>
      <LabBody>
        <Stage canvasRef={ref} h={380} className="max-lg:!min-h-[560px]" />
        <Side>
          <div className="mb-3 overflow-x-auto rounded-[10px] border border-line bg-[#0d1422] p-3 font-mono text-[12.5px]">
            <div className="grid grid-cols-[64px_repeat(3,1fr)] gap-x-2 text-mute"><span /><span>{t('skor', 'score')}</span><span>{scale ? '÷ √2' : t('tanpa ÷', 'no ÷')}</span><span>{t('bobot', 'weight')}</span></div>
            {TK.map((tk, i) => <div key={tk} className="grid grid-cols-[64px_repeat(3,1fr)] gap-x-2"><span style={{ color: COL[i] }}>{tk}</span><span className="text-ink">{fx(raw[i], 2)}</span><span className="text-ink">{fx(sc[i], 3)}</span><span className="text-ink">{fx(w[i], 3)}</span></div>)}
          </div>
          <Toggle checked={scale} onChange={setScale}>{t('Bagi skor dengan', 'Divide scores by')} √d<sub>k</sub> = √2</Toggle>
          <Readouts><Readout big label={t('output “lapar” = Σ bobot × value', 'output “hungry” = Σ weight × value')} value={t(`[${fx(out[0], 3)}; ${fx(out[1], 3)}]`, `[${fx(out[0], 3)}, ${fx(out[1], 3)}]`)} /></Readouts>
          <Say>{t(<>Query [{fx(q[0], 2)}; {fx(q[1], 2)}] paling cocok dengan key <b style={{ color: COL[top] }}>{TK[top]}</b>, jadi {fx(w[top] * 100, 0)}% isi output berasal dari value-nya. {q[0] === 0 && q[1] === 1 && <>Ini latihan 1: perhatian terbagi antara “itu” dan “lapar”.</>}</>, <>Query [{fx(q[0], 2)}, {fx(q[1], 2)}] best matches the key <b style={{ color: COL[top] }}>{TK[top]}</b>, so {fx(w[top] * 100, 0)}% of the output comes from its value. {q[0] === 0 && q[1] === 1 && <>This is exercise 1: attention is split between “is” and “hungry”.</>}</>)}</Say>
          <Chips><Btn small onClick={() => { setQ([1, 0]); setK(K0) }}>{t('Kembali ke contoh', 'Back to the example')}</Btn><Btn small onClick={() => setQ([0, 1])}>{t('Query latihan 1', 'Exercise 1 query')}</Btn></Chips>
          <Hint>{t('Default sama dengan contoh di teks: bobot [0,576; 0,140; 0,284] dan output [0,718; 0,282].', 'The defaults match the example in the text: weights [0.576, 0.140, 0.284] and output [0.718, 0.282].')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}

/* ---------------- Kenapa dibagi √d ---------------- */
const DIMS = [4, 8, 16, 32, 64, 128, 256, 512, 1024]
export function ScaleLab() {
  const t = useT()
  const [di, setDi] = useState(7), [seed, setSeed] = useState(1), [scale, setScale] = useState(false)
  const d = DIMS[di]
  const { raw, std } = useMemo(() => {
    const r = rng(seed * 97 + d), vec = () => Array.from({ length: d }, () => r.n()), q = vec()
    const raw = Array.from({ length: 8 }, () => { const k = vec(); return q.reduce((s, v, i) => s + v * k[i], 0) })
    const r2 = rng(5 + d); let s = 0, s2 = 0
    for (let t = 0; t < 600; t++) { let v = 0; for (let i = 0; i < d; i++) v += r2.n() * r2.n(); s += v; s2 += v * v }
    return { raw, std: Math.sqrt(s2 / 600 - (s / 600) ** 2) }
  }, [d, seed])
  const sc = raw.map(v => (scale ? v / Math.sqrt(d) : v)), p = softmax(sc), mx = Math.max(...p)
  const grad = p.reduce((s, v) => s + v * (1 - v), 0) // jumlah diagonal Jacobian softmax: ukuran kasar gradien
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    const L = 14, half = (H - 30) / 2, bw = (W - 2 * L) / 8
    const smax = Math.max(4, ...sc.map(Math.abs))
    txt(c, t(`skor${scale ? ' ÷ √d' : ''} untuk 8 token`, `scores${scale ? ' ÷ √d' : ''} for 8 tokens`), L, 14, C.soft, 'left', 12, 600)
    const Y0 = 26 + half / 2
    c.strokeStyle = C.axis; c.beginPath(); c.moveTo(L, Y0); c.lineTo(W - L, Y0); c.stroke()
    sc.forEach((v, i) => { const h = (v / smax) * (half / 2 - 8); c.fillStyle = v >= 0 ? C.blue : C.violet; c.fillRect(L + i * bw + 6, Math.min(Y0, Y0 - h), bw - 12, Math.abs(h) || 1); txt(c, fx(v, 1), L + i * bw + bw / 2, v >= 0 ? Y0 - h - 8 : Y0 - h + 10, C.soft, 'center', 10.5) })
    const T2 = 34 + half
    txt(c, t('bobot softmax', 'softmax weights'), L, T2 - 2, C.soft, 'left', 12, 600)
    p.forEach((v, i) => { const h = v * (half - 30); c.fillStyle = v === mx ? C.sun : C.mint; c.fillRect(L + i * bw + 6, H - 10 - h, bw - 12, Math.max(1, h)); txt(c, fx(v, 2), L + i * bw + bw / 2, H - 18 - h, C.ink, 'center', 10.5) })
  }, [sc, p, t])
  const sat = mx > 0.97
  return (
    <Lab title={t('Kenapa skor attention dibagi √d', 'Why attention scores are divided by √d')} desc={t('Query dan 8 key acak berdimensi d. Semakin besar d, dot product semakin besar, dan softmax menjadi jenuh: hampir semua bobot jatuh ke satu token dan gradiennya hampir nol.', 'A query and 8 random keys of dimension d. The larger d, the larger the dot products, and softmax saturates: almost all the weight falls on one token and its gradient is almost zero.')}>
      <LabBody>
        <Stage canvasRef={ref} h={360} />
        <Side>
          <Slider label={t('Dimensi d', 'Dimension d')} value={di} min={0} max={DIMS.length - 1} step={1} onChange={setDi} display={d} />
          <Toggle checked={scale} onChange={setScale}>{t('Bagi dengan', 'Divide by')} √d = {fx(Math.sqrt(d), 1)}</Toggle>
          <Chips className="mb-3"><Btn small onClick={() => setSeed(s => s + 1)}>{t('Acak ulang vektor', 'New random vectors')}</Btn></Chips>
          <Readouts>
            <Readout label={t('std dot product (600 pasangan)', 'std of dot product (600 pairs)')} value={fx(std, 2)} sub={`√d = ${fx(Math.sqrt(d), 2)}`} />
            <Readout label={t('bobot terbesar', 'largest weight')} value={fx(mx, 3)} sub={`${t('ukuran gradien', 'gradient size')} Σp(1−p): ${fx(grad, 3)}`} />
          </Readouts>
          <Say>{sat ? t(<><Badge tone="bad">jenuh</Badge> Satu token mengambil hampir semua bobot. Seperti sigmoid di ujungnya (Modul 4), gradien softmax di sini hampir nol, jadi model sulit belajar.</>, <><Badge tone="bad">saturated</Badge> One token takes almost all the weight. Like a sigmoid at its ends (Module 4), the softmax gradient here is almost zero, so the model struggles to learn.</>) : scale ? t(<><Badge>sehat</Badge> Setelah dibagi √d, skor kembali berskala sekitar 1 berapa pun dimensinya, dan bobot tetap terbagi ke beberapa token.</>, <><Badge>healthy</Badge> After dividing by √d, the scores are back to a scale of about 1 whatever the dimension, and the weight stays spread over several tokens.</>) : t('Dimensi kecil masih aman. Naikkan d dan lihat bobotnya.', 'Small dimensions are still safe. Raise d and watch the weights.')}</Say>
          <Hint>{t('Teks memakai 10.000 pasangan: std 1,99 / 8,01 / 22,49 untuk d = 4 / 64 / 512. Di sini memakai 600 pasangan, jadi angkanya sedikit beda.', 'The text used 10,000 pairs: std 1.99 / 8.01 / 22.49 for d = 4 / 64 / 512. This uses 600 pairs, so the numbers differ slightly.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}
