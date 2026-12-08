import { useEffect, useRef, useState } from 'react'
import { useT } from '../../lib/i18n'
import { useCanvas, useDrag, useRaf, useVisible } from '../../lib/canvas'
import { arrow, C, pill, txt } from '../../lib/draw'
import { clamp, ease, fx, fxt, lerp, reducedMotion } from '../../lib/format'
import { Btn, Chips, Lab, LabBody, NumInput, Readout, Readouts, Say, Side, Slider, Stage } from '../ui/Lab'

const HOUSES: [string, number, number][] = [['A', 36, 2], ['B', 45, 2], ['C', 70, 3], ['D', 50, 3]]

/** Bobot model linear → prediksi semua rumah sekaligus. */
export function HouseLab() {
  const t = useT()
  const [w1, setW1] = useState(8), [w2, setW2] = useState(50), [b, setB] = useState(100), [showD, setShowD] = useState(false)
  const vals = HOUSES.map(([, l, k]) => w1 * l + w2 * k + b), mx = Math.max(...vals, 1)
  return (
    <Lab title={t('Putar bobot model, lihat semua prediksi berubah bersamaan', 'Turn the model weights, watch every prediction change at once')} desc={t('Setiap baris adalah satu dot product antara fitur rumah dan vektor bobot. Rumah D (50 m², 3 kamar) adalah soal latihan nomor 3.', 'Each row is one dot product between a house’s features and the weight vector. House D (50 m², 3 bedrooms) is exercise 3.')}>
      <LabBody>
        <Side className="border-b border-line lg:border-b-0 lg:border-r">
          <Slider label={t('Bobot luas w₁ (juta per m²)', 'Area weight w₁ (million per m²)')} value={w1} min={0} max={15} step={0.5} onChange={setW1} display={fxt(w1, 1)} />
          <Slider label={t('Bobot kamar w₂ (juta per kamar)', 'Bedroom weight w₂ (million per bedroom)')} value={w2} min={0} max={150} step={5} onChange={setW2} />
          <Slider label={t('Bias b (juta)', 'Bias b (million)')} value={b} min={0} max={300} step={10} onChange={setB} />
          <Btn small onClick={() => { setW1(8); setW2(50); setB(100) }}>{t('Kembalikan ke', 'Reset to')} w = [8, 50], b = 100</Btn>
        </Side>
        <Side>
          <div className="mb-2 font-mono text-[12.5px] text-mute">ŷ = X @ [{fxt(w1, 1)}, {w2}] + {b}</div>
          {HOUSES.map(([n, l, k], i) => {
            const hid = n === 'D' && !showD
            return (
              <div key={n} className="border-b border-line py-2.5">
                <div className="flex justify-between gap-2 text-sm"><span><b>{t('Rumah', 'House')} {n}</b> <span className="text-mute">{l} m², {k} {t('kamar', 'bedrooms')}</span></span><b className="whitespace-nowrap font-mono font-medium">{hid ? '? ' + t('juta', 'million') : fx(vals[i], 0) + ' ' + t('juta', 'million')}</b></div>
                <div className="my-1 font-mono text-[12.5px] text-soft">{hid ? t('(coba hitung sendiri dulu)', '(try working it out first)') : `${l}×${fxt(w1, 1)} + ${k}×${w2} + ${b}`}</div>
                <div className="h-2 overflow-hidden rounded bg-[#0d1422]"><i className="block h-full rounded transition-all duration-200" style={{ width: hid ? 0 : `${(vals[i] / mx) * 100}%`, background: n === 'D' ? '#ffcf6b' : '#7aa2ff' }} /></div>
              </div>
            )
          })}
          <Btn small className="mt-3" onClick={() => setShowD(s => !s)}>{showD ? t('Sembunyikan rumah D', 'Hide house D') : t('Tampilkan rumah D', 'Show house D')}</Btn>
        </Side>
      </LabBody>
    </Lab>
  )
}

