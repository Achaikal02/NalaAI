import { useMemo, useRef, useState, type ReactNode } from 'react'
import { useT } from '../../../lib/i18n'
import { useCanvas, useRaf, useVisible } from '../../../lib/canvas'
import { C, arrow, pill, txt, type Ctx } from '../../../lib/draw'
import { fx, reducedMotion } from '../../../lib/format'
import { Badge, Btn, Chips, Hint, Lab, LabBody, Readout, Readouts, Say, Side, Slider, Stage } from '../../ui/Lab'

const M = '"JetBrains Mono",monospace'
const sg = (v: number, d = 2) => (v > 0 ? '+' : '') + fx(v, d)

function node(c: Ctx, x: number, y: number, r: number, label: string, val: string | null, col: string, on: boolean) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2)
  c.fillStyle = on ? 'rgba(122,162,255,.18)' : '#0d1422'; c.fill()
  c.lineWidth = on ? 2.4 : 1.4; c.strokeStyle = on ? col : C.line; c.stroke()
  txt(c, label, x, y - (val ? 8 : 0), C.soft, 'center', 11.5, 600)
  if (val) txt(c, val, x, y + 9, C.ink, 'center', 12, 500, M)
}

/* ---------------- Backprop jaringan 2–2–1 ---------------- */
const STEPS = ['Siap', 'maju: neuron 1', 'maju: neuron 2', 'maju: output', 'maju: loss', 'mundur: dL/dŷ', 'mundur: dL/dW₂', 'mundur: dL/dh', 'mundur: lewat ReLU', 'mundur: dL/dW₁']
const STEPS_EN = ['Ready', 'forward: neuron 1', 'forward: neuron 2', 'forward: output', 'forward: loss', 'backward: dL/dŷ', 'backward: dL/dW₂', 'backward: dL/dh', 'backward: through ReLU', 'backward: dL/dW₁']
const W1_0 = [[0.5, -0.5], [0.3, 0.8]], W2_0 = [1, -1]

