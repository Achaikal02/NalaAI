import { useMemo, useRef, useState } from 'react'
import { useT } from '../../../lib/i18n'
import { useCanvas } from '../../../lib/canvas'
import { C, txt } from '../../../lib/draw'
import { fx } from '../../../lib/format'
import { rng } from '../../../lib/rng'
import { Badge, Btn, Chips, Hint, Lab, LabBody, Readout, Readouts, Say, Side, Slider, Stage } from '../../ui/Lab'

/* ---------------- Temperature, top-k, top-p ---------------- */
const WORDS = ['teh', 'kopi', 'air', 'jus', 'batu'], WORDS_EN = ['tea', 'coffee', 'water', 'juice', 'rocks'], LOGITS = [3, 2.5, 2, 1, -1]
function dist(T: number, k: number, p: number) {
  if (T === 0) return { probs: LOGITS.map((_, i) => (i === 0 ? 1 : 0)), base: LOGITS.map((_, i) => (i === 0 ? 1 : 0)), keep: [0] }
  const e = LOGITS.map(l => Math.exp(l / T)), z = e.reduce((a, v) => a + v, 0), base = e.map(v => v / z)
  const order = base.map((v, i) => [i, v] as const).sort((a, b) => b[1] - a[1])
  let keep = order.slice(0, k).map(o => o[0])
  if (p < 1) { const kp: number[] = []; let cum = 0; for (const [i, v] of order) { if (!keep.includes(i)) continue; kp.push(i); cum += v; if (cum >= p) break } keep = kp }
  const zz = keep.reduce((s, i) => s + base[i], 0)
  return { probs: base.map((v, i) => (keep.includes(i) ? v / zz : 0)), base, keep }
}
export function DecodingLab() {
  const t = useT()
  const [T, setT] = useState(1), [k, setK] = useState(5), [p, setP] = useState(1), [counts, setCounts] = useState<number[] | null>(null)
  const r = useRef(rng(11))
  const d = useMemo(() => dist(T, k, p), [T, k, p])
  const draw = (n: number) => {
    const c = [0, 0, 0, 0, 0]
    for (let s = 0; s < n; s++) { let u = r.current(); for (let i = 0; i < 5; i++) { u -= d.probs[i]; if (u <= 0 || i === 4) { c[i]++; break } } }
    setCounts(c)
  }
  const WD = t(WORDS, WORDS_EN)
  const ref1 = useCanvas(({ ctx: c, W, H }) => {
    const L = 50, R = 12, rowH = (H - 30) / 5
    txt(c, t('“Saya minum …”', '“I drink …”'), 12, 14, C.soft, 'left', 12.5, 600)
    WD.forEach((w, i) => {
      const y = 28 + i * rowH, bw = W - L - R, on = d.keep.includes(i)
      txt(c, w, L - 8, y + rowH / 2, on ? C.ink : C.mute, 'right', 13, 600)
      c.fillStyle = '#141c2c'; c.fillRect(L, y + 5, bw, rowH - 10)
      c.fillStyle = 'rgba(122,162,255,.28)'; c.fillRect(L, y + 5, bw * d.base[i], (rowH - 10) / 2 - 1)
      c.fillStyle = on ? (i === 0 ? C.sun : C.mint) : 'transparent'; c.fillRect(L, y + 5 + (rowH - 10) / 2, bw * d.probs[i], (rowH - 10) / 2)
      txt(c, on ? fx(d.probs[i], 2) : t('dipangkas', 'trimmed'), L + bw * Math.max(d.probs[i], d.base[i]) + 6, y + rowH / 2, on ? C.ink : C.coral, 'left', 11.5, 500)
      if (counts) txt(c, `${counts[i]}×`, W - R - 4, y + rowH / 2, C.soft, 'right', 11.5, 600)
    })
  }, [d, counts, t]).ref
  const n = d.keep.length
  return (
    <Lab title={t('Decoding: temperature, top-k, dan top-p', 'Decoding: temperature, top-k, and top-p')} desc={t('Logits lima kandidat dari teks: teh 3,0, kopi 2,5, air 2,0, jus 1,0, batu −1,0. Bar tipis biru = softmax setelah temperature; bar tebal = distribusi akhir setelah top-k dan top-p dipotong lalu dinormalisasi ulang.', 'Logits of the five candidates from the text: tea 3.0, coffee 2.5, water 2.0, juice 1.0, rocks −1.0. Thin blue bar = softmax after temperature; thick bar = the final distribution after top-k and top-p trimming and renormalization.')}>
      <LabBody>
        <Stage canvasRef={ref1} h={330} />
        <Side>
          <Slider label="Temperature" value={T} min={0} max={2} step={0.1} onChange={v => { setT(v); setCounts(null) }} display={T === 0 ? '0 (greedy)' : fx(T, 1)} />
          <Slider label="Top-k" value={k} min={1} max={5} step={1} onChange={v => { setK(v); setCounts(null) }} display={k === 5 ? t('5 (mati)', '5 (off)') : k} />
          <Slider label="Top-p" value={p} min={0.5} max={1} step={0.05} onChange={v => { setP(v); setCounts(null) }} display={p === 1 ? t('1 (mati)', '1 (off)') : fx(p, 2)} />
          <Chips className="mb-3"><Btn primary onClick={() => draw(1)}>{t('Ambil 1 sampel', 'Draw 1 sample')}</Btn><Btn onClick={() => draw(100)}>{t('Ambil 100 sampel', 'Draw 100 samples')}</Btn></Chips>
          <Readouts>
            <Readout label={t('kandidat tersisa', 'candidates left')} value={n} />
            <Readout label={t('p(batu)', 'p(rocks)')} value={fx(d.probs[4], 3)} sub={counts && counts.reduce((a, v) => a + v, 0) === 1 ? `${t('terpilih', 'picked')}: ${WD[counts.indexOf(1)]}` : undefined} />
          </Readouts>
          <Say>{T === 0 ? t(<>Greedy: selalu “teh”. Deterministik, cocok untuk ekstraksi data dan JSON.</>, <>Greedy: always “tea”. Deterministic, good for data extraction and JSON.</>) : T < 0.8 ? t(<>Temperature rendah mempertajam distribusi: “teh” makin dominan.</>, <>A low temperature sharpens the distribution: “tea” dominates more.</>) : T > 1.2 && d.probs[4] > 0.02 ? t(<><Badge tone="bad">ekor tebal</Badge> Temperature tinggi meratakan distribusi, jadi pilihan aneh seperti “batu” makin sering muncul. Top-k atau top-p bisa memangkasnya.</>, <><Badge tone="bad">fat tail</Badge> A high temperature flattens the distribution, so odd choices like “rocks” show up more often. Top-k or top-p can trim them.</>) : p < 1 ? t(<>Top-p menyimpan token teratas sampai jumlah peluangnya mencapai {fx(p, 2)}, jadi jumlah kandidat menyesuaikan bentuk distribusi.</>, <>Top-p keeps the top tokens until their total probability reaches {fx(p, 2)}, so the number of candidates adapts to the shape of the distribution.</>) : t(<>Sampling biasa dari distribusi softmax.</>, <>Plain sampling from the softmax distribution.</>)}</Say>
          <Hint>{t('Cocokkan dengan teks: T = 0,5 → teh 0,66; k = 3 → 0,51 / 0,31 / 0,19; p = 0,9 → teh, kopi, air.', 'Match with the text: T = 0.5 → tea 0.66; k = 3 → 0.51 / 0.31 / 0.19; p = 0.9 → tea, coffee, water.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}