/** Pemeriksa ukuran perkalian matriks dengan animasi baris × kolom. */
export function ShapeLab() {
  const t = useT()
  const [D, setD] = useState({ m: 3, n: 2, n2: 2, p: 1 })
  const [raw, setRaw] = useState({ m: '3', n: '2', n2: '2', p: '1' })
  const cell = useRef(0), last = useRef(0)
  const box = useRef<HTMLDivElement>(null)
  const vis = useVisible(box)
  const ok = D.n === D.n2
  const { ref, paint } = useCanvas(({ ctx: c, W, H }) => {
    const V = (x: number) => Math.min(x, 7)
    const am = V(D.m), an = V(D.n), bn = V(D.n2), bp = V(D.p), rm = V(D.m), rp = V(D.p)
    const gap = 34, colsTot = an + bp + (ok ? rp : 1.5)
    const cs = Math.max(8, Math.min(48, (W - 40 - 3 * gap) / colsTot, (H - 100) / Math.max(am, bn)))
    let x0 = (W - (colsTot * cs + 2 * gap)) / 2
    const yc = H / 2 + 6, total = rm * rp, ci = total ? cell.current % (total + 2) : 0
    const ri = Math.floor(Math.min(ci, total - 1) / rp), cj = Math.min(ci, total - 1) % rp
    const mat = (x: number, rows: number, cols: number, R: number, Cn: number, rgb: string, label: string, hr: number, hc: number, fill?: (i: number, j: number) => boolean) => {
      const y = yc - (rows * cs) / 2
      txt(c, label, x + (cols * cs) / 2, y - 16, C.soft, 'center', 12, 600)
      for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
        let a = 0.12; if (hr === i || hc === j) a = 0.65; if (fill?.(i, j)) a = 0.4
        c.fillStyle = `rgba(${rgb},${a})`
        if (c.roundRect) { c.beginPath(); c.roundRect(x + j * cs + 2, y + i * cs + 2, cs - 4, cs - 4, Math.min(6, cs / 5)); c.fill() } else c.fillRect(x + j * cs + 2, y + i * cs + 2, cs - 4, cs - 4)
      }
      if (R > rows) txt(c, '⋮', x + (cols * cs) / 2, y + rows * cs + 9, C.mute, 'center', 14)
      if (Cn > cols) txt(c, '⋯', x + cols * cs + 8, yc, C.mute, 'left', 14)
      return y
    }
    const ya = mat(x0, am, an, D.m, D.n, '122,162,255', `A  (${D.m} × ${D.n})`, ok && ci < total ? ri : -1, -1)
    x0 += an * cs + gap; txt(c, '·', x0 - gap / 2, yc, C.ink, 'center', 22, 700)
    const yb = mat(x0, bn, bp, D.n2, D.p, '71,215,195', `B  (${D.n2} × ${D.p})`, -1, ok && ci < total ? cj : -1)
    if (!ok) {
      c.strokeStyle = C.coral; c.lineWidth = 2.5
      c.beginPath(); c.moveTo(x0 - gap - 2, ya - 6); c.lineTo(x0 - gap - 2, ya + am * cs + 6); c.stroke()
      c.beginPath(); c.moveTo(x0 - 4, yb - 4); c.lineTo(x0 + bp * cs + 4, yb - 4); c.stroke()
      pill(c, t(`kolom A = ${D.n} ≠ baris B = ${D.n2}`, `A columns = ${D.n} ≠ B rows = ${D.n2}`), W / 2, H - 22, C.coral)
    }
    x0 += bp * cs + gap; txt(c, '=', x0 - gap / 2, yc, C.ink, 'center', 20, 700)
    if (ok) {
      mat(x0, rm, rp, D.m, D.p, '255,207,107', t(`hasil  (${D.m} × ${D.p})`, `result  (${D.m} × ${D.p})`), -1, -1, (i, j) => i * rp + j < ci || (ci < total && i === ri && j === cj))
      if (ci < total) pill(c, t(`sel [${ri + 1}, ${cj + 1}] = baris ${ri + 1} A · kolom ${cj + 1} B  (${D.n} perkalian)`, `cell [${ri + 1}, ${cj + 1}] = A row ${ri + 1} · B column ${cj + 1}  (${D.n} multiplications)`), W / 2, H - 22, C.sun)
      else pill(c, t(`${fx(D.m * D.p, 0)} sel, masing-masing satu dot product`, `${fx(D.m * D.p, 0)} cells, each one dot product`), W / 2, H - 22, C.sun)
    } else txt(c, '✕', x0 + cs * 0.75, yc, C.coral, 'center', 34, 700)
  }, [D, t])
  useRaf((_, tm) => { if (tm - last.current > 650) { last.current = tm; cell.current++; paint() } }, vis && ok && !reducedMotion())
  const upd = (k: keyof typeof D, v: string) => {
    setRaw(r => ({ ...r, [k]: v }))
    const n = parseInt(v, 10); if (n >= 1) { cell.current = 0; setD(d => ({ ...d, [k]: Math.min(n, 4096) })) }
  }
  const preset = (m: number, n: number, n2: number, p: number) => { cell.current = 0; setD({ m, n, n2, p }); setRaw({ m: '' + m, n: '' + n, n2: '' + n2, p: '' + p }) }
  const alt: string[] = []
  if (!ok) { if (D.n === D.p) alt.push(`A @ B.T → (${D.m} × ${D.n2})`); if (D.m === D.n2) alt.push(`A.T @ B → (${D.n} × ${D.p})`); if (D.p === D.m) alt.push(`B @ A → (${D.n2} × ${D.n})`) }
  return (
    <Lab title={t('Pemeriksa ukuran perkalian matriks', 'Matrix multiplication shape checker')} desc={t('Ubah ukuran kedua matriks. Kalau angka tengahnya cocok, animasi menunjukkan setiap sel hasil = satu baris kiri di-dot product dengan satu kolom kanan.', 'Change the size of both matrices. When the inner numbers match, the animation shows each result cell = one left row dotted with one right column.')}>
      <div ref={box}><LabBody>
        <Stage canvasRef={ref} h={330} />
        <Side>
          <div className="mb-3 grid grid-cols-2 gap-2.5">
            <NumInput label={t('A: baris (m)', 'A: rows (m)')} value={raw.m} onChange={v => upd('m', v)} /><NumInput label={t('A: kolom (n)', 'A: columns (n)')} value={raw.n} onChange={v => upd('n', v)} />
            <NumInput label={t('B: baris', 'B: rows')} value={raw.n2} onChange={v => upd('n2', v)} /><NumInput label={t('B: kolom (p)', 'B: columns (p)')} value={raw.p} onChange={v => upd('p', v)} />
          </div>
          <Say>{ok
            ? <><b className="text-mint">Valid.</b> ({D.m} × {D.n}) · ({D.n2} × {D.p}) = <b>({D.m} × {D.p})</b>. {t(`Total ${fx(D.m * D.n * D.p, 0)} perkalian.`, `${fx(D.m * D.n * D.p, 0)} multiplications in total.`)}{D.p > 1 && D.n > 1 && t(<> Kalau B adalah bobot layer, jumlah bobotnya {fx(D.n * D.p, 0)} ditambah {fx(D.p, 0)} bias.</>, <> If B is a layer’s weights, that is {fx(D.n * D.p, 0)} weights plus {fx(D.p, 0)} biases.</>)}</>
            : <><b className="text-coral">Error:</b> <code>mat1 and mat2 shapes cannot be multiplied ({D.m}x{D.n} and {D.n2}x{D.p})</code>. {alt.length ? <>{t('Yang valid:', 'Valid options:')} {alt.map(a => <code key={a} className="mr-1">{a}</code>)}</> : t('Periksa lagi bentuk datanya dengan .shape.', 'Check the data shapes again with .shape.')}</>}
          </Say>
          <Chips className="mt-3">
            <Btn small onClick={() => preset(3, 2, 2, 1)}>{t('Data rumah · bobot', 'House data · weights')}</Btn>
            <Btn small onClick={() => preset(3, 2, 3, 2)}>3×2 · 3×2</Btn>
            <Btn small onClick={() => preset(32, 784, 784, 128)}>{t('Batch MNIST · layer', 'MNIST batch · layer')}</Btn>
            <Btn small onClick={() => preset(5, 20, 20, 64)}>{t('5 sampel', '5 samples')} · Linear(20, 64)</Btn>
          </Chips>
        </Side>
      </LabBody></div>
    </Lab>
  )
}

