import { useRef, useState } from 'react'
import { useT } from '../../../lib/i18n'
import { useCanvas } from '../../../lib/canvas'
import { C, arrow, txt } from '../../../lib/draw'
import { numberLang } from '../../../lib/format'
import { Btn, Chips, Hint, Lab, LabBody, Say, Side, Slider, Stage, Toggle } from '../../ui/Lab'

const PRESETS = {
  'mini-GPT': { d: 96, L: 3, V: 35, ctx: 64, heads: 4, tie: false },
  'GPT-2 kecil': { d: 768, L: 12, V: 50257, ctx: 1024, heads: 12, tie: true },
  'GPT-2 medium': { d: 1024, L: 24, V: 50257, ctx: 1024, heads: 16, tie: true },
  'GPT-2 XL': { d: 1600, L: 48, V: 50257, ctx: 1024, heads: 25, tie: true },
} as const
type P = { d: number; L: number; V: number; ctx: number; heads: number; tie: boolean }
const EN = () => numberLang() === 'en'
const dec = (s: string) => (EN() ? s : s.replace('.', ','))
const id = (n: number) => Math.round(n).toLocaleString(EN() ? 'en-US' : 'id-ID')
const short = (n: number) => (n >= 1e9 ? `${dec((n / 1e9).toFixed(2))} ${EN() ? 'B' : 'M'}` : n >= 1e6 ? `${dec((n / 1e6).toFixed(1))} ${EN() ? 'M' : 'jt'}` : n >= 1e3 ? `${dec((n / 1e3).toFixed(1))} ${EN() ? 'K' : 'rb'}` : String(n))
const PRESET_EN: Record<string, string> = { 'mini-GPT': 'mini-GPT', 'GPT-2 kecil': 'GPT-2 small', 'GPT-2 medium': 'GPT-2 medium', 'GPT-2 XL': 'GPT-2 XL' }

const PARTS = [
  { k: 'emb', t: 'Token + position embedding', s: (p: P) => `(T, ${p.d})`, n: (p: P) => p.V * p.d + p.ctx * p.d, why: 'Tabel lookup: ID token → vektor makna, nomor posisi → vektor posisi. Keduanya dijumlahkan.' },
  { k: 'ln1', t: 'LayerNorm 1', s: (p: P) => `(T, ${p.d})`, n: (p: P) => 2 * p.d, why: 'Menstabilkan skala setiap token sebelum attention (pre-LayerNorm).' },
  { k: 'attn', t: 'Multi-head attention (causal)', s: (p: P) => `${p.heads} head × ${p.d / p.heads | 0} dim`, n: (p: P) => 4 * p.d * p.d + 4 * p.d, why: 'Token saling bertukar informasi: Q, K, V (3d² + 3d) dan proyeksi output (d² + d).' },
  { k: 'res1', t: '+ residual', s: () => '', n: () => 0, why: 'Hasil attention DITAMBAHKAN ke input, sehingga informasi lama tidak hilang dan gradien punya jalan tol.' },
  { k: 'ln2', t: 'LayerNorm 2', s: (p: P) => `(T, ${p.d})`, n: (p: P) => 2 * p.d, why: 'Normalisasi sebelum FFN.' },
  { k: 'ffn', t: 'FFN: d → 4d → d, GELU', s: (p: P) => `(T, ${4 * p.d}) di tengah`, n: (p: P) => 8 * p.d * p.d + 5 * p.d, why: 'MLP dua layer yang memproses setiap token sendiri-sendiri. Sebagian besar parameter blok ada di sini.' },
  { k: 'res2', t: '+ residual', s: () => '', n: () => 0, why: 'Residual kedua di dalam blok.' },
  { k: 'out', t: 'LayerNorm akhir + linear ke vocab', s: (p: P) => `(T, ${p.V})`, n: (p: P) => 2 * p.d + (p.tie ? 0 : p.V * p.d + p.V), why: 'Mengubah vektor menjadi logits untuk setiap token di vocabulary. Dengan weight tying, matriksnya memakai ulang tabel token embedding.' },
] as const
const PARTS_EN: Record<string, [string, string]> = {
  emb: ['Token + position embedding', 'Lookup tables: token ID → meaning vector, position number → position vector. The two are added.'],
  ln1: ['LayerNorm 1', 'Stabilizes the scale of each token before attention (pre-LayerNorm).'],
  attn: ['Multi-head attention (causal)', 'Tokens exchange information: Q, K, V (3d² + 3d) and the output projection (d² + d).'],
  res1: ['+ residual', 'The attention result is ADDED to the input, so old information is not lost and gradients get a highway.'],
  ln2: ['LayerNorm 2', 'Normalization before the FFN.'],
  ffn: ['FFN: d → 4d → d, GELU', 'A two-layer MLP that processes each token on its own. Most of a block\'s parameters are here.'],
  res2: ['+ residual', 'The second residual inside the block.'],
  out: ['Final LayerNorm + linear to vocab', 'Turns vectors into logits for every token in the vocabulary. With weight tying, its matrix reuses the token embedding table.'],
}

