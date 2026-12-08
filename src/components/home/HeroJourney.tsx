import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { MODULES, localize } from '../../data/modules'
import { modulePath, useLang, useT } from '../../lib/i18n'
import { useRaf, useVisible } from '../../lib/canvas'
import { reducedMotion } from '../../lib/format'

export const LAYER_COL: Record<string, string> = { Fondasi: '#7aa2ff', Model: '#b49cff', Aplikasi: '#47d7c3', Produksi: '#ffcf6b' }

/* Jalur berliku dari bawah (Fondasi) ke atas (Produksi): satu baris per lapisan. */
const ROWS = [470, 340, 210, 80]
const PATH = 'M180 470H495A65 65 0 0 0 495 340H105A65 65 0 0 1 105 210H495A65 65 0 0 0 495 80H180'
const POS: [number, number][] = [
  [180, 470], [400, 470],
  [450, 340], [300, 340], [150, 340],
  [150, 210], [300, 210], [450, 210],
  [400, 80], [180, 80],
]
/* Label lapisan di atas modul pertama tiap lapisan. */
const LAYER_AT = [0, 2, 5, 8]

/* Ikon kecil per modul (kotak 32×32), menggambarkan isi lab-nya. */
const GLYPH: ReactNode[] = [
  <><path d="M3 7Q16 42 29 7" /><circle cx="16" cy="24.5" r="2.6" fill="currentColor" stroke="none" /></>,
  <><path d="M11 9 4 16l7 7M21 9l7 7-7 7M18.5 6l-5 20" /></>,
  <><path d="M16 6 8 16M16 6l8 10M8 16l-4 10M8 16l4 10" /><circle cx="16" cy="6" r="2.4" /><circle cx="8" cy="16" r="2.4" /><circle cx="24" cy="16" r="2.4" fill="currentColor" /><circle cx="4" cy="26" r="2.2" fill="currentColor" /><circle cx="12" cy="26" r="2.2" /></>,
  <><path d="M6 10 16 6M6 10l10 10M6 10l10 16M6 22 16 6M6 22l10-2M6 22l10 4M16 6l10 10M16 16l10 0M16 26l10-10" opacity=".55" /><circle cx="6" cy="10" r="2.3" fill="currentColor" /><circle cx="6" cy="22" r="2.3" fill="currentColor" /><circle cx="16" cy="6" r="2.3" /><circle cx="16" cy="16" r="2.3" /><circle cx="16" cy="26" r="2.3" /><circle cx="26" cy="16" r="2.6" fill="currentColor" /></>,
  <>{[0, 1, 2, 3].flatMap(r => [0, 1, 2, 3].map(c => <rect key={`${r}${c}`} x={3 + c * 7} y={3 + r * 7} width="5.5" height="5.5" rx="1.2" fill="currentColor" stroke="none" opacity={c > r ? 0.1 : [0.9, 0.35, 0.6, 0.25][(r + c * 3) % 4]} />))}</>,
  <><path d="M17 4H6v24h9M17 4l4 4v4M17 4v4h4M9 11h6M9 15h4M9 19h3" /><circle cx="21" cy="20" r="5" /><path d="m25 24 4 4" /></>,
  <><path d="M26.5 17a10.5 10.5 0 1 1-3.4-8.2" /><path d="M24.5 3.5v5.5H19" /><circle cx="16" cy="16" r="2.6" fill="currentColor" stroke="none" /></>,
  <><rect x="3" y="5" width="5" height="22" rx="1.2" fill="currentColor" stroke="none" opacity=".85" /><rect x="11" y="5" width="18" height="5" rx="1.2" fill="currentColor" stroke="none" opacity=".85" /><rect x="11" y="13" width="18" height="14" rx="1.5" strokeDasharray="2.5 2.5" opacity=".7" /></>,
  <><rect x="2.5" y="11" width="7" height="10" rx="1.5" /><rect x="12.5" y="11" width="7" height="10" rx="1.5" /><rect x="22.5" y="11" width="7" height="10" rx="1.5" fill="currentColor" /><path d="M9.5 16h3M19.5 16h3M6 7V5h20v2" opacity=".7" /></>,
  <><rect x="11" y="3" width="10" height="7" rx="1.5" fill="currentColor" /><rect x="3" y="22" width="10" height="7" rx="1.5" /><rect x="19" y="22" width="10" height="7" rx="1.5" /><path d="M16 10v6M8 16h16M8 16v6M24 16v6" /></>,
]

