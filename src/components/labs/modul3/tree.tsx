import { useMemo, useState } from 'react'
import { useT } from '../../../lib/i18n'
import { useCanvas } from '../../../lib/canvas'
import { C, dot, txt } from '../../../lib/draw'
import { fx } from '../../../lib/format'
import { rng } from '../../../lib/rng'
import { Badge, Btn, Chips, Hint, Lab, LabBody, Legend, Readout, Readouts, Say, Side, Slider, Stage } from '../../ui/Lab'

/* 10 pelanggan yang cocok dengan contoh hitung manual di teks. */
const CUST = [
  { n: 'Ani', bulanan: true, umur: 22, churn: true }, { n: 'Bayu', bulanan: true, umur: 25, churn: true },
  { n: 'Cici', bulanan: true, umur: 28, churn: true }, { n: 'Dodi', bulanan: true, umur: 35, churn: true },
  { n: 'Eka', bulanan: true, umur: 24, churn: false }, { n: 'Fajar', bulanan: false, umur: 26, churn: false },
  { n: 'Gita', bulanan: false, umur: 29, churn: false }, { n: 'Hadi', bulanan: false, umur: 41, churn: false },
  { n: 'Indah', bulanan: false, umur: 45, churn: false }, { n: 'Joko', bulanan: false, umur: 52, churn: false },
]
const gini = (g: boolean[]) => { if (!g.length) return 0; const p = g.filter(Boolean).length / g.length; return 1 - p * p - (1 - p) ** 2 }

