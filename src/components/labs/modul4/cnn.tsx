import { useEffect, useRef, useState } from 'react'
import { useT } from '../../../lib/i18n'
import { useCanvas, useRaf, useVisible } from '../../../lib/canvas'
import { C, txt } from '../../../lib/draw'
import { fx, reducedMotion } from '../../../lib/format'
import { Btn, Chips, Hint, Lab, LabBody, Readout, Readouts, Say, Side, Stage, Toggle } from '../../ui/Lab'

const N = 7, K = 3, O = N - K + 1
const IMGS: Record<string, number[][]> = {
  tepi: Array.from({ length: N }, () => [0, 0, 0, 1, 1, 1, 1]),
  'angka 7': [[0, 0, 0, 0, 0, 0, 0], [0, 1, 1, 1, 1, 1, 0], [0, 0, 0, 0, 1, 0, 0], [0, 0, 0, 1, 0, 0, 0], [0, 0, 1, 0, 0, 0, 0], [0, 0, 1, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0]],
  kotak: [[0, 0, 0, 0, 0, 0, 0], [0, 1, 1, 1, 1, 1, 0], [0, 1, 0, 0, 0, 1, 0], [0, 1, 0, 0, 0, 1, 0], [0, 1, 0, 0, 0, 1, 0], [0, 1, 1, 1, 1, 1, 0], [0, 0, 0, 0, 0, 0, 0]],
}
const FILTERS: Record<string, number[][]> = {
  'tepi vertikal': [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]],
  'tepi horizontal': [[-1, -1, -1], [0, 0, 0], [1, 1, 1]],
  blur: [[1 / 9, 1 / 9, 1 / 9], [1 / 9, 1 / 9, 1 / 9], [1 / 9, 1 / 9, 1 / 9]],
  tajam: [[0, -1, 0], [-1, 5, -1], [0, -1, 0]],
}
const M = '"JetBrains Mono",monospace'
const NAME_EN: Record<string, string> = { tepi: 'edge', 'angka 7': 'digit 7', kotak: 'square', 'tepi vertikal': 'vertical edge', 'tepi horizontal': 'horizontal edge', blur: 'blur', tajam: 'sharpen' }