const SPEED = 230 /* satuan viewBox per detik */, DWELL = 1100, END_PAUSE = 2200

export function HeroJourney({ className = '' }: { className?: string }) {
  const lang = useLang(), t = useT(), nav = useNavigate()
  const L = MODULES.map(m => localize(m, lang))
  const box = useRef<HTMLDivElement>(null), pathRef = useRef<SVGPathElement>(null)
  const trail = useRef<SVGPathElement>(null), dot = useRef<SVGGElement>(null)
  const vis = useVisible(box, '0px')
  const [auto, setAuto] = useState(0)
  const [hover, setHover] = useState<number | null>(null)
  const [still] = useState(reducedMotion)
  const geo = useRef<{ len: number; at: number[]; plan: { t0: number; t1: number; a: number; b: number; node: number }[]; total: number } | null>(null)
  const clock = useRef(0)

  /* Panjang jalur di setiap node, lalu jadwal: diam di node, bergerak ke node berikutnya. */
  useLayoutEffect(() => {
    const p = pathRef.current
    if (!p) return
    const len = p.getTotalLength(), at: number[] = []
    let s = 0
    for (const [x, y] of POS) {
      let best = s, bd = Infinity
      for (let l = s; l <= len; l += 2) { const q = p.getPointAtLength(l), d = (q.x - x) ** 2 + (q.y - y) ** 2; if (d < bd) { bd = d; best = l } }
      at.push(best); s = best
    }
    const plan: { t0: number; t1: number; a: number; b: number; node: number }[] = []
    let tt = 0
    at.forEach((l, i) => {
      plan.push({ t0: tt, t1: tt + DWELL, a: l, b: l, node: i }); tt += DWELL
      if (i < at.length - 1) { const d = (at[i + 1] - l) / SPEED * 1000; plan.push({ t0: tt, t1: tt + d, a: l, b: at[i + 1], node: i }); tt += d }
    })
    plan.push({ t0: tt, t1: tt + END_PAUSE, a: at[at.length - 1], b: at[at.length - 1], node: at.length - 1 })
    geo.current = { len, at, plan, total: tt + END_PAUSE }
    if (trail.current) trail.current.style.strokeDasharray = `${len} ${len}`
    paint(still ? len : 0, still ? -1 : 0)
  }, [still])

  function paint(l: number, opacity: number) {
    const g = geo.current, p = pathRef.current
    if (!g || !p) return
    trail.current?.setAttribute('stroke-dashoffset', String(g.len - l))
    if (dot.current) {
      if (opacity < 0) { dot.current.setAttribute('opacity', '0'); return }
      const q = p.getPointAtLength(l)
      dot.current.setAttribute('transform', `translate(${q.x} ${q.y})`)
      dot.current.setAttribute('opacity', String(opacity))
    }
  }

  useRaf(dt => {
    const g = geo.current
    if (!g) return
    clock.current = (clock.current + dt) % g.total
    const now = clock.current, seg = g.plan.find(s => now >= s.t0 && now < s.t1) ?? g.plan[g.plan.length - 1]
    const k = seg.t1 > seg.t0 ? (now - seg.t0) / (seg.t1 - seg.t0) : 0
    const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2
    const fade = now > g.total - END_PAUSE ? 1 - (now - (g.total - END_PAUSE)) / END_PAUSE : 1
    paint(seg.a + (seg.b - seg.a) * e, fade)
    if (trail.current) trail.current.style.opacity = String(0.25 + 0.75 * fade)
    setAuto(a => (a === seg.node ? a : seg.node))
  }, vis && !still)

  /* Tanpa animasi: sorot modul bergantian. */
  useEffect(() => {
    if (!still || !vis) return
    const id = setInterval(() => setAuto(a => (a + 1) % MODULES.length), 3500)
    return () => clearInterval(id)
  }, [still, vis])

  const act = hover ?? auto, m = L[act], col = LAYER_COL[m.layer]
  const go = (i: number) => nav(L[i].load ? modulePath(lang, L[i].slug) : modulePath('id', L[i].slug))

  return (
    <div ref={box} className={`flex flex-col ${className}`}>
      <svg viewBox="0 0 600 530" className="min-h-0 w-full flex-1" role="group" aria-label={t('Peta perjalanan sepuluh modul Nala', 'Journey map of the ten Nala modules')}>
        <defs>
          <linearGradient id="hj-g" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor={LAYER_COL.Fondasi} /><stop offset=".38" stopColor={LAYER_COL.Model} /><stop offset=".66" stopColor={LAYER_COL.Aplikasi} /><stop offset="1" stopColor={LAYER_COL.Produksi} />
          </linearGradient>
          <radialGradient id="hj-glow"><stop offset="0" stopColor="#fff" stopOpacity=".9" /><stop offset=".35" stopColor="#ffe6a8" stopOpacity=".55" /><stop offset="1" stopColor="#ffcf6b" stopOpacity="0" /></radialGradient>
        </defs>
        {ROWS.map(y => <line key={y} x1="20" x2="580" y1={y} y2={y} stroke="#22304a" strokeDasharray="2 7" opacity=".6" />)}
        <path ref={pathRef} d={PATH} fill="none" stroke="#2c3d5c" strokeWidth="3" strokeLinecap="round" />
        <path ref={trail} d={PATH} fill="none" stroke="url(#hj-g)" strokeWidth="3.5" strokeLinecap="round" />
        {LAYER_AT.map(i => {
          const lay = L[i], [x, y] = POS[i]
          return <text key={i} x={x} y={y - 46} textAnchor="middle" fill={LAYER_COL[lay.layer]} fontSize="13" fontWeight="600" letterSpacing="1.5" style={{ textTransform: 'uppercase' }}>{lay.layerLabel}</text>
        })}
        {POS.map(([x, y], i) => {
          const mm = L[i], c = LAYER_COL[mm.layer], on = i === act
          return (
            <g key={i} transform={`translate(${x} ${y})`} className="cursor-pointer outline-none" tabIndex={0} role="link"
              aria-label={`${t('Modul', 'Module')} ${mm.no}: ${mm.title}`}
              onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)}
              onClick={() => go(i)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(i) } }}>
              <circle r="44" fill="transparent" />
              {on && <circle r="40" fill={c} opacity=".13" />}
              <circle r="28" fill={on ? '#172236' : '#121a29'} stroke={c} strokeWidth={on ? 2.5 : 1.5} strokeOpacity={on ? 1 : 0.55} style={{ transition: 'all .3s' }} />
              <g transform="translate(-16 -16)" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" style={{ color: c, opacity: on ? 1 : 0.7, transition: 'opacity .3s' }}>{GLYPH[i]}</g>
              <circle cx="21" cy="-21" r="10" fill="#0a0e16" stroke={c} strokeOpacity=".7" />
              <text x="21" y="-17" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={c}>{mm.no}</text>
              <text y="50" textAnchor="middle" fontSize="15" fontWeight={on ? 600 : 500} fill={on ? '#e7ecf6' : '#9aa8c2'}>{mm.short}</text>
            </g>
          )
        })}
        <g ref={dot} opacity="0" pointerEvents="none">
          <circle r="16" fill="url(#hj-glow)" />
          <circle r="5" fill="#fff8e6" />
        </g>
      </svg>
      <div className="mx-auto mb-3 mt-1 w-full max-w-[460px] rounded-2xl border border-line bg-panel/80 px-4 py-3 backdrop-blur" aria-live="polite">
        <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: col }}>{t('Modul', 'Module')} {m.no} · {m.layerLabel} · {m.weeks}</p>
        <p className="mt-0.5 truncate font-display text-[17px] font-semibold text-ink">{m.title}</p>
        <p className="truncate text-[13px] text-soft">{t('Hasil akhir', 'You build')}: {m.outcome} · {m.labs} lab{lang === 'en' && m.labs !== 1 ? 's' : ''}</p>
      </div>
    </div>
  )
}