/** Memilih split dengan Gini impurity: hitung manual, lalu biarkan pohon mencari sendiri. */
export function GiniLab() {
  const t = useT()
  const [feat, setFeat] = useState<'kontrak' | 'umur'>('kontrak'), [age, setAge] = useState(30)
  const test = (c: (typeof CUST)[number]) => (feat === 'kontrak' ? c.bulanan : c.umur < age)
  const yes = CUST.filter(test), no = CUST.filter(c => !test(c))
  const g0 = gini(CUST.map(c => c.churn)), gy = gini(yes.map(c => c.churn)), gn = gini(no.map(c => c.churn))
  const gw = (yes.length * gy + no.length * gn) / CUST.length, gain = g0 - gw
  const scan = useMemo(() => Array.from({ length: 36 }, (_, i) => { const a = 20 + i; const y = CUST.filter(c => c.umur < a), n = CUST.filter(c => c.umur >= a); return { a, gain: g0 - (y.length * gini(y.map(c => c.churn)) + n.length * gini(n.map(c => c.churn))) / 10 } }), [g0])
  const kGain = g0 - (5 * gini(CUST.filter(c => c.bulanan).map(c => c.churn)) + 5 * gini(CUST.filter(c => !c.bulanan).map(c => c.churn))) / 10
  const bestAge = scan.reduce((b, s) => (s.gain > b.gain ? s : b), scan[0])
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    const q = feat === 'kontrak' ? t('Kontrak bulanan?', 'Monthly contract?') : t(`Umur < ${age}?`, `Age < ${age}?`)
    const rx = W / 2, ry = 34
    c.fillStyle = '#172236'; c.strokeStyle = '#2c3d5c'; c.beginPath(); c.roundRect?.(rx - 90, ry - 18, 180, 36, 10); c.fill(); c.stroke()
    txt(c, q, rx, ry, C.ink, 'center', 14, 600)
    const box = (x: number, label: string, group: typeof CUST, g: number) => {
      const bw = Math.min(W * 0.44, 260), by = 110, bh = H - by - 16
      c.strokeStyle = 'rgba(154,168,194,.45)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(rx, ry + 18); c.lineTo(x, by); c.stroke()
      c.fillStyle = 'rgba(18,26,41,.9)'; c.strokeStyle = '#2c3d5c'; c.beginPath(); c.roundRect?.(x - bw / 2, by, bw, bh, 12); c.fill(); c.stroke()
      txt(c, label, x, by + 16, C.soft, 'center', 12, 600)
      const cols = 5, cell = Math.min(36, (bw - 20) / cols)
      group.forEach((cu, k) => {
        const cx = x - (cols * cell) / 2 + (k % cols) * cell + cell / 2, cy = by + 44 + Math.floor(k / cols) * (cell + 14)
        dot(c, cx, cy, cell * 0.36, cu.churn ? C.coral : C.mint); txt(c, cu.n, cx, cy + cell * 0.36 + 8, C.mute, 'center', 9.5)
      })
      const ch = group.filter(x => x.churn).length
      txt(c, t(`${group.length} pelanggan · ${ch} churn`, `${group.length} customers · ${ch} churn`), x, by + bh - 36, C.soft, 'center', 11.5)
      txt(c, `Gini = ${fx(g, 3)}`, x, by + bh - 16, g === 0 ? C.mint : C.sun, 'center', 13, 700)
    }
    box(W * 0.26, t('Ya', 'Yes'), yes, gy); box(W * 0.74, t('Tidak', 'No'), no, gn)
  }, [feat, age, t])
  const sc = useCanvas(({ ctx: c, W, H }) => {
    const L = 30, R = 8, T = 8, B = 18, X = (a: number) => L + ((a - 20) / 35) * (W - L - R), Y = (v: number) => T + (1 - v / 0.34) * (H - T - B)
    c.strokeStyle = 'rgba(71,215,195,.6)'; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(L, Y(kGain)); c.lineTo(W - R, Y(kGain)); c.stroke(); c.setLineDash([])
    txt(c, t('kontrak bulanan', 'monthly contract'), W - R, Y(kGain) - 8, C.mint, 'right', 10)
    scan.forEach(s => { c.fillStyle = s.a === age && feat === 'umur' ? C.sun : 'rgba(122,162,255,.55)'; const x = X(s.a); c.fillRect(x - 2, Y(s.gain), 4, Y(0) - Y(s.gain)) })
    for (const a of [20, 30, 40, 50]) txt(c, String(a), X(a), H - 6, C.mute, 'center', 9.5)
    txt(c, 'gain', 4, T + 4, C.mute, 'left', 9.5)
  }, [age, feat, scan, t])
  return (
    <Lab title={t('Pilih pertanyaan terbaik dengan Gini impurity', 'Pick the best question with Gini impurity')} desc={t('10 pelanggan, 4 churn (merah). Coba dua pertanyaan dari contoh hitung manual. Pohon memilih pertanyaan yang paling menurunkan Gini tertimbang.', '10 customers, 4 churn (red). Try the two questions from the worked example. The tree picks the question that lowers the weighted Gini the most.')}>
      <LabBody>
        <Stage canvasRef={ref} h={340} />
        <Side>
          <Chips className="mb-3.5"><Btn small active={feat === 'kontrak'} onClick={() => setFeat('kontrak')}>{t('Kontrak bulanan?', 'Monthly contract?')}</Btn><Btn small active={feat === 'umur'} onClick={() => setFeat('umur')}>{t('Umur kurang dari …?', 'Age less than …?')}</Btn></Chips>
          {feat === 'umur' && <Slider label={t('Batas umur', 'Age cut-off')} value={age} min={20} max={55} step={1} onChange={setAge} />}
          <Readouts>
            <Readout label={t('Gini awal', 'initial Gini')} value={fx(g0, 3)} /><Readout label={t('Gini tertimbang', 'weighted Gini')} value={fx(gw, 3)} />
            <Readout big label={t('penurunan Gini (gain)', 'Gini decrease (gain)')} value={fx(gain, 3)} />
          </Readouts>
          <p className="mb-1 text-[13px] text-mute">{t('Gain untuk setiap batas umur (batang) lawan pertanyaan kontrak (garis putus-putus)', 'Gain for each age cut-off (bars) versus the contract question (dashed line)')}</p>
          <div className="relative mb-3 h-[96px] rounded-[10px] border border-line bg-[#0d1422]"><canvas ref={sc.ref} className="absolute inset-0 h-full w-full" /></div>
          <Say>{t(<>Batas umur terbaik hanya memberi gain {fx(bestAge.gain, 3)} (umur kurang dari {bestAge.a}), sedangkan “kontrak bulanan?” memberi <b>{fx(kGain, 3)}</b>. Pohon memilih kontrak sebagai split pertama.</>, <>The best age cut-off only gives a gain of {fx(bestAge.gain, 3)} (age less than {bestAge.a}), while “monthly contract?” gives <b>{fx(kGain, 3)}</b>. The tree picks the contract as the first split.</>)}</Say>
        </Side>
      </LabBody>
    </Lab>
  )
}