export function BlockParamLab() {
  const t = useT()
  const [p, setP] = useState<P>({ ...PRESETS['GPT-2 kecil'] }), [name, setName] = useState('GPT-2 kecil'), [sel, setSel] = useState<string>('attn')
  const perBlock = 12 * p.d * p.d + 13 * p.d, blocks = p.L * perBlock, emb = p.V * p.d + p.ctx * p.d, head = 2 * p.d + (p.tie ? 0 : p.V * p.d + p.V), total = blocks + emb + head
  const geo = useRef<{ y: number; h: number; k: string }[]>([])
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    const bx = Math.max(16, W * 0.12), bw = Math.min(W - 2 * bx, 360), x0 = (W - bw) / 2, gap = 10
    const rows = PARTS.length, rh = (H - 40 - gap * (rows - 1)) / rows
    geo.current = []
    // bingkai blok yang diulang
    const yb0 = 20 + 1 * (rh + gap) - 6, yb1 = 20 + 7 * (rh + gap) - gap + 6
    c.strokeStyle = 'rgba(180,156,255,.6)'; c.setLineDash([6, 5]); c.lineWidth = 1.4; c.strokeRect(x0 - 12, yb0, bw + 24, yb1 - yb0); c.setLineDash([])
    txt(c, `× ${p.L} ${t('blok', 'blocks')}`, x0 + bw + 6, yb0 - 8, C.violet, 'right', 12, 700)
    PARTS.forEach((pt, i) => {
      const y = 20 + i * (rh + gap), on = sel === pt.k, isRes = pt.k.startsWith('res')
      geo.current.push({ y, h: rh, k: pt.k })
      c.fillStyle = on ? 'rgba(122,162,255,.22)' : isRes ? 'transparent' : '#111a2a'; c.strokeStyle = on ? C.blue : isRes ? 'rgba(71,215,195,.5)' : C.line; c.lineWidth = on ? 2 : 1.2
      c.beginPath(); c.roundRect(x0 + (isRes ? bw * 0.35 : 0), y, isRes ? bw * 0.3 : bw, rh, 8); c.fill(); c.stroke()
      txt(c, t(pt.t, PARTS_EN[pt.k][0]), x0 + bw / 2, y + rh / 2 - (isRes ? 0 : 7), isRes ? C.mint : C.ink, 'center', rh < 34 ? 11 : 12.5, 600)
      if (!isRes) txt(c, `${pt.k === 'ffn' ? t(pt.s(p), `(T, ${4 * p.d}) in the middle`) : pt.k === 'attn' ? t(pt.s(p), `${p.heads} heads × ${p.d / p.heads | 0} dim`) : pt.s(p)} · ${short(pt.n(p))} ${t('parameter', 'parameters')}`, x0 + bw / 2, y + rh / 2 + 9, C.mute, 'center', 10.5)
      if (i < rows - 1) arrow(c, x0 + bw / 2, y + rh + 1, x0 + bw / 2, y + rh + gap - 1, C.axis, 1.2, 5)
    })
    // panah residual
    for (const [from, to] of [[1, 3], [4, 6]]) {
      const ya = 20 + from * (rh + gap) - gap / 2, yb = 20 + to * (rh + gap) + rh / 2, xr = x0 - 4
      c.strokeStyle = 'rgba(71,215,195,.6)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x0 + bw / 2, ya); c.lineTo(xr, ya); c.lineTo(xr, yb); c.lineTo(x0 + bw * 0.35, yb); c.stroke()
    }
  }, [p, sel, t])
  const onPick = (ev: React.PointerEvent) => { const r = (ev.currentTarget as HTMLElement).getBoundingClientRect(), y = ev.clientY - r.top; const g = geo.current.find(q => y >= q.y && y <= q.y + q.h); if (g) setSel(g.k) }
  const part = PARTS.find(x => x.k === sel)!
  const set = (o: Partial<P>) => { setP(v => ({ ...v, ...o })); setName('') }
  const bar = [[t('blok Transformer', 'Transformer blocks'), blocks, C.violet], ['embedding', emb, C.blue], ['output', head, C.sun]] as const
  return (
    <Lab title={t('Blok Transformer dan dari mana 124 juta parameter GPT-2', 'The Transformer block and where GPT-2\'s 124 million parameters come from')} desc={t('Klik komponen di diagram untuk melihat fungsinya. Ubah ukuran model atau pilih preset: jumlah parameter dihitung dari rumus 12d² + 13d per blok, ditambah embedding.', 'Click a component in the diagram to see what it does. Change the model size or pick a preset: the parameter count comes from 12d² + 13d per block, plus embeddings.')}>
      <LabBody>
        <div className="stage relative min-h-[470px] border-b border-line lg:border-b-0 lg:border-r" onPointerDown={onPick}><canvas ref={ref} className="absolute inset-0 h-full w-full" /></div>
        <Side>
          <Chips className="mb-3.5">{Object.keys(PRESETS).map(k => <Btn key={k} small active={name === k} onClick={() => { setP({ ...PRESETS[k as keyof typeof PRESETS] }); setName(k) }}>{t(k, PRESET_EN[k])}</Btn>)}</Chips>
          <Slider label={t('Dimensi d', 'Dimension d')} value={p.d} min={64} max={2048} step={32} onChange={v => set({ d: v })} />
          <Slider label={t('Jumlah blok', 'Number of blocks')} value={p.L} min={1} max={48} step={1} onChange={v => set({ L: v })} />
          <Toggle checked={p.tie} onChange={v => set({ tie: v })}>{t('Weight tying (layer output memakai tabel embedding)', 'Weight tying (output layer reuses the embedding table)')}</Toggle>
          <div className="mb-3 rounded-[10px] border border-line bg-[#0d1422] p-3">
            <div className="text-[12.5px] text-mute">{t('total parameter', 'total parameters')}</div>
            <div className="font-mono text-[22px] font-semibold text-ink">{id(total)}</div>
            <div className="my-2 flex h-2.5 overflow-hidden rounded-full">{bar.map(([n, v, col]) => <span key={n} style={{ width: `${(v / total) * 100}%`, background: col }} />)}</div>
            {bar.map(([n, v, col]) => <div key={n} className="flex justify-between text-[12.5px]"><span style={{ color: col }}>{n}</span><span className="font-mono text-soft">{id(v)} · {dec(((v / total) * 100).toFixed(1))}%</span></div>)}
          </div>
          <Say><b>{t(part.t, PARTS_EN[part.k][0])}.</b> {t(part.why, PARTS_EN[part.k][1])}</Say>
          <Hint>{t('GPT-2 kecil: 124.439.808, sama dengan hitungan di teks. Mini-GPT tidak memakai weight tying, jadi totalnya 348.611, sama dengan output mini_gpt.py.', 'GPT-2 small: 124,439,808, the same as the count in the text. The mini-GPT does not use weight tying, so its total is 348,611, the same as the output of mini_gpt.py.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}