/** Forward dan backward langkah demi langkah, persis contoh hitung manual di teks. */
export function BackpropLab() {
  const t = useT()
  const [x, setX] = useState([1, 2]), [y, setY] = useState(1), [lr, setLr] = useState(0.1)
  const [W1, setW1] = useState(W1_0), [W2, setW2] = useState(W2_0), [s, setS] = useState(0), [hist, setHist] = useState<number[]>([])
  const f = useMemo(() => {
    const z = W1.map(r => r[0] * x[0] + r[1] * x[1]), h = z.map(v => Math.max(0, v)), yh = W2[0] * h[0] + W2[1] * h[1]
    const L = 0.5 * (yh - y) ** 2, dy = yh - y, dW2 = h.map(v => dy * v), dh = W2.map(w => w * dy), dz = dh.map((v, i) => (z[i] > 0 ? v : 0))
    const dW1 = dz.map(d => x.map(xi => d * xi))
    return { z, h, yh, L, dy, dW2, dh, dz, dW1 }
  }, [W1, W2, x, y])
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    const xs = [W * 0.1, W * 0.45, W * 0.78], ys2 = [H * 0.3, H * 0.7], r = Math.min(34, W * 0.075)
    // sisi
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      const g = s >= 9 ? f.dW1[j][i] : null, x1 = xs[0] + r, y1 = ys2[i], x2 = xs[1] - r, y2 = ys2[j]
      c.strokeStyle = g !== null ? (g === 0 ? 'rgba(154,168,194,.25)' : C.coral) : 'rgba(154,168,194,.45)'; c.lineWidth = g ? 2.4 : 1.4
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke()
      const fr = i === j ? 0.3 : 0.62, lx = x1 + (x2 - x1) * fr, ly = y1 + (y2 - y1) * fr + (i === j ? (i ? 12 : -12) : 0)
      pill(c, g !== null ? `∇ ${fx(g, 2)}` : fx(W1[j][i], 2), lx, ly, g !== null ? (g === 0 ? C.mute : C.coral) : C.blue, 'center', 11)
    }
    for (let j = 0; j < 2; j++) {
      const g = s >= 6 ? f.dW2[j] : null, x1 = xs[1] + r, y1 = ys2[j], x2 = xs[2] - r, y2 = H / 2
      c.strokeStyle = g !== null ? (g === 0 ? 'rgba(154,168,194,.25)' : C.coral) : 'rgba(154,168,194,.45)'; c.lineWidth = g ? 2.4 : 1.4
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke()
      pill(c, g !== null ? `∇ ${fx(g, 2)}` : fx(W2[j], 2), (x1 + x2) / 2, (y1 + y2) / 2 + (j ? 14 : -14), g !== null ? (g === 0 ? C.mute : C.coral) : C.blue, 'center', 11)
    }
    // simpul
    x.forEach((v, i) => node(c, xs[0], ys2[i], r, `x${i + 1}`, fx(v, 1), C.blue, false))
    for (let j = 0; j < 2; j++) {
      const shown = s >= j + 1, dead = shown && f.z[j] <= 0
      node(c, xs[1], ys2[j], r, `h${j + 1}`, shown ? fx(f.h[j], 2) : null, dead ? C.coral : C.sun, s === j + 1 || s === 7 || s === 8)
      if (shown) txt(c, `z = ${fx(f.z[j], 2)}${dead ? t('  (mati)', '  (dead)') : ''}`, xs[1], ys2[j] + r + 14, dead ? C.coral : C.mute, 'center', 11, 400, M)
      if (s >= 7) txt(c, `dL/dh = ${fx(f.dh[j], 2)}`, xs[1], ys2[j] - r - 22, C.mint, 'center', 11, 500, M)
      if (s >= 8) txt(c, `dL/dz = ${fx(f.dz[j], 2)}`, xs[1], ys2[j] - r - 8, C.mint, 'center', 11, 500, M)
    }
    node(c, xs[2], H / 2, r, 'ŷ', s >= 3 ? fx(f.yh, 2) : null, C.sun, s === 3 || s === 5)
    if (s >= 5) txt(c, `dL/dŷ = ${fx(f.dy, 2)}`, xs[2], H / 2 - r - 10, C.mint, 'center', 11, 500, M)
    const lx = Math.min(W - 34, xs[2] + r + 44)
    if (s >= 4) { arrow(c, xs[2] + r + 2, H / 2, lx - 26, H / 2, C.axis, 1.6, 7); txt(c, 'L', lx, H / 2 - 9, C.soft, 'center', 11.5, 600); txt(c, fx(f.L, 3), lx, H / 2 + 8, C.ink, 'center', 12, 500, M) }
    txt(c, `target y = ${fx(y, 1)}`, xs[2], H / 2 + r + 16, C.mute, 'center', 11)
  }, [s, f, x, y, W1, W2, t])
  const say: ReactNode[] = [
    t(<>Bobot awal sama dengan contoh di teks. Tekan <b>Langkah</b> untuk forward lalu backward.</>, <>The initial weights match the example in the text. Press <b>Step</b> for the forward pass, then the backward pass.</>),
    <>z₁ = {fx(W1[0][0])}×{fx(x[0], 1)} + ({fx(W1[0][1])})×{fx(x[1], 1)} = <b>{fx(f.z[0])}</b>, h₁ = ReLU(z₁) = <b>{fx(f.h[0])}</b>{f.z[0] <= 0 && t(' — neuron ini mati untuk data ini.', ' — this neuron is dead for this input.')}</>,
    <>z₂ = {fx(W1[1][0])}×{fx(x[0], 1)} + {fx(W1[1][1])}×{fx(x[1], 1)} = <b>{fx(f.z[1])}</b>, h₂ = <b>{fx(f.h[1])}</b></>,
    <>ŷ = {fx(W2[0])}×{fx(f.h[0])} + ({fx(W2[1])})×{fx(f.h[1])} = <b>{fx(f.yh)}</b></>,
    <>L = ½(ŷ − y)² = ½({fx(f.yh)} − {fx(y, 1)})² = <b>{fx(f.L, 3)}</b></>,
    <>{t('Mulai dari ujung', 'Start at the end')}: dL/dŷ = ŷ − y = <b>{fx(f.dy)}</b></>,
    <>{t('Gradien bobot = gradien dari atas × input layer itu', 'Weight gradient = gradient from above × that layer\'s input')}: dL/dW₂ = {fx(f.dy)} × [{fx(f.h[0])}; {fx(f.h[1])}] = <b>[{fx(f.dW2[0])}; {fx(f.dW2[1])}]</b></>,
    <>{t('Teruskan ke bawah lewat bobot (transpose)', 'Pass it down through the weights (transpose)')}: dL/dh = W₂ᵀ × {fx(f.dy)} = <b>[{fx(f.dh[0])}; {fx(f.dh[1])}]</b></>,
    <>{t('Kalikan turunan ReLU (1 kalau z > 0, selain itu 0)', 'Multiply by the ReLU derivative (1 if z > 0, otherwise 0)')}: dL/dz = <b>[{fx(f.dz[0])}; {fx(f.dz[1])}]</b></>,
    <>dL/dW₁ = dL/dz × xᵀ: {t('baris 1', 'row 1')} = <b>[{fx(f.dW1[0][0])}; {fx(f.dW1[0][1])}]</b>, {t('baris 2', 'row 2')} = <b>[{fx(f.dW1[1][0])}; {fx(f.dW1[1][1])}]</b>. {t('Sekarang bobot siap di-update.', 'The weights are now ready to update.')}</>,
  ]
  const update = () => {
    setHist(hh => [...hh, f.L])
    setW1(W1.map((r, j) => r.map((w, i) => w - lr * f.dW1[j][i]))); setW2(W2.map((w, j) => w - lr * f.dW2[j])); setS(0)
  }
  return (
    <Lab title={t('Backpropagation langkah demi langkah: jaringan 2–2–1', 'Backpropagation step by step: a 2–2–1 network')} desc={t('Input x, satu hidden layer ReLU berisi 2 neuron, satu output, dan loss ½(ŷ − y)². Bias diabaikan (bernilai 0) agar ringkas. Biru = bobot, merah = gradien bobot, hijau = gradien yang mengalir mundur.', 'Input x, one ReLU hidden layer with 2 neurons, one output, and loss ½(ŷ − y)². Biases are left out (set to 0) to keep it short. Blue = weights, red = weight gradients, green = gradients flowing backward.')}>
      <LabBody>
        <Stage canvasRef={ref} h={360} />
        <Side>
          <Chips className="mb-3">
            <Btn primary onClick={() => setS(v => Math.min(9, v + 1))} disabled={s >= 9}>{t('Langkah ▸', 'Step ▸')}</Btn>
            <Btn onClick={() => setS(v => Math.max(0, v - 1))} disabled={s === 0}>◂</Btn>
            <Btn onClick={update} disabled={s < 9}>{t('Update bobot', 'Update weights')}</Btn>
          </Chips>
          <div className="mb-3 font-mono text-[13px] text-mute">{s}/9 · {t(STEPS[s], STEPS_EN[s])}</div>
          <Say className="mb-3.5">{say[s]}</Say>
          <Slider label="x₁" value={x[0]} min={-2} max={2} step={0.5} onChange={v => { setX([v, x[1]]); setS(0) }} display={fx(x[0], 1)} />
          <Slider label="x₂" value={x[1]} min={-2} max={2} step={0.5} onChange={v => { setX([x[0], v]); setS(0) }} display={fx(x[1], 1)} />
          <Slider label={t('Target y', 'Target y')} value={y} min={-2} max={3} step={0.5} onChange={v => { setY(v); setS(0) }} display={fx(y, 1)} />
          <Slider label="Learning rate" value={lr} min={0.01} max={0.3} step={0.01} onChange={setLr} display={fx(lr, 2)} />
          <Readouts>
            <Readout label={t('update ke-', 'updates')} value={hist.length} sub={hist.length ? `loss: ${[...hist, f.L].slice(-4).map(v => fx(v, 2)).join(' → ')}` : t('belum ada', 'none yet')} />
            <Readout label={t('bobot x₂ → h₂', 'weight x₂ → h₂')} value={fx(W1[1][1], 3)} sub={hist.length === 1 && lr === 0.1 ? <Badge>{t('cek latihan 1: 0,22', 'check exercise 1: 0.22')}</Badge> : undefined} />
          </Readouts>
          <Chips><Btn small onClick={() => { setW1(W1_0); setW2(W2_0); setHist([]); setS(0); setX([1, 2]); setY(1) }}>{t('Kembali ke contoh', 'Back to the example')}</Btn></Chips>
          <Hint>{t('Angka default sama persis dengan hasil PyTorch di teks: dL/dW₂ = [0; −5,51] dan dL/dW₁ = [[0, 0], [2,9; 5,8]].', 'The default numbers exactly match the PyTorch result in the text: dL/dW₂ = [0, −5.51] and dL/dW₁ = [[0, 0], [2.9, 5.8]].')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}

/* ---------------- Computational graph & autograd ---------------- */
type N = { id: string; op: string; col: number; row: number; kids: string[] }
const NODES: N[] = [
  { id: 'a', op: 'a', col: 0, row: 0.2, kids: [] }, { id: 'b', op: 'b', col: 0, row: 1.8, kids: [] },
  { id: 'n1', op: 'a*b', col: 1, row: 0.55, kids: ['a', 'b'] }, { id: 'n2', op: 'a**2', col: 1, row: -0.35, kids: ['a'] },
  { id: 'n3', op: '+', col: 2, row: 0.1, kids: ['n1', 'n2'] }, { id: 'n4', op: 'tanh', col: 3, row: 0.1, kids: ['n3'] },
  { id: 'n5', op: '*', col: 4, row: 0.85, kids: ['n4', 'b'] }, { id: 'n6', op: '+', col: 5, row: 0.5, kids: ['n5', 'a'] },
  { id: 'L', op: 'relu', col: 6, row: 0.5, kids: ['n6'] },
]
const BACK = ['L', 'n6', 'n5', 'n4', 'n3', 'n2', 'n1']

function runGraph(a: number, b: number, k: number) {
  const v: Record<string, number> = { a, b }
  v.n1 = a * b; v.n2 = a * a; v.n3 = v.n1 + v.n2; v.n4 = Math.tanh(v.n3); v.n5 = v.n4 * b; v.n6 = v.n5 + a; v.L = Math.max(0, v.n6)
  const g: Record<string, number> = {}, got = new Set<string>(), log: string[] = []
  const add = (id: string, d: number, why: string) => { g[id] = (g[id] ?? 0) + d; got.add(id); log.push(`${id}.grad += ${why} = ${sg(d, 4)}`) }
  for (let i = 0; i < k; i++) {
    const id = BACK[i]
    if (id === 'L') { g.L = 1; got.add('L') }
    const o = g[id] ?? 0; log.length = 0
    if (id === 'L') add('n6', (v.n6 > 0 ? 1 : 0) * o, `(n6 > 0) × ${fx(o, 3)}`)
    if (id === 'n6') { add('n5', o, `1 × ${fx(o, 3)}`); add('a', o, `1 × ${fx(o, 3)}`) }
    if (id === 'n5') { add('n4', b * o, `b × ${fx(o, 3)}`); add('b', v.n4 * o, `n4 × ${fx(o, 3)}`) }
    if (id === 'n4') add('n3', (1 - v.n4 ** 2) * o, `(1 − tanh²) × ${fx(o, 3)}`)
    if (id === 'n3') { add('n1', o, `1 × ${fx(o, 3)}`); add('n2', o, `1 × ${fx(o, 3)}`) }
    if (id === 'n2') add('a', 2 * a * o, `2a × ${fx(o, 3)}`)
    if (id === 'n1') { add('a', b * o, `b × ${fx(o, 3)}`); add('b', a * o, `a × ${fx(o, 3)}`) }
  }
  return { v, g, got, log }
}

/** L = relu(tanh(a·b + a²)·b + a): forward membangun graph, backward berjalan dalam urutan topologis terbalik. */
export function GraphLab() {
  const t = useT()
  const [a, setA] = useState(2), [b, setB] = useState(-3), [s, setS] = useState(0), [playing, setPlaying] = useState(false)
  const nf = NODES.length, total = nf + BACK.length
  const R = runGraph(a, b, Math.max(0, s - nf))
  const cur = s > nf ? BACK[s - nf - 1] : s > 0 ? NODES[s - 1].id : null
  const box = useRef<HTMLDivElement>(null), vis = useVisible(box), last = useRef(0)
  useRaf((_, tm) => { if (tm - last.current < 700) return; last.current = tm; setS(v => { if (v >= total) { setPlaying(false); return v } return v + 1 }) }, playing && vis)
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    const cw = (W - 16) / 7, bw = Math.min(92, cw - 6), bh = 50, P = (n: N) => [8 + cw * n.col + cw / 2, 40 + ((n.row + 0.5) / 2.6) * (H - 90)]
    const pos = Object.fromEntries(NODES.map(n => [n.id, P(n)]))
    NODES.forEach(n => n.kids.forEach(k => {
      const [x1, y1] = pos[k], [x2, y2] = pos[n.id], back = s > nf && cur === n.id
      c.strokeStyle = back ? C.mint : 'rgba(154,168,194,.35)'; c.lineWidth = back ? 2.6 : 1.3
      c.beginPath(); c.moveTo(x1 + bw / 2, y1); c.bezierCurveTo((x1 + x2) / 2, y1, (x1 + x2) / 2, y2, x2 - bw / 2, y2); c.stroke()
    }))
    NODES.forEach((n, i) => {
      const [x, y] = pos[n.id], fwd = s > i, isCur = cur === n.id, hasG = R.got.has(n.id)
      c.fillStyle = isCur ? 'rgba(122,162,255,.22)' : '#0d1422'; c.strokeStyle = isCur ? (s > nf ? C.mint : C.sun) : hasG ? 'rgba(71,215,195,.55)' : C.line; c.lineWidth = isCur ? 2.4 : 1.3
      c.beginPath(); c.roundRect(x - bw / 2, y - bh / 2, bw, bh, 9); c.fill(); c.stroke()
      txt(c, n.op, x, y - 14, C.soft, 'center', bw < 60 ? 10 : 11.5, 600, M)
      if (fwd) txt(c, fx(R.v[n.id], bw < 60 ? 2 : 3), x, y + 1, C.ink, 'center', bw < 60 ? 10.5 : 12, 500, M)
      if (hasG) txt(c, `∇${fx(R.g[n.id], bw < 60 ? 2 : 3)}`, x, y + 16, C.mint, 'center', bw < 60 ? 10 : 11, 500, M)
    })
    txt(c, s === 0 ? t('Tekan Langkah: forward membangun graph dari kiri ke kanan', 'Press Step: the forward pass builds the graph from left to right') : s <= nf ? `forward ${s}/${nf}` : t(`backward ${s - nf}/${BACK.length} · topological order terbalik`, `backward ${s - nf}/${BACK.length} · reversed topological order`), 10, 16, C.soft, 'left', 12, 600)
    txt(c, t('data (putih) · gradien ∇ (hijau)', 'data (white) · gradient ∇ (green)'), W - 10, H - 10, C.mute, 'right', 11)
  }, [s, a, b, t])
  const done = s === total
  return (
    <Lab title={t('Autograd dari dalam: computational graph dan backward()', 'Autograd from the inside: the computational graph and backward()')} desc={t('Setiap operasi membuat node yang mengingat input-nya. backward() mulai dari L dengan grad = 1, lalu setiap node menjalankan _backward-nya: turunan lokal × gradien dari atas, ditambahkan (+=) ke input-nya.', 'Every operation creates a node that remembers its inputs. backward() starts at L with grad = 1, then each node runs its _backward: local derivative × gradient from above, added (+=) to its inputs.')}>
      <div ref={box}><LabBody>
        <Stage canvasRef={ref} h={330} />
        <Side>
          <Chips className="mb-3">
            <Btn primary onClick={() => setS(v => Math.min(total, v + 1))} disabled={done}>{t('Langkah ▸', 'Step ▸')}</Btn>
            <Btn onClick={() => { if (reducedMotion()) { setS(total); return } if (done) setS(0); setPlaying(p => !p) }}>{playing ? t('❚❚ Jeda', '❚❚ Pause') : t('▶ Putar', '▶ Play')}</Btn>
            <Btn onClick={() => { setS(0); setPlaying(false) }}>{t('Ulang', 'Reset')}</Btn>
          </Chips>
          <Say className="mb-3.5">
            {s === 0 ? <>{t('Ekspresi', 'Expression')}: <code>L = relu(tanh(a*b + a**2) * b + a)</code></>
              : s <= nf ? t(<>Node <b>{NODES[s - 1].op}</b> dihitung = <b>{fx(R.v[NODES[s - 1].id], 4)}</b> dan mengingat input-nya.</>, <>Node <b>{NODES[s - 1].op}</b> computed = <b>{fx(R.v[NODES[s - 1].id], 4)}</b> and it remembers its inputs.</>)
                : <><b>{cur}._backward()</b>{cur === 'L' && ' (L.grad = 1)'}<span className="mt-1 block font-mono text-[12.5px] text-mint">{R.log.map(l => <span key={l} className="block">{l}</span>)}</span>{(cur === 'n6' || cur === 'n2' || cur === 'n1') && <span className="mt-1 block text-[13px]">{t(<>Perhatikan: <b>a</b> menerima gradien dari beberapa jalur, jadi harus <b>+=</b>.</>, <>Notice: <b>a</b> receives gradients from several paths, so it must be <b>+=</b>.</>)}</span>}</>}
          </Say>
          <Slider label="a" value={a} min={-3} max={3} step={0.5} onChange={setA} display={fx(a, 1)} />
          <Slider label="b" value={b} min={-3} max={3} step={0.5} onChange={setB} display={fx(b, 1)} />
          <Readouts>
            <Readout label="dL/da" value={R.got.has('a') && done ? fx(R.g.a, 4) : '…'} />
            <Readout label="dL/db" value={R.got.has('b') && done ? fx(R.g.b, 4) : '…'} />
          </Readouts>
          {done && a === 2 && b === -3 && <Say>{t(<><Badge>cocok PyTorch</Badge> L = 4,8921, dL/da = 0,7880, dL/db = −1,3879, sama dengan output PyTorch di teks.</>, <><Badge>matches PyTorch</Badge> L = 4.8921, dL/da = 0.7880, dL/db = −1.3879, the same as the PyTorch output in the text.</>)}</Say>}
          <Hint>{t('Kalau L = 0 (n6 negatif), ReLU memutus semua gradien: coba a = −1.', 'If L = 0 (n6 negative), the ReLU cuts off every gradient: try a = −1.')}</Hint>
        </Side>
      </LabBody></div>
    </Lab>
  )
}