/* ---------------- Pohon keputusan 2D ---------------- */
type P = { x: number; y: number; c: number }
type Node = { leaf: true; p: number } | { leaf: false; f: 'x' | 'y'; t: number; l: Node; r: Node }
function makeData(n: number, seed: number): P[] {
  const r = rng(seed), out: P[] = []
  for (let i = 0; i < n; i++) {
    const x = r(), y = r()
    const truth = (x - 0.5) ** 2 / 0.09 + (y - 0.5) ** 2 / 0.06 < 1 || (x > 0.75 && y < 0.3) ? 1 : 0
    out.push({ x, y, c: r() < 0.12 ? 1 - truth : truth })   // 12% label noise
  }
  return out
}
function build(pts: P[], depth: number, maxD: number, minLeaf: number): Node {
  const p = pts.filter(q => q.c).length / Math.max(1, pts.length)
  if (depth >= maxD || pts.length < 2 * minLeaf || p === 0 || p === 1) return { leaf: true, p }
  let best: { f: 'x' | 'y'; t: number; g: number } | null = null
  for (const f of ['x', 'y'] as const) {
    const s = [...pts].sort((a, b) => a[f] - b[f]), tot = s.filter(q => q.c).length
    let lp = 0
    for (let i = 1; i < s.length; i++) {
      lp += s[i - 1].c
      if (i < minLeaf || s.length - i < minLeaf || s[i][f] === s[i - 1][f]) continue
      const nl = i, nr = s.length - i, pl = lp / nl, pr = (tot - lp) / nr
      const g = nl * (1 - pl * pl - (1 - pl) ** 2) + nr * (1 - pr * pr - (1 - pr) ** 2)
      if (!best || g < best.g) best = { f, t: (s[i][f] + s[i - 1][f]) / 2, g }
    }
  }
  if (!best) return { leaf: true, p }
  const { f, t } = best
  return { leaf: false, f, t, l: build(pts.filter(q => q[f] < t), depth + 1, maxD, minLeaf), r: build(pts.filter(q => q[f] >= t), depth + 1, maxD, minLeaf) }
}
const pred = (n: Node, q: { x: number; y: number }): number => (n.leaf ? n.p : pred(q[n.f] < n.t ? n.l : n.r, q))
const leaves = (n: Node): number => (n.leaf ? 1 : leaves(n.l) + leaves(n.r))