/** Filter 3×3 yang digeser ke seluruh gambar: setiap posisi adalah satu dot product. */
export function ConvLab() {
  const t = useT()
  const [img, setImg] = useState(IMGS.tepi.map(r => [...r])), [flt, setFlt] = useState(FILTERS['tepi vertikal']), [fname, setFname] = useState('tepi vertikal')
  const [pos, setPos] = useState(0), [playing, setPlaying] = useState(false), [relu, setRelu] = useState(false)
  const out = Array.from({ length: O }, (_, i) => Array.from({ length: O }, (_, j) => { let s = 0; for (let a = 0; a < K; a++) for (let b = 0; b < K; b++) s += img[i + a][j + b] * flt[a][b]; return relu ? Math.max(0, s) : s }))
  const pi = Math.floor(pos / O), pj = pos % O
  const box = useRef<HTMLDivElement>(null), vis = useVisible(box), last = useRef(0)
  useRaf((_, tm) => { if (tm - last.current < 420) return; last.current = tm; setPos(p => (p + 1) % (O * O)) }, playing && vis)
  const geo = useRef({ cs: 0, ix: 0, fx0: 0, ox: 0, y0: 0, fy: 0 })
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    const narrow = W < 520
    const cs = narrow ? Math.min(40, (W - 40) / N, (H - 90) / (N + O)) : Math.min(44, (W - 60) / (N + K + O + 1.2), (H - 60) / N)
    let ix: number, fx0: number, ox: number, y0: number, fy: number, oy: number
    if (narrow) {
      ix = (W - N * cs) / 2; y0 = 30; const g2 = (W - cs * (K + O)) / 3
      fx0 = g2; ox = fx0 + K * cs + g2; oy = y0 + N * cs + 44; fy = oy + (O - K) * cs / 2
    } else {
      const gap = (W - cs * (N + K + O)) / 4
      ix = gap; fx0 = ix + N * cs + gap; ox = fx0 + K * cs + gap; y0 = (H - N * cs) / 2 + 8; fy = y0 + (N - K) * cs / 2; oy = y0 + cs
    }
    geo.current = { cs, ix, fx0, ox, y0, fy }
    const mxO = Math.max(1e-9, ...out.flat().map(Math.abs))
    txt(c, t('gambar (klik piksel)', 'image (click pixels)'), ix, y0 - 12, C.soft, 'left', 11.5, 600)
    txt(c, 'filter', fx0, fy - 12, C.soft, 'left', 11.5, 600)
    txt(c, t('peta fitur', 'feature map'), ox, oy - 12, C.soft, 'left', 11.5, 600)
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const v = img[i][j]; c.fillStyle = v ? '#dfe7f7' : '#1a2438'; c.fillRect(ix + j * cs + 1, y0 + i * cs + 1, cs - 2, cs - 2); if (!v) { c.strokeStyle = '#2a3a58'; c.lineWidth = 1; c.strokeRect(ix + j * cs + 1.5, y0 + i * cs + 1.5, cs - 3, cs - 3) }
    }
    c.strokeStyle = C.sun; c.lineWidth = 2.6; c.strokeRect(ix + pj * cs, y0 + pi * cs, K * cs, K * cs)
    for (let a = 0; a < K; a++) for (let b = 0; b < K; b++) {
      const w = flt[a][b]; c.fillStyle = w > 0 ? `rgba(71,215,195,${0.15 + 0.6 * Math.min(1, Math.abs(w))})` : w < 0 ? `rgba(255,123,123,${0.15 + 0.6 * Math.min(1, Math.abs(w))})` : '#141c2c'
      c.fillRect(fx0 + b * cs + 1, fy + a * cs + 1, cs - 2, cs - 2)
      txt(c, Math.abs(w - 1 / 9) < 1e-9 ? '1/9' : fx(w, 0), fx0 + b * cs + cs / 2, fy + a * cs + cs / 2, C.ink, 'center', cs < 26 ? 9.5 : 11.5, 600, M)
    }
    for (let i = 0; i < O; i++) for (let j = 0; j < O; j++) {
      const v = out[i][j], it = Math.abs(v) / mxO
      c.fillStyle = v > 0 ? `rgba(255,207,107,${0.08 + 0.8 * it})` : v < 0 ? `rgba(122,162,255,${0.08 + 0.8 * it})` : '#141c2c'
      c.fillRect(ox + j * cs + 1, oy + i * cs + 1, cs - 2, cs - 2)
      txt(c, fx(v, Math.abs(v) < 10 && v % 1 ? 1 : 0), ox + j * cs + cs / 2, oy + i * cs + cs / 2, C.ink, 'center', cs < 26 ? 9 : 11, 500, M)
    }
    c.strokeStyle = '#fff'; c.lineWidth = 2.4; c.strokeRect(ox + pj * cs, oy + pi * cs, cs, cs)
    c.strokeStyle = 'rgba(255,207,107,.35)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(ix + (pj + K) * cs, y0 + pi * cs); c.lineTo(narrow ? ox + pj * cs + cs / 2 : ox + pj * cs, oy + pi * cs); c.stroke()
  }, [img, flt, pos, relu, t])
  useEffect(() => {
    const cv = ref.current!
    const down = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, g = geo.current
      const j = Math.floor((x - g.ix) / g.cs), i = Math.floor((y - g.y0) / g.cs)
      if (i >= 0 && i < N && j >= 0 && j < N) { setImg(m => m.map((row, a) => row.map((v, b) => (a === i && b === j ? 1 - v : v)))); return }
      const fy = g.fy, fj = Math.floor((x - g.fx0) / g.cs), fi = Math.floor((y - fy) / g.cs)
      if (fi >= 0 && fi < K && fj >= 0 && fj < K) { setFname('buatanmu'); setFlt(f => f.map((row, a) => row.map((v, b) => (a === fi && b === fj ? (Math.round(v) >= 1 ? -1 : Math.round(v) + 1) : Math.abs(v - 1 / 9) < 1e-9 ? 0 : v)))) }
    }
    cv.addEventListener('pointerdown', down)
    return () => cv.removeEventListener('pointerdown', down)
  }, [ref])
  const terms: string[] = []
  let sum = 0
  for (let a = 0; a < K; a++) for (let b = 0; b < K; b++) { const v = img[pi + a][pj + b], w = flt[a][b]; sum += v * w; if (v && w) terms.push(`${v}×${Math.abs(w - 1 / 9) < 1e-9 ? '⅑' : fx(w, 0)}`) }
  return (
    <Lab title={t('Konvolusi: filter 3×3 menyapu gambar', 'Convolution: a 3×3 filter sweeps the image')} desc={t('Setiap angka di peta fitur adalah dot product antara filter dan potongan gambar 3×3 di bawah kotak kuning. Klik piksel gambar untuk mengubahnya, atau klik sel filter untuk membuat filtermu sendiri (−1, 0, 1).', 'Each number in the feature map is the dot product of the filter and the 3×3 image patch under the yellow box. Click image pixels to change them, or click filter cells to make your own filter (−1, 0, 1).')}>
      <div ref={box}><LabBody>
        <Stage canvasRef={ref} h={340} className="max-lg:!min-h-[470px]" />
        <Side>
          <div className="mb-1.5 text-sm text-soft">{t('Gambar', 'Image')}</div>
          <Chips className="mb-3">{Object.keys(IMGS).map(k => <Btn key={k} small onClick={() => setImg(IMGS[k].map(r => [...r]))}>{t(k, NAME_EN[k])}</Btn>)}</Chips>
          <div className="mb-1.5 text-sm text-soft">Filter</div>
          <Chips className="mb-3.5">{Object.keys(FILTERS).map(k => <Btn key={k} small active={fname === k} onClick={() => { setFlt(FILTERS[k]); setFname(k) }}>{t(k, NAME_EN[k])}</Btn>)}</Chips>
          <Chips className="mb-3">
            <Btn primary onClick={() => { if (reducedMotion()) return; setPlaying(p => !p) }}>{playing ? t('❚❚ Jeda', '❚❚ Pause') : t('▶ Geser otomatis', '▶ Slide automatically')}</Btn>
            <Btn onClick={() => setPos(p => (p + 1) % (O * O))}>{t('Posisi berikut', 'Next position')}</Btn>
          </Chips>
          <Toggle checked={relu} onChange={setRelu}>{t('Lewatkan ReLU (buang nilai negatif)', 'Apply ReLU (drop negative values)')}</Toggle>
          <Readouts>
            <Readout label={t(`posisi (${pi + 1}, ${pj + 1})`, `position (${pi + 1}, ${pj + 1})`)} value={fx(relu ? Math.max(0, sum) : sum, sum % 1 ? 2 : 0)} sub={terms.length ? terms.join(' + ') : t('semua suku bernilai 0', 'every term is 0')} />
            <Readout label={t('parameter filter', 'filter parameters')} value="9 + 1 bias" sub={t('dipakai di 25 posisi', 'used at 25 positions')} />
          </Readouts>
          <Say>{fname === 'tepi vertikal' ? t('Nilai besar muncul tepat di tempat gambar berubah dari gelap ke terang (ke kanan), nol di daerah rata.', 'Large values appear exactly where the image changes from dark to bright (to the right), and zero where it is flat.') : fname === 'tepi horizontal' ? t('Filter ini mendeteksi perubahan dari atas ke bawah.', 'This filter detects changes from top to bottom.') : fname === 'blur' ? t('Setiap output adalah rata-rata 9 piksel: gambar menjadi halus.', 'Each output is the average of 9 pixels: the image gets smoother.') : fname === 'tajam' ? t('Piksel tengah diperkuat dan tetangganya dikurangi: tepi menjadi lebih tegas.', 'The center pixel is boosted and its neighbors subtracted: edges become sharper.') : t('Di CNN sungguhan, angka-angka filter ini tidak ditentukan manual, melainkan dipelajari lewat backpropagation.', 'In a real CNN, these filter values are not set by hand but learned through backpropagation.')}</Say>
          <Hint>{t('Gambar 7×7 dengan filter 3×3 tanpa padding menghasilkan peta 5×5. Dengan padding=1 (seperti di train_digits.py), ukurannya tetap 7×7.', 'A 7×7 image with a 3×3 filter and no padding gives a 5×5 map. With padding=1 (as in the digits training code), the size stays 7×7.')}</Hint>
        </Side>
      </LabBody></div>
    </Lab>
  )
}
