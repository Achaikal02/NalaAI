import { useMemo, useRef, useState } from 'react'
import { useT } from '../../../lib/i18n'
import { useCanvas, useDrag, useRaf, useVisible } from '../../../lib/canvas'
import { C, dot, pill, txt, type Ctx } from '../../../lib/draw'
import { clamp, fx, numberLang, reducedMotion } from '../../../lib/format'
import { Net, sigmoid, softmax } from '../../../lib/nn'
import { circles, moons, xor, type Pt } from '../../../lib/toydata'
import { Badge, Btn, Chips, Hint, Lab, LabBody, Legend, Readout, Readouts, Say, Side, Slider, Stage } from '../../ui/Lab'

export const CLS = [C.blue, C.coral, C.mint]
const CLS_RGB = [[122, 162, 255], [255, 123, 123], [71, 215, 195]]

/** Peta warna batas keputusan: `probs(x, y)` mengembalikan probabilitas per kelas. */
export function heat(c: Ctx, x0: number, y0: number, w: number, h: number, ext: number, probs: (x: number, y: number) => number[], res = 72) {
  const off = document.createElement('canvas'); off.width = res; off.height = res
  const o = off.getContext('2d')!, img = o.createImageData(res, res)
  for (let j = 0; j < res; j++) for (let i = 0; i < res; i++) {
    const p = probs(-ext + (2 * ext * (i + 0.5)) / res, ext - (2 * ext * (j + 0.5)) / res)
    let r = 0, g = 0, b = 0
    p.forEach((v, k) => { r += v * CLS_RGB[k][0]; g += v * CLS_RGB[k][1]; b += v * CLS_RGB[k][2] })
    const conf = Math.max(...p), a = 40 + 130 * Math.max(0, (conf - 1 / p.length) / (1 - 1 / p.length)), q = (j * res + i) * 4
    img.data[q] = r; img.data[q + 1] = g; img.data[q + 2] = b; img.data[q + 3] = a
  }
  o.putImageData(img, 0, 0)
  c.imageSmoothingEnabled = true; c.drawImage(off, x0, y0, w, h)
}

/* ---------------- Fungsi aktivasi ---------------- */
const erf = (x: number) => { const t = 1 / (1 + 0.3275911 * Math.abs(x)); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y }
const Phi = (z: number) => 0.5 * (1 + erf(z / Math.SQRT2))
const ACTS = {
  sigmoid: { f: sigmoid, d: (z: number) => sigmoid(z) * (1 - sigmoid(z)), lo: -0.2, hi: 1.2, note: 'Turunannya paling besar 0,25 (di z = 0), dan hampir nol di kedua ujung.' },
  tanh: { f: Math.tanh, d: (z: number) => 1 - Math.tanh(z) ** 2, lo: -1.2, hi: 1.2, note: 'Berpusat di nol dan turunannya sampai 1, tapi tetap jenuh di kedua ujung.' },
  relu: { f: (z: number) => Math.max(0, z), d: (z: number) => (z > 0 ? 1 : 0), lo: -1, hi: 4, note: 'Turunan tepat 1 untuk z positif, jadi gradien tidak mengecil. Untuk z negatif turunannya 0: neuron “mati” di sana.' },
  gelu: { f: (z: number) => z * Phi(z), d: (z: number) => Phi(z) + z * Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI), lo: -1, hi: 4, note: 'Versi ReLU yang halus, dipakai BERT dan GPT. Untuk z sedikit negatif masih ada gradien kecil.' },
} as const
const NOTE_EN = {
  sigmoid: 'Its derivative is at most 0.25 (at z = 0), and nearly zero at both ends.',
  tanh: 'Centered at zero with a derivative up to 1, but it still saturates at both ends.',
  relu: 'The derivative is exactly 1 for positive z, so the gradient does not shrink. For negative z the derivative is 0: the neuron is “dead” there.',
  gelu: 'A smooth version of ReLU, used by BERT and GPT. For slightly negative z there is still a small gradient.',
}
const expo = (v: number, d: number) => (numberLang() === 'en' ? v.toExponential(d) : v.toExponential(d).replace('.', ','))
type ActKey = keyof typeof ACTS