/** Pohon keputusan pada data 2D: kedalaman vs overfit. */
export function TreeGrowLab() {
  const t = useT()
  const [maxD, setMaxD] = useState(3), [minLeaf, setMinLeaf] = useState(1)
  const train = useMemo(() => makeData(160, 4), []), val = useMemo(() => makeData(1500, 77), [])
  const acc = (n: Node, d: P[]) => d.filter(q => (pred(n, q) >= 0.5 ? 1 : 0) === q.c).length / d.length
  const tree = useMemo(() => build(train, 0, maxD, minLeaf), [train, maxD, minLeaf])
  const curve = useMemo(() => Array.from({ length: 12 }, (_, i) => { const tn = build(train, 0, i + 1, minLeaf); return { tr: acc(tn, train), va: acc(tn, val) } }), [train, val, minLeaf])
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    const S = Math.min(W, H) - 20, ox = (W - S) / 2, oy = (H - S) / 2
    const draw = (n: Node, x0: number, x1: number, y0: number, y1: number) => {
      if (n.leaf) { c.fillStyle = n.p >= 0.5 ? `rgba(255,123,123,${0.12 + 0.3 * n.p})` : `rgba(122,162,255,${0.12 + 0.3 * (1 - n.p)})`; c.fillRect(ox + x0 * S, oy + (1 - y1) * S, (x1 - x0) * S, (y1 - y0) * S); c.strokeStyle = 'rgba(10,14,22,.8)'; c.lineWidth = 1; c.strokeRect(ox + x0 * S, oy + (1 - y1) * S, (x1 - x0) * S, (y1 - y0) * S); return }
      if (n.f === 'x') { draw(n.l, x0, n.t, y0, y1); draw(n.r, n.t, x1, y0, y1) } else { draw(n.l, x0, x1, y0, n.t); draw(n.r, x0, x1, n.t, y1) }
    }
    draw(tree, 0, 1, 0, 1)
    train.forEach(q => { c.fillStyle = q.c ? C.coral : C.blue; c.strokeStyle = '#0a0e16'; c.lineWidth = 1; c.beginPath(); c.arc(ox + q.x * S, oy + (1 - q.y) * S, 3.6, 0, 7); c.fill(); c.stroke() })
  }, [tree])
  const ch = useCanvas(({ ctx: c, W, H }) => {
    const L = 34, R = 8, T = 8, B = 18, X = (d: number) => L + ((d - 1) / 11) * (W - L - R), Y = (v: number) => T + ((1 - v) / 0.4) * (H - T - B)
    for (const v of [0.6, 0.8, 1]) { c.strokeStyle = C.grid; c.beginPath(); c.moveTo(L, Y(v)); c.lineTo(W - R, Y(v)); c.stroke(); txt(c, fx(v * 100, 0) + '%', L - 4, Y(v), C.mute, 'right', 9.5) }
    for (const [k, col] of [['tr', C.blue], ['va', C.coral]] as const) { c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); curve.forEach((p, i) => (i ? c.lineTo(X(i + 1), Y(p[k])) : c.moveTo(X(1), Y(p[k])))); c.stroke(); dot(c, X(maxD), Y(curve[maxD - 1][k]), 4.5, col) }
    for (let d = 1; d <= 12; d += 1) txt(c, String(d), X(d), H - 6, d === maxD ? C.ink : C.mute, 'center', 9.5)
  }, [curve, maxD])
  const tr = acc(tree, train), va = acc(tree, val), bestD = curve.reduce((b, p, i) => (p.va > curve[b].va ? i : b), 0) + 1
  return (
    <Lab title={t('Pohon keputusan tumbuh: dari kotak kasar sampai menghafal', 'A decision tree grows: from rough boxes to memorization')} desc={t('160 titik latih dengan 12% label noise (titik yang warnanya salah). Setiap split adalah garis lurus vertikal atau horizontal. Naikkan kedalaman dan lihat pohon mulai membuat kotak kecil khusus untuk titik noise.', '160 training points with 12% label noise (points with the wrong color). Every split is a straight vertical or horizontal line. Raise the depth and watch the tree start drawing tiny boxes just for the noise points.')}>
      <LabBody>
        <Stage canvasRef={ref} h={380} />
        <Side>
          <Slider label="max_depth" value={maxD} min={1} max={12} step={1} onChange={setMaxD} />
          <Slider label="min_samples_leaf" value={minLeaf} min={1} max={20} step={1} onChange={setMinLeaf} />
          <Readouts>
            <Readout label={t('akurasi latih', 'training accuracy')} value={fx(tr * 100, 1) + '%'} /><Readout label={t('akurasi validasi', 'validation accuracy')} value={fx(va * 100, 1) + '%'} sub={t('1.500 titik baru', '1,500 new points')} />
            <Readout label={t('jumlah daun', 'number of leaves')} value={leaves(tree)} /><Readout label={t('kedalaman terbaik (validasi)', 'best depth (validation)')} value={bestD} />
          </Readouts>
          <Legend items={[[C.blue, t('latih', 'training')], [C.coral, t('validasi', 'validation')]]} />
          <div className="relative mb-3 h-[100px] rounded-[10px] border border-line bg-[#0d1422]"><canvas ref={ch.ref} className="absolute inset-0 h-full w-full" /></div>
          <Say>{tr - va > 0.08 ? t(<><Badge tone="bad">overfit</Badge> Akurasi latih {fx(tr * 100, 0)}% tapi validasi {fx(va * 100, 0)}%. Naikkan <b>min_samples_leaf</b> untuk melarang daun yang terlalu kecil.</>, <><Badge tone="bad">overfit</Badge> Training accuracy is {fx(tr * 100, 0)}% but validation is {fx(va * 100, 0)}%. Raise <b>min_samples_leaf</b> to forbid leaves that are too small.</>) : maxD <= 2 ? t(<><Badge tone="warn">terlalu sederhana</Badge> Beberapa garis lurus belum cukup untuk bentuk elips.</>, <><Badge tone="warn">too simple</Badge> A few straight lines are not enough for an ellipse.</>) : t(<><Badge>seimbang</Badge> Latih dan validasi berdekatan.</>, <><Badge>balanced</Badge> Training and validation are close together.</>)}</Say>
          <Hint>{t('Pohon CART dengan Gini, dibangun di browser setiap kali slider digeser.', 'A CART tree with Gini, rebuilt in the browser every time a slider moves.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}