/** Matriks 2×2 sebagai transformasi bidang. î dan ĵ bisa diseret. */
export function TransformLab() {
  const t = useT()
  const [T, setT] = useState([1, 0, 0, 1])
  const M = useRef([1, 0, 0, 1])
  const geo = useRef({ sc: 1, W: 0, H: 0 })
  const tw = useRef(0)
  const R = 3
  const { ref, paint } = useCanvas(({ ctx: c, W, H }) => {
    const m = M.current, sc = Math.min(W, H) / (2 * R + 1.5), ox = W / 2, oy = H / 2
    geo.current = { sc, W, H }
    const P = (x: number, y: number) => [ox + (m[0] * x + m[1] * y) * sc, oy - (m[2] * x + m[3] * y) * sc] as const
    c.strokeStyle = 'rgba(122,162,255,.05)'; c.lineWidth = 1
    for (let i = -R - 2; i <= R + 2; i++) { c.beginPath(); c.moveTo(ox + i * sc, 0); c.lineTo(ox + i * sc, H); c.stroke(); c.beginPath(); c.moveTo(0, oy - i * sc); c.lineTo(W, oy - i * sc); c.stroke() }
    const G = 9
    for (let i = -G; i <= G; i++) {
      c.strokeStyle = i === 0 ? 'rgba(231,236,246,.5)' : 'rgba(122,162,255,.28)'; c.lineWidth = i === 0 ? 1.4 : 1
      let [x1, y1] = P(i, -G), [x2, y2] = P(i, G); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
      [x1, y1] = P(-G, i); [x2, y2] = P(G, i); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke()
    }
    const poly = (pts: number[][], fill: string, stroke?: string) => {
      c.beginPath(); pts.forEach(([x, y], i) => { const [px, py] = P(x, y); if (i) c.lineTo(px, py); else c.moveTo(px, py) }); c.closePath()
      c.fillStyle = fill; c.fill(); if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; c.stroke() }
    }
    poly([[0, 0], [1, 0], [1, 1], [0, 1]], 'rgba(255,207,107,.18)')
    poly([[1.4, 0.4], [2.6, 0.4], [2.6, 1.4], [2, 2.1], [1.4, 1.4]], 'rgba(180,156,255,.35)', C.violet)
    poly([[1.75, 0.4], [2.05, 0.4], [2.05, 0.95], [1.75, 0.95]], 'rgba(180,156,255,.6)')
    const [ix, iy] = P(1, 0), [jx, jy] = P(0, 1)
    arrow(c, ox, oy, ix, iy, C.coral, 3.2, 13); arrow(c, ox, oy, jx, jy, C.mint, 3.2, 13)
    for (const [x, y, col, l] of [[ix, iy, C.coral, 'î'], [jx, jy, C.mint, 'ĵ']] as const) {
      c.fillStyle = 'rgba(10,14,22,.9)'; c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); c.stroke()
      const vx = x - ox, vy = y - oy, n = Math.hypot(vx, vy) || 1; txt(c, l, x + (vx / n) * 20, y + (vy / n) * 20, col, 'center', 15, 700)
    }
  }, [])
  function go(n: number[], instant = false) {
    setT(n); cancelAnimationFrame(tw.current)
    if (instant || reducedMotion()) { M.current = [...n]; paint(); return }
    const m0 = [...M.current], t0 = performance.now()
    const f = (now: number) => { const t = ease(Math.min(1, (now - t0) / 700)); M.current = m0.map((v, i) => lerp(v, n[i], t)); paint(); if (t < 1) tw.current = requestAnimationFrame(f) }
    tw.current = requestAnimationFrame(f)
  }
  useEffect(() => () => cancelAnimationFrame(tw.current), [])
  useDrag(ref, p => {
    const { sc, W, H } = geo.current, m = M.current
    if (Math.hypot(p.x - (W / 2 + m[0] * sc), p.y - (H / 2 - m[2] * sc)) < 24) return 0
    if (Math.hypot(p.x - (W / 2 + m[1] * sc), p.y - (H / 2 - m[3] * sc)) < 24) return 1
    return null
  }, (k, p) => {
    const { sc, W, H } = geo.current
    const x = clamp(Math.round(((p.x - W / 2) / sc) * 10) / 10, -4, 4), y = clamp(Math.round(((H / 2 - p.y) / sc) * 10) / 10, -4, 4)
    const n = [...M.current]; if (k === 0) { n[0] = x; n[2] = y } else { n[1] = x; n[3] = y }
    go(n, true)
  })
  const det = T[0] * T[3] - T[1] * T[2]
  const presets: [string, number[]][] = [[t('Identitas', 'Identity'), [1, 0, 0, 1]], [t('Regangkan x', 'Stretch x'), [2, 0, 0, 1]], [t('Putar 90°', 'Rotate 90°'), [0, -1, 1, 0]], [t('Miringkan', 'Shear'), [1, 1, 0, 1]], [t('Cermin', 'Mirror'), [-1, 0, 0, 1]], [t('Pipihkan (det 0)', 'Flatten (det 0)'), [1, 2, 0.5, 1]]]
  return (
    <Lab title={t('Matriks 2 × 2 mengubah seluruh ruang', 'A 2 × 2 matrix reshapes the whole plane')} desc={t('Seret ujung î (koral) dan ĵ (mint), atau pilih preset. Seluruh grid dan rumah kecil ikut berubah. Determinan menunjukkan berapa kali luas berubah.', 'Drag the tips of î (coral) and ĵ (mint), or pick a preset. The whole grid and the little house change with them. The determinant shows how many times the area changes.')}>
      <LabBody>
        <Stage canvasRef={ref} h={380} />
        <Side>
          <div className="mb-3 grid max-w-[260px] grid-cols-2 gap-2">
            {T.map((v, i) => <NumInput key={i} step={0.1} value={+v.toFixed(2)} onChange={s => { const x = parseFloat(s); if (Number.isFinite(x)) { const n = [...T]; n[i] = clamp(x, -4, 4); go(n) } }} />)}
          </div>
          <Readouts><Readout label={t('determinan', 'determinant')} value={fxt(det, 2)} /><Readout label={t('(1, 1) menjadi', '(1, 1) becomes')} value={`(${fxt(T[0] + T[1], 2)}; ${fxt(T[2] + T[3], 2)})`} /></Readouts>
          <Say>{Math.abs(det) < 1e-9 ? t(<><b>Determinan 0:</b> seluruh bidang dipipihkan menjadi garis. Dua titik berbeda bisa jatuh di tempat yang sama, jadi informasi hilang dan matriks ini tidak punya invers.</>, <><b>Determinant 0:</b> the whole plane is flattened into a line. Two different points can land in the same place, so information is lost and this matrix has no inverse.</>)
            : det < 0 ? t(<><b>Determinan negatif:</b> ruang terbalik seperti bayangan cermin. Luas dikali {fxt(Math.abs(det), 2)}.</>, <><b>Negative determinant:</b> space is flipped like a mirror image. Area is multiplied by {fxt(Math.abs(det), 2)}.</>)
              : Math.abs(det - 1) < 1e-9 ? t(<><b>Determinan 1:</b> bentuk bisa berubah, tapi luasnya tetap.</>, <><b>Determinant 1:</b> shapes may change, but their area stays the same.</>) : t(<>Luas setiap bentuk dikali <b>{fxt(det, 2)}</b>.</>, <>Every shape’s area is multiplied by <b>{fxt(det, 2)}</b>.</>)}</Say>
          <Chips className="mt-3">{presets.map(([l, m]) => <Btn key={l} small active={m.every((v, i) => v === T[i])} onClick={() => go(m)}>{l}</Btn>)}</Chips>
        </Side>
      </LabBody>
    </Lab>
  )
}