/** Fungsi aktivasi dan turunannya, plus efek perkalian turunan di banyak layer. */
export function ActivationLab() {
  const t = useT()
  const [k, setK] = useState<ActKey>('sigmoid'), [z, setZ] = useState(0), [n, setN] = useState(10)
  const A = ACTS[k], fz = A.f(z), dz = A.d(z), prod = dz ** n
  const geom = useRef({ L: 34, R: 12, W: 0 })
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    const L = 34, R = 12, half = (H - 16) / 2; geom.current = { L, R, W }
    const X = (v: number) => L + ((v + 6) / 12) * (W - L - R)
    const panel = (top: number, lo: number, hi: number, fn: (v: number) => number, col: string, label: string, ticks: number[]) => {
      const Y = (v: number) => top + 8 + ((hi - v) / (hi - lo)) * (half - 24)
      c.strokeStyle = C.grid; c.lineWidth = 1
      ticks.forEach(tk => { c.beginPath(); c.moveTo(L, Y(tk)); c.lineTo(W - R, Y(tk)); c.stroke(); txt(c, fx(tk, tk % 1 ? 2 : 0), L - 5, Y(tk), C.mute, 'right', 10) })
      c.strokeStyle = C.axis; c.beginPath(); c.moveTo(X(0), top + 6); c.lineTo(X(0), top + half - 14); c.stroke()
      c.strokeStyle = col; c.lineWidth = 2.6; c.beginPath()
      for (let i = 0; i <= 300; i++) { const v = -6 + (12 * i) / 300, y = Y(clamp(fn(v), lo, hi)); if (i) c.lineTo(X(v), y); else c.moveTo(X(v), y) }
      c.stroke(); txt(c, label, L + 6, top + 14, col, 'left', 12, 600)
      return Y
    }
    const Y1 = panel(4, A.lo, A.hi, A.f, C.sun, 'f(z)', k === 'sigmoid' ? [0, 0.5, 1] : k === 'tanh' ? [-1, 0, 1] : [0, 2, 4])
    const Y2 = panel(8 + half, -0.1, 1.1, A.d, C.mint, t('turunan f′(z)', 'derivative f′(z)'), [0, 0.25, 1])
    c.setLineDash([4, 4]); c.strokeStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.moveTo(X(z), 6); c.lineTo(X(z), H - 10); c.stroke(); c.setLineDash([])
    dot(c, X(z), Y1(clamp(fz, A.lo, A.hi)), 6, '#fff'); dot(c, X(z), Y2(dz), 6, '#fff')
    pill(c, `f′ = ${fx(dz, 3)}`, clamp(X(z), L + 50, W - R - 50), Y2(dz) - 18, C.mint)
    for (const v of [-6, -3, 0, 3, 6]) txt(c, String(v), X(v), H - 4, C.mute, 'center', 10)
  }, [k, z, t])
  useDrag(ref, p => (Math.abs(p.x - (geom.current.L + ((z + 6) / 12) * (geom.current.W - geom.current.L - geom.current.R))) < 30 ? 1 : 1), (_, p) => {
    const { L, R, W } = geom.current; setZ(Math.round(clamp(((p.x - L) / (W - L - R)) * 12 - 6, -6, 6) * 10) / 10)
  })
  return (
    <Lab title={t('Fungsi aktivasi dan turunannya', 'Activation functions and their derivatives')} desc={t('Seret di grafik untuk memilih z. Saat backpropagation, gradien dikalikan f′(z) di setiap layer, jadi turunan yang kecil membuat gradien di layer awal menyusut.', 'Drag on the chart to choose z. During backpropagation, the gradient is multiplied by f′(z) at every layer, so small derivatives make the gradient in early layers shrink.')}>
      <LabBody>
        <Stage canvasRef={ref} h={380} />
        <Side>
          <Chips className="mb-3.5">{(Object.keys(ACTS) as ActKey[]).map(a => <Btn key={a} small active={k === a} onClick={() => setK(a)}>{a === 'relu' ? 'ReLU' : a === 'gelu' ? 'GELU' : a[0].toUpperCase() + a.slice(1)}</Btn>)}</Chips>
          <Slider label="z" value={z} min={-6} max={6} step={0.1} onChange={setZ} display={fx(z, 1)} />
          <Readouts><Readout label="f(z)" value={fx(fz, 3)} /><Readout label="f′(z)" value={fx(dz, 3)} /></Readouts>
          <Slider label={t('Jumlah layer', 'Number of layers')} value={n} min={1} max={20} step={1} onChange={setN} />
          <Readouts><Readout big label={t(`gradien setelah ${n} layer ≈ f′(z)^${n}`, `gradient after ${n} layers ≈ f′(z)^${n}`)} value={prod === 0 ? '0' : prod >= 0.001 ? fx(prod, 4) : expo(prod, 1)} /></Readouts>
          <Say>{t(A.note, NOTE_EN[k])} {prod < 1e-4 && dz > 0 ? t(<><Badge tone="bad">vanishing</Badge> Setelah {n} layer, gradien tinggal {prod.toExponential(0)} dari semula.</>, <><Badge tone="bad">vanishing</Badge> After {n} layers, only {prod.toExponential(0)} of the gradient remains.</>) : dz === 0 ? t(<><Badge tone="bad">mati</Badge> Turunan 0: tidak ada gradien yang lewat.</>, <><Badge tone="bad">dead</Badge> Derivative 0: no gradient gets through.</>) : null}</Say>
          <Hint>{t('Ini penyederhanaan: di jaringan sungguhan gradien juga dikalikan bobot. Tapi pola “turunan kecil berulang kali” adalah inti vanishing gradient.', 'This is a simplification: in a real network the gradient is also multiplied by the weights. But the pattern of “small derivatives, over and over” is the core of the vanishing gradient.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}

/* ---------------- Batas keputusan: kenapa butuh hidden layer ---------------- */
const SETS = { xor: () => xor(), moons: () => moons(), circles: () => circles() } as const
type SetKey = keyof typeof SETS
const EXT = 1.6
/** MLP kecil dilatih langsung di browser. Lebar 0 = model linear. */
export function BoundaryLab() {
  const t = useT()
  const [ds, setDs] = useState<SetKey>('xor'), [hid, setHid] = useState(8), [act, setAct] = useState<'tanh' | 'relu'>('tanh')
  const [playing, setPlaying] = useState(false), [, tick] = useState(0)
  const data = useMemo(() => SETS[ds](), [ds])
  const st = useRef<{ net: Net; step: number; loss: number; acc: number; key: string } | null>(null)
  const key = `${ds}-${hid}-${act}`
  const reset = () => { st.current = { net: new Net(hid ? [2, hid, 1] : [2, 1], act, 11), step: 0, loss: NaN, acc: NaN, key }; eval_() }
  const eval_ = () => {
    const s = st.current!; let L = 0, ok = 0
    for (const p of data) { const q = sigmoid(s.net.forward([p.x, p.y]).hs.at(-1)![0]); L += -(p.c ? Math.log(q + 1e-12) : Math.log(1 - q + 1e-12)); ok += +((q > 0.5) === (p.c === 1)) }
    s.loss = L / data.length; s.acc = ok / data.length
  }
  if (!st.current || st.current.key !== key) reset()
  const train = (steps: number) => {
    const s = st.current!
    for (let k = 0; k < steps; k++) {
      s.net.zeroGrad()
      for (const p of data) { const c = s.net.forward([p.x, p.y]); const q = sigmoid(c.hs.at(-1)![0]); s.net.backward(c, [q - p.c], 1 / data.length) }
      s.net.adam(0.03); s.step++
    }
    eval_(); tick(v => v + 1)
  }
  const box = useRef<HTMLDivElement>(null), vis = useVisible(box)
  useRaf(() => { if (st.current!.step >= 1500) { setPlaying(false); return } train(6) }, playing && vis)
  const s = st.current!
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    const side = Math.min(W - 20, H - 20), x0 = (W - side) / 2, y0 = (H - side) / 2
    const P = (x: number, y: number) => [x0 + ((x + EXT) / (2 * EXT)) * side, y0 + ((EXT - y) / (2 * EXT)) * side]
    heat(c, x0, y0, side, side, EXT, (x, y) => { const q = sigmoid(s.net.forward([x, y]).hs.at(-1)![0]); return [1 - q, q] }, 60)
    c.strokeStyle = C.line; c.strokeRect(x0, y0, side, side)
    data.forEach(p => { const [px, py] = P(p.x, p.y); dot(c, px, py, 4.2, '#0a0e16'); dot(c, px, py, 3.2, CLS[p.c]) })
  }, [s.step, key])
  return (
    <Lab title={t('Kenapa butuh hidden layer: melatih MLP langsung di browser', 'Why hidden layers matter: training an MLP right in your browser')} desc={t('Titik biru dan merah adalah dua kelas, warna latar adalah prediksi model. Lebar hidden layer 0 berarti model linear (regresi logistik). Tekan Latih dan lihat jaringan “melipat” ruang input.', 'Blue and red dots are two classes; the background color is the model\'s prediction. A hidden layer width of 0 means a linear model (logistic regression). Press Train and watch the network “fold” the input space.')}>
      <div ref={box}><LabBody>
        <Stage canvasRef={ref} h={400} />
        <Side>
          <Chips className="mb-3.5">{(['xor', 'moons', 'circles'] as SetKey[]).map(d => <Btn key={d} small active={ds === d} onClick={() => { setDs(d); setPlaying(false) }}>{d === 'xor' ? 'XOR' : d === 'moons' ? t('Bulan sabit', 'Moons') : t('Lingkaran', 'Circles')}</Btn>)}</Chips>
          <Slider label={t('Neuron di hidden layer', 'Neurons in the hidden layer')} value={hid} min={0} max={16} step={1} onChange={v => { setHid(v); setPlaying(false) }} display={hid === 0 ? '0 (linear)' : hid} />
          <Chips className="mb-3.5">{(['tanh', 'relu'] as const).map(a => <Btn key={a} small active={act === a} onClick={() => { setAct(a); setPlaying(false) }}>{a === 'tanh' ? 'tanh' : 'ReLU'}</Btn>)}</Chips>
          <Chips className="mb-3">
            <Btn primary onClick={() => { if (reducedMotion()) { train(600); return } if (s.step >= 1500) reset(); setPlaying(p => !p) }}>{playing ? t('❚❚ Jeda', '❚❚ Pause') : t('▶ Latih', '▶ Train')}</Btn>
            <Btn onClick={() => train(1)}>{t('+1 langkah', '+1 step')}</Btn>
            <Btn onClick={() => { setPlaying(false); reset(); tick(v => v + 1) }}>{t('Ulang', 'Reset')}</Btn>
          </Chips>
          <Readouts>
            <Readout label={t('langkah', 'step')} value={s.step} sub={t(`${s.net.nParams} parameter`, `${s.net.nParams} parameters`)} />
            <Readout label={t('akurasi latih', 'training accuracy')} value={`${fx(s.acc * 100, 0)}%`} sub={`loss ${fx(s.loss, 3)}`} />
          </Readouts>
          <Legend items={[[C.blue, t('kelas 0', 'class 0')], [C.coral, t('kelas 1', 'class 1')]]} />
          <Say>{hid === 0 ? t(<>Model linear hanya bisa menggambar <b>satu garis lurus</b>. {ds === 'xor' ? 'Untuk XOR, paling banyak sekitar 3 dari 4 kelompok yang benar.' : 'Bentuk melengkung tidak bisa dipisahkan dengan sempurna.'}</>, <>A linear model can only draw <b>one straight line</b>. {ds === 'xor' ? 'For XOR, at most about 3 of the 4 groups come out right.' : 'Curved shapes cannot be separated perfectly.'}</>) : s.step === 0 ? t('Bobot masih acak. Tekan Latih.', 'The weights are still random. Press Train.') : s.acc > 0.97 ? t(<><Badge>terpisah</Badge> Dengan {hid} neuron {act === 'tanh' ? 'tanh' : 'ReLU'}, batasnya bisa melengkung mengikuti data.</>, <><Badge>separated</Badge> With {hid} {act === 'tanh' ? 'tanh' : 'ReLU'} neurons, the boundary can bend to follow the data.</>) : t('Jaringan sedang belajar membengkokkan batas keputusan…', 'The network is learning to bend the decision boundary…')}</Say>
          <Hint>{t('Full-batch gradient descent dengan Adam (lr 0,03) dan loss binary cross-entropy, dihitung di browser.', 'Full-batch gradient descent with Adam (lr 0.03) and binary cross-entropy loss, computed in the browser.')}</Hint>
        </Side>
      </LabBody></div>
    </Lab>
  )
}

/* ---------------- Softmax + cross-entropy ---------------- */
/** Logits → probabilitas, loss, dan gradien p − y. */
export function SoftmaxLab() {
  const t = useT()
  const [z, setZ] = useState([2, 1, 0.1]), [cls, setCls] = useState(0), [T, setT] = useState(1)
  const p = softmax(z, T), loss = -Math.log(p[cls]), g = p.map((v, k) => (v - (k === cls ? 1 : 0)) / T)
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    const cols = [{ t: 'logits z', v: z, lo: -4, hi: 4 }, { t: t('probabilitas p', 'probability p'), v: p, lo: 0, hi: 1 }, { t: t('gradien ∂L/∂z', 'gradient ∂L/∂z'), v: g, lo: -1, hi: 1 }]
    const cw = (W - 20) / 3, top = 34, bot = H - 30
    cols.forEach((col, ci) => {
      const x0 = 10 + ci * cw, Y = (v: number) => top + ((col.hi - clamp(v, col.lo, col.hi)) / (col.hi - col.lo)) * (bot - top)
      txt(c, col.t, x0 + cw / 2, 16, C.soft, 'center', 12.5, 600)
      c.strokeStyle = C.axis; c.beginPath(); c.moveTo(x0 + 8, Y(0)); c.lineTo(x0 + cw - 8, Y(0)); c.stroke()
      const bw = Math.min(34, (cw - 30) / 3)
      col.v.forEach((v, k) => {
        const x = x0 + cw / 2 + (k - 1) * (bw + 8)
        c.fillStyle = ci === 2 ? (v < 0 ? C.mint : C.coral) : k === cls ? C.sun : C.blue
        c.fillRect(x - bw / 2, Math.min(Y(0), Y(v)), bw, Math.abs(Y(v) - Y(0)) || 1)
        txt(c, fx(v, ci === 0 ? 1 : 3), x, v >= 0 ? Y(v) - 9 : Y(v) + 11, C.ink, 'center', 11, 500, '"JetBrains Mono",monospace')
        txt(c, `k${k + 1}`, x, bot + 16, k === cls ? C.sun : C.mute, 'center', 11)
      })
      if (ci < 2) txt(c, '→', x0 + cw, (top + bot) / 2, C.mute, 'center', 18)
    })
  }, [z, cls, T, t])
  return (
    <Lab title={t('Softmax dan cross-entropy', 'Softmax and cross-entropy')} desc={t('Ubah logits tiga kelas dan pilih kelas yang benar (kuning). Gradien terhadap logits selalu p − y: kelas benar didorong naik (hijau, negatif), kelas lain didorong turun (merah).', 'Change the logits of three classes and pick the correct class (yellow). The gradient with respect to the logits is always p − y: the correct class is pushed up (green, negative), the others are pushed down (red).')}>
      <LabBody>
        <Stage canvasRef={ref} h={330} />
        <Side>
          {z.map((v, k) => <Slider key={k} label={t(`logit kelas ${k + 1}`, `class ${k + 1} logit`)} value={v} min={-4} max={4} step={0.1} onChange={nv => setZ(zz => zz.map((x, i) => (i === k ? nv : x)))} display={fx(v, 1)} />)}
          <Chips className="mb-3.5"><span className="self-center text-sm text-soft">{t('Kelas benar:', 'Correct class:')}</span>{[0, 1, 2].map(k => <Btn key={k} small active={cls === k} onClick={() => setCls(k)}>{k + 1}</Btn>)}</Chips>
          <Slider label={t('Temperatur T (dipakai lagi di Modul 5–6)', 'Temperature T (used again in Modules 5–6)')} value={T} min={0.2} max={3} step={0.1} onChange={setT} display={fx(T, 1)} />
          <Readouts><Readout label={t('loss = −ln p(benar)', 'loss = −ln p(correct)')} value={fx(loss, 3)} /><Readout label={t('p(benar)', 'p(correct)')} value={fx(p[cls], 3)} /></Readouts>
          <Say>{p[cls] > 0.9 ? t('Model sudah yakin pada kelas yang benar, jadi gradiennya kecil.', 'The model is already confident in the correct class, so the gradient is small.') : t(<>Logit kelas {cls + 1} didorong naik sebesar {fx(-g[cls], 3)}, dan kelas yang paling salah diyakini (kelas {g.indexOf(Math.max(...g.filter((_, k) => k !== cls))) + 1}) didorong turun paling kuat.</>, <>Class {cls + 1}'s logit is pushed up by {fx(-g[cls], 3)}, and the most confidently wrong class (class {g.indexOf(Math.max(...g.filter((_, k) => k !== cls))) + 1}) is pushed down the hardest.</>)} {T !== 1 && t(<>T ≠ 1 mempertajam (T kecil) atau meratakan (T besar) distribusi; gradiennya ikut dibagi T.</>, <>T ≠ 1 sharpens (small T) or flattens (large T) the distribution; the gradient is divided by T too.</>)}</Say>
          <Hint>{t('Logits default [2,0; 1,0; 0,1] adalah contoh di teks: p = [0,659; 0,242; 0,099] dan gradien [−0,341; 0,242; 0,099].', 'The default logits [2.0, 1.0, 0.1] are the example in the text: p = [0.659, 0.242, 0.099] and gradient [−0.341, 0.242, 0.099].')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}
