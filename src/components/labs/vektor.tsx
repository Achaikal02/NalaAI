import { useEffect, useRef, useState } from 'react'
import { useT } from '../../lib/i18n'
import { useCanvas, useDrag } from '../../lib/canvas'
import { arrow, C, txt } from '../../lib/draw'
import { clamp, ease, fx, fxt, lerp, reducedMotion } from '../../lib/format'
import { Btn, Chips, Hint, Lab, LabBody, Readout, Readouts, Say, Side, Slider, Stage } from '../ui/Lab'

type V = { x: number; y: number }
const R = 6
const fv = (v: V) => (Number.isInteger(v.x) && Number.isInteger(v.y) ? `[${v.x}, ${v.y}]` : `[${fxt(v.x, 2)} ; ${fxt(v.y, 2)}]`)

/** Seret dua vektor: dot product, norma, sudut, cosine, dan proyeksi. */
export function VectorLab() {
  const t = useT()
  const [a, setA] = useState<V>({ x: 4, y: 1 })
  const [b, setB] = useState<V>({ x: 2, y: 3 })
  const [note, setNote] = useState<string | null>(null)
  const geo = useRef({ sc: 1, W: 0, H: 0 })
  const tw = useRef(0)

  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    const sc = Math.min(W, H) / (2 * R + 1.2), ox = W / 2, oy = H / 2
    geo.current = { sc, W, H }
    const P = (v: V) => [ox + v.x * sc, oy - v.y * sc] as const
    for (let i = -R; i <= R; i++) {
      c.strokeStyle = i === 0 ? C.axis : C.grid; c.lineWidth = 1
      c.beginPath(); c.moveTo(ox + i * sc, oy - R * sc); c.lineTo(ox + i * sc, oy + R * sc); c.stroke()
      c.beginPath(); c.moveTo(ox - R * sc, oy - i * sc); c.lineTo(ox + R * sc, oy - i * sc); c.stroke()
      if (i && i % 2 === 0) { txt(c, String(i), ox + i * sc, oy + 12, C.mute, 'center', 10.5); txt(c, String(i), ox - 8, oy - i * sc, C.mute, 'right', 10.5) }
    }
    const na = Math.hypot(a.x, a.y), nb = Math.hypot(b.x, b.y), d = a.x * b.x + a.y * b.y
    if (na > 0 && nb > 0) {
      const t = d / (na * na), [px, py] = P({ x: a.x * t, y: a.y * t }), [bx, by] = P(b)
      c.setLineDash([5, 5]); c.strokeStyle = 'rgba(255,207,107,.6)'; c.lineWidth = 1.4
      c.beginPath(); c.moveTo(bx, by); c.lineTo(px, py); c.stroke(); c.setLineDash([])
      c.strokeStyle = t >= 0 ? 'rgba(255,207,107,.85)' : 'rgba(255,123,123,.85)'; c.lineWidth = 6; c.lineCap = 'round'
      c.beginPath(); c.moveTo(ox, oy); c.lineTo(px, py); c.stroke()
      const aa = Math.atan2(a.y, a.x), ab = Math.atan2(b.y, b.x)
      let dd = ab - aa; while (dd > Math.PI) dd -= 2 * Math.PI; while (dd < -Math.PI) dd += 2 * Math.PI
      c.strokeStyle = 'rgba(231,236,246,.55)'; c.lineWidth = 1.5; c.beginPath(); c.arc(ox, oy, 30, -aa, -(aa + dd), dd > 0); c.stroke()
      const mid = aa + dd / 2; txt(c, 'θ', ox + 44 * Math.cos(mid), oy - 44 * Math.sin(mid), C.ink, 'center', 13, 600)
    }
    const [ax, ay] = P(a), [bx, by] = P(b)
    arrow(c, ox, oy, ax, ay, C.blue, 3.2, 13); arrow(c, ox, oy, bx, by, C.mint, 3.2, 13)
    for (const [x, y, col, l] of [[ax, ay, C.blue, 'a'], [bx, by, C.mint, 'b']] as const) {
      c.fillStyle = 'rgba(10,14,22,.9)'; c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); c.stroke()
      const dx = x - ox, dy = y - oy, dn = Math.hypot(dx, dy) || 1
      txt(c, l, x + (dx / dn) * 20, y + (dy / dn) * 20, col, 'center', 15, 700, 'Sora')
    }
  }, [a, b])

  useDrag(ref, p => {
    const { sc, W, H } = geo.current
    for (const [k, v] of [['b', b], ['a', a]] as const) if (Math.hypot(p.x - (W / 2 + v.x * sc), p.y - (H / 2 - v.y * sc)) < 24) return k
    return null
  }, (k, p) => {
    const { sc, W, H } = geo.current
    const v = { x: clamp(Math.round(((p.x - W / 2) / sc) * 2) / 2, -R, R), y: clamp(Math.round(((H / 2 - p.y) / sc) * 2) / 2, -R, R) }
    setNote(null); (k === 'a' ? setA : setB)(v)
  })

  function tween(na: V, nb: V, after?: string) {
    cancelAnimationFrame(tw.current); setNote(null)
    if (reducedMotion()) { setA(na); setB(nb); if (after) setNote(after); return }
    const a0 = a, b0 = b, t0 = performance.now()
    const f = (now: number) => {
      const t = ease(Math.min(1, (now - t0) / 450))
      setA({ x: lerp(a0.x, na.x, t), y: lerp(a0.y, na.y, t) }); setB({ x: lerp(b0.x, nb.x, t), y: lerp(b0.y, nb.y, t) })
      if (t < 1) tw.current = requestAnimationFrame(f); else { setA(na); setB(nb); if (after) setNote(after) }
    }
    tw.current = requestAnimationFrame(f)
  }
  useEffect(() => () => cancelAnimationFrame(tw.current), [])

  const na = Math.hypot(a.x, a.y), nb = Math.hypot(b.x, b.y), d = a.x * b.x + a.y * b.y
  const cs = na && nb ? d / (na * nb) : NaN
  const msg = !na || !nb ? t('Vektor nol tidak punya arah, jadi cosine similarity tidak terdefinisi.', 'A zero vector has no direction, so cosine similarity is undefined.')
    : cs > 0.95 ? t(<><b>Hampir searah:</b> sangat mirip.</>, <><b>Nearly the same direction:</b> very similar.</>) : cs > 0.5 ? t(<><b>Searah sebagian:</b> cukup mirip.</>, <><b>Partly aligned:</b> fairly similar.</>)
      : Math.abs(cs) <= 0.05 ? t(<><b>Tegak lurus:</b> tidak berhubungan, dot product ≈ 0.</>, <><b>Perpendicular:</b> unrelated, dot product ≈ 0.</>) : cs > 0 ? t(<><b>Sedikit searah:</b> kemiripan lemah.</>, <><b>Slightly aligned:</b> weak similarity.</>)
        : cs < -0.95 ? t(<><b>Berlawanan arah:</b> cosine mendekati −1.</>, <><b>Opposite directions:</b> cosine near −1.</>) : t(<><b>Cenderung berlawanan.</b></>, <><b>Leaning opposite.</b></>)
  const scale = (k: number) => {
    const n = { x: b.x * k, y: b.y * k }
    if (Math.abs(n.x) > R || Math.abs(n.y) > R) { setNote(t('Terlalu panjang untuk layar. Perpendek b dulu, lalu coba lagi.', 'Too long for the screen. Shorten b first, then try again.')); return }
    tween(a, n, t(`Dot product berubah dari ${fxt(d, 2)} ke ${fxt(d * k, 2)}, tapi cos θ tetap. Panjang berubah, arah tidak.`, `The dot product changed from ${fxt(d, 2)} to ${fxt(d * k, 2)}, but cos θ stayed the same. The length changed, the direction did not.`))
  }
  return (
    <Lab title={t('Seret dua vektor, amati dot product dan cosine', 'Drag two vectors, watch the dot product and cosine')}
      desc={t(<>Seret ujung panah <b className="text-blue">a</b> dan <b className="text-mint">b</b>. Lalu tekan “b × 2”: dot product berubah, tapi cosine tetap. Itulah alasan cosine dipakai untuk mengukur kemiripan.</>, <>Drag the tips of arrows <b className="text-blue">a</b> and <b className="text-mint">b</b>. Then press “b × 2”: the dot product changes, but the cosine stays the same. That is why cosine is used to measure similarity.</>)}>
      <LabBody>
        <Stage canvasRef={ref} h={380} />
        <Side>
          <Readouts>
            <Readout label="a" value={fv(a)} /><Readout label="b" value={fv(b)} />
            <Readout label="a · b" value={fxt(d, 2)} /><Readout label={t('sudut θ', 'angle θ')} value={Number.isNaN(cs) ? '–' : fx((Math.acos(clamp(cs, -1, 1)) * 180) / Math.PI, 0) + '°'} />
            <Readout label="‖a‖" value={fx(na, 2)} /><Readout label="‖b‖" value={fx(nb, 2)} />
            <Readout big label="cos θ" value={Number.isNaN(cs) ? '–' : fx(cs, 3)} />
          </Readouts>
          <Say>{note ?? <>{msg} {na > 0 && nb > 0 && t(<>Proyeksi b ke a panjangnya {fx(d / na, 2)}.</>, <>The projection of b onto a has length {fx(d / na, 2)}.</>)}</>}</Say>
          <Chips className="mt-3">
            <Btn small onClick={() => tween({ x: 4, y: 1 }, { x: 2, y: 0.5 })}>{t('Searah', 'Same direction')}</Btn>
            <Btn small onClick={() => tween({ x: 3, y: 2 }, { x: -2, y: 3 })}>{t('Tegak lurus', 'Perpendicular')}</Btn>
            <Btn small onClick={() => tween({ x: 3, y: 1 }, { x: -3, y: -1 })}>{t('Berlawanan', 'Opposite')}</Btn>
            <Btn small onClick={() => tween({ x: 5, y: 1 }, { x: 1, y: 5 })}>Andi vs Citra</Btn>
          </Chips>
          <Chips className="mt-2"><Btn small onClick={() => scale(2)}>b × 2</Btn><Btn small onClick={() => scale(0.5)}>b × ½</Btn></Chips>
          <Hint>{t('Preset “Andi vs Citra” memakai dua genre saja (aksi, romantis) supaya bisa digambar di bidang 2D. Garis kuning di atas a adalah proyeksi b ke arah a; panjangnya a·b / ‖a‖.', 'The “Andi vs Citra” preset uses only two genres (action, romance) so it can be drawn in 2D. The yellow line along a is the projection of b onto a; its length is a·b / ‖a‖.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}

const PEOPLE: [string, number[]][] = [['Andi', [5, 1, 4]], ['Budi', [4, 2, 5]], ['Citra', [1, 5, 1]]]
const cosv = (x: number[], y: number[]) => x.reduce((s, v, i) => s + v * y[i], 0) / (Math.hypot(...x) * Math.hypot(...y))

/** Mesin rekomendasi mini berbasis cosine similarity. */
export function RatingLab() {
  const t = useT()
  const [me, setMe] = useState([3, 3, 3])
  const rows = PEOPLE.map(([n, v]) => ({ n, v, cos: cosv(me, v), dot: v.reduce((s, x, i) => s + x * me[i], 0) }))
  const ranked = [...rows].sort((p, q) => q.cos - p.cos)
  const topDot = [...rows].sort((p, q) => q.dot - p.dot)[0]
  const set = (i: number, v: number) => setMe(m => m.map((x, j) => (j === i ? v : x)))
  return (
    <Lab title={t('Mesin rekomendasi mini', 'A mini recommender')} desc={t('Atur rating-mu sendiri. Batang menunjukkan cosine similarity dengan Andi, Budi, dan Citra, diurutkan dari yang paling mirip.', 'Set your own ratings. The bars show cosine similarity with Andi, Budi, and Citra, sorted from most similar.')}>
      <LabBody>
        <Side className="border-b border-line lg:border-b-0 lg:border-r">
          {t(['Aksi', 'Romantis', 'Horor'], ['Action', 'Romance', 'Horror']).map((g, i) => <Slider key={g} label={g} value={me[i]} min={1} max={5} step={1} onChange={v => set(i, v)} />)}
          <Chips><Btn small onClick={() => setMe([5, 2, 5])}>{t('Isi rating Dina', 'Use Dina’s ratings')} [5, 2, 5]</Btn><Btn small onClick={() => setMe([3, 3, 3])}>{t('Semua sama', 'All equal')} [3, 3, 3]</Btn></Chips>
        </Side>
        <Side>
          <div className="flex flex-col gap-2.5">
            {rows.map(r => {
              const rank = ranked.indexOf(r)
              return (
                <div key={r.n} className="grid grid-cols-[62px_minmax(0,1fr)_60px] items-center gap-2.5" style={{ order: rank }}>
                  <div><b className="text-[14.5px]">{r.n}</b><div className="text-[11.5px] text-mute">[{r.v.join(', ')}]</div></div>
                  <div className="h-3.5 overflow-hidden rounded-full bg-[#0d1422]">
                    <i className="block h-full rounded-full transition-all duration-300" style={{ width: `${Math.max(0, r.cos) * 100}%`, background: rank === 0 ? '#47d7c3' : '#7aa2ff' }} />
                  </div>
                  <b className="text-right font-mono text-sm font-medium">{fx(r.cos, 3)}</b>
                </div>
              )
            })}
          </div>
          <Say className="mt-3">{t(<>Kamu <b>[{me.join(', ')}]</b> paling mirip <b>{ranked[0].n}</b>{ranked[0].cos - ranked[1].cos < 0.01 && <>, tipis sekali di atas {ranked[1].n}</>}. Rekomendasikan film yang disukai {ranked[0].n} tapi belum kamu tonton. Dot product terbesar: {topDot.n} ({topDot.dot}).</>, <>You <b>[{me.join(', ')}]</b> are most like <b>{ranked[0].n}</b>{ranked[0].cos - ranked[1].cos < 0.01 && <>, only just ahead of {ranked[1].n}</>}. Recommend movies {ranked[0].n} liked that you have not seen yet. Largest dot product: {topDot.n} ({topDot.dot}).</>)}</Say>
        </Side>
      </LabBody>
    </Lab>
  )
}
