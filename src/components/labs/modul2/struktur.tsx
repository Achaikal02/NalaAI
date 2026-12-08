import { useEffect, useRef, useState } from 'react'
import { useT } from '../../../lib/i18n'
import { useCanvas } from '../../../lib/canvas'
import { arrow, C, dot, pill, pow10, txt } from '../../../lib/draw'
import { clamp, fx, numberLang, reducedMotion } from '../../../lib/format'
import { Btn, Chips, Hint, Lab, LabBody, Legend, Readout, Readouts, Say, Side, Slider, Stage } from '../../ui/Lab'

const CURVES: [string, string, (n: number) => number][] = [
  ['O(1)', C.mint, () => 1],
  ['O(log n)', C.blue, n => Math.max(1, Math.log2(n))],
  ['O(n)', C.sun, n => n],
  ['O(n log n)', C.violet, n => n * Math.max(1, Math.log2(n))],
  ['O(n²)', C.coral, n => n * n],
]
const OPS = 1e8 // asumsi: 100 juta operasi sederhana per detik
function dur(ops: number) {
  const s = ops / OPS, en = numberLang() === 'en'
  if (s < 1e-6) return en ? 'under 1 µs' : 'kurang dari 1 µs'
  if (s < 1e-3) return fx(s * 1e6, 0) + ' µs'
  if (s < 1) return fx(s * 1e3, 1) + ' ms'
  if (s < 60) return fx(s, 1) + (en ? ' s' : ' detik')
  if (s < 3600) return fx(s / 60, 1) + (en ? ' min' : ' menit')
  if (s < 86400 * 2) return fx(s / 3600, 1) + (en ? ' hours' : ' jam')
  if (s < 86400 * 365 * 2) return fx(s / 86400, 0) + (en ? ' days' : ' hari')
  return fx(s / (86400 * 365), 0) + (en ? ' years' : ' tahun')
}
function big(x: number) {
  const en = numberLang() === 'en'
  if (x >= 1e12) return fx(x / 1e12, 1) + (en ? ' trillion' : ' triliun')
  if (x >= 1e9) return fx(x / 1e9, 1) + (en ? ' billion' : ' miliar')
  if (x >= 1e6) return fx(x / 1e6, 1) + (en ? ' million' : ' juta')
  return fx(x, 0)
}

/** Lima kurva kompleksitas di skala log. */
export function BigOLab() {
  const t = useT()
  const [ln, setLn] = useState(3)
  const n = Math.round(Math.pow(10, ln))
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    const L = 54, R = 92, T = 28, B = 40, xmax = 7, ymax = 14
    const X = (l: number) => L + (l / xmax) * (W - L - R), Y = (l: number) => T + (1 - l / ymax) * (H - T - B)
    for (let d = 0; d <= ymax; d += 2) { c.strokeStyle = C.grid; c.beginPath(); c.moveTo(L, Y(d)); c.lineTo(W - R, Y(d)); c.stroke(); txt(c, pow10(d), L - 8, Y(d), C.mute, 'right', 10.5) }
    for (let d = 1; d <= xmax; d++) txt(c, pow10(d), X(d), H - B + 15, C.mute, 'center', 10.5)
    txt(c, t('n (ukuran data)', 'n (data size)'), W - R, H - 8, C.soft, 'right', 11, 600); txt(c, t('langkah', 'steps'), L - 8, 10, C.soft, 'right', 11, 600)
    c.save(); c.beginPath(); c.rect(L, T, W - L - R, H - T - B); c.clip()
    const ends: [number, string, string][] = []
    for (const [name, col, f] of CURVES) {
      c.strokeStyle = col; c.lineWidth = 2.4; c.beginPath()
      for (let i = 0; i <= 140; i++) { const l = (i / 140) * xmax, v = Math.log10(f(Math.pow(10, l))); if (i) c.lineTo(X(l), Y(v)); else c.moveTo(X(l), Y(v)) }
      c.stroke()
      ends.push([Y(Math.min(ymax, Math.log10(f(1e7)))), col, name])
    }
    c.restore()
    ends.sort((p, q) => p[0] - q[0]); for (let i = 1; i < ends.length; i++) if (ends[i][0] - ends[i - 1][0] < 16) ends[i][0] = ends[i - 1][0] + 16
    ends.forEach(([y, col, name]) => txt(c, name, W - R + 8, clamp(y, T + 6, H - B), col, 'left', 12, 600))
    c.strokeStyle = 'rgba(231,236,246,.6)'; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(X(ln), T); c.lineTo(X(ln), H - B); c.stroke(); c.setLineDash([])
    for (const [, col, f] of CURVES) { const v = Math.log10(f(n)); if (v <= ymax) dot(c, X(ln), Y(v), 5, col) }
    pill(c, `n = ${big(n)}`, X(ln), T + 10, C.ink)
  }, [ln])
  return (
    <Lab title={t('Seberapa cepat pekerjaan tumbuh saat data membesar', 'How fast the work grows as the data grows')} desc={t('Geser n. Kedua sumbu memakai skala log, jadi setiap garis grid berarti 10 kali lipat. Waktu dihitung dengan asumsi 100 juta langkah sederhana per detik.', 'Slide n. Both axes use a log scale, so each grid line means 10 times more. Times assume 100 million simple steps per second.')}>
      <LabBody>
        <Stage canvasRef={ref} h={350} />
        <Side>
          <Slider label={t('Ukuran data n', 'Data size n')} value={ln} min={1} max={7} step={0.05} onChange={setLn} display={big(n)} />
          <Chips className="mb-3">{[[1, '10'], [3, fx(1000, 0)], [6, t('1 juta', '1 million')]].map(([v, l]) => <Btn key={l} small active={Math.abs(ln - (v as number)) < 0.01} onClick={() => setLn(v as number)}>n = {l}</Btn>)}</Chips>
          <div className="grid gap-1.5">
            {CURVES.map(([name, col, f]) => (
              <div key={name} className="grid grid-cols-[84px_minmax(0,1fr)_auto] items-center gap-2 rounded-lg border border-line bg-[#0d1422] px-2.5 py-1.5 text-[13.5px]">
                <b style={{ color: col }} className="font-mono font-medium">{name}</b>
                <span className="truncate font-mono text-soft">{big(f(n))} {t('langkah', 'steps')}</span>
                <span className="whitespace-nowrap font-mono text-ink">{dur(f(n))}</span>
              </div>
            ))}
          </div>
          <Hint>{t('Contoh nyata O(n²): attention di Transformer membandingkan setiap token dengan semua token lain. Konteks 2× lebih panjang berarti komputasi attention 4× lebih banyak.', 'A real O(n²) example: attention in a Transformer compares every token with every other token. A context 2× longer means 4× more attention compute.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}

/* Hasil benchmark modul (timeit, elemen yang dicari di posisi terakhir). */
const BENCH: [number, number, number][] = [[1000, 3.863, 0.0348], [10000, 39.02, 0.0347], [100000, 405.6, 0.0344], [1000000, 4085.9, 0.0274]]
const KEYS = ['u-102', 'u-377', 'u-518', 'u-640', 'u-713', 'u-829', 'u-905', 'u-961', 'u-274', 'u-488', 'u-155', 'u-736']
const B = 16
const hash = (s: string) => { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) % 9973; return h }

/** Mencari di list (satu per satu) lawan set (langsung ke loker lewat hash). */
export function HashLab() {
  const t = useT()
  const [target, setTarget] = useState(KEYS[KEYS.length - 1])
  const [step, setStep] = useState(-1)
  const timer = useRef(0)
  const listIdx = KEYS.indexOf(target)
  const bucket = (k: string) => hash(k) % B
  const buckets: string[][] = Array.from({ length: B }, () => [])
  KEYS.forEach(k => buckets[bucket(k)].push(k))
  const run = () => {
    clearInterval(timer.current)
    if (reducedMotion()) { setStep(listIdx); return }
    setStep(0); let s = 0
    timer.current = window.setInterval(() => { s++; setStep(s); if (s >= listIdx) clearInterval(timer.current) }, 380)
  }
  useEffect(() => () => clearInterval(timer.current), [])
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    const pad = 16, cw = Math.min(64, (W - 2 * pad) / KEYS.length), x0 = (W - cw * KEYS.length) / 2
    txt(c, t(`list: cek satu per satu dari depan  (${step < 0 ? 0 : Math.min(step, listIdx) + 1} pengecekan)`, `list: check one by one from the front  (${step < 0 ? 0 : Math.min(step, listIdx) + 1} checks)`), pad, 16, C.soft, 'left', 12, 600)
    KEYS.forEach((k, i) => {
      const cur = i === Math.min(step, listIdx) && step >= 0, found = cur && i === listIdx, past = step >= 0 && i < Math.min(step, listIdx)
      c.fillStyle = found ? 'rgba(71,215,195,.5)' : cur ? 'rgba(255,207,107,.45)' : past ? 'rgba(122,162,255,.18)' : 'rgba(122,162,255,.07)'
      c.fillRect(x0 + i * cw + 2, 30, cw - 4, 34)
      txt(c, k, x0 + i * cw + cw / 2, 47, found ? C.ink : C.soft, 'center', Math.min(11.5, cw / 5.2), 500, '"JetBrains Mono",monospace')
    })
    const sy = 96
    txt(c, t('set: hash(key) langsung menunjuk loker  (1 pengecekan)', 'set: hash(key) points straight to the locker  (1 check)'), pad, sy, C.soft, 'left', 12, 600)
    const bw = Math.min(48, (W - 2 * pad) / B), bx = (W - bw * B) / 2, by = H - 64, tb = bucket(target)
    const hx = W / 2, hy = sy + 40
    pill(c, `hash("${target}") % ${B} = ${tb}`, hx, hy, step >= 0 ? C.mint : C.soft)
    for (let i = 0; i < B; i++) {
      const hit = i === tb && step >= 0
      c.fillStyle = hit ? 'rgba(71,215,195,.5)' : buckets[i].length ? 'rgba(180,156,255,.2)' : 'rgba(180,156,255,.06)'
      c.fillRect(bx + i * bw + 2, by, bw - 4, 30)
      txt(c, String(i), bx + i * bw + bw / 2, by + 44, C.mute, 'center', 10)
      if (buckets[i].length) txt(c, '●'.repeat(buckets[i].length), bx + i * bw + bw / 2, by + 15, hit ? C.ink : C.violet, 'center', 9)
    }
    if (step >= 0) arrow(c, hx, hy + 12, bx + tb * bw + bw / 2, by - 4, C.mint, 2, 9)
  }, [target, step])
  const bench = useCanvas(({ ctx: c, W, H }) => {
    const L = 46, R = 12, T = 12, B2 = 28, X = (l: number) => L + ((l - 3) / 3) * (W - L - R), Y = (l: number) => T + ((4 - l) / 6) * (H - T - B2)
    for (let d = -2; d <= 4; d += 2) { c.strokeStyle = C.grid; c.beginPath(); c.moveTo(L, Y(d)); c.lineTo(W - R, Y(d)); c.stroke(); txt(c, pow10(d) + ' µs', L - 6, Y(d), C.mute, 'right', 9.5) }
    for (const [n] of BENCH) txt(c, pow10(Math.log10(n)), X(Math.log10(n)), H - B2 + 13, C.mute, 'center', 9.5)
    for (const [k, col] of [[1, C.coral], [2, C.mint]] as const) {
      c.strokeStyle = col; c.lineWidth = 2.2; c.beginPath(); BENCH.forEach((b, i) => { const p = [X(Math.log10(b[0])), Y(Math.log10(b[k]))] as const; if (i) c.lineTo(...p); else c.moveTo(...p) }); c.stroke()
      BENCH.forEach(b => dot(c, X(Math.log10(b[0])), Y(Math.log10(b[k])), 3.2, col))
    }
  })
  return (
    <Lab title={t('list lawan set: kenapa pengecekan keanggotaan bisa 100.000× lebih cepat', 'list vs set: why membership checks can be 100,000× faster')} desc={t('Pilih ID yang dicari, lalu tekan Cari. list harus membaca dari depan; set menghitung hash dari key dan langsung menuju lokernya.', 'Choose the ID to find, then press Search. A list has to read from the front; a set computes the hash of the key and goes straight to its locker.')}>
      <LabBody>
        <Stage canvasRef={ref} h={290} />
        <Side>
          <label className="mb-3 grid gap-1 text-sm text-soft">{t('ID yang dicari', 'ID to find')}
            <select value={target} onChange={e => { setTarget(e.target.value); setStep(-1) }} className="min-h-[42px] rounded-[10px] border border-line2 bg-[#0d1422] px-2.5 font-mono text-base text-ink">
              {KEYS.map(k => <option key={k}>{k}</option>)}
            </select>
          </label>
          <Chips className="mb-3"><Btn primary onClick={run}>▶ {t('Cari', 'Search')}</Btn></Chips>
          <Readouts><Readout label={t('pengecekan di list', 'checks in list')} value={listIdx + 1} /><Readout label={t('pengecekan di set', 'checks in set')} value="1" /></Readouts>
          <p className="mb-1 mt-2 text-[13px] text-mute">{t('Benchmark modul: waktu satu pencarian (µs, skala log)', 'Module benchmark: time for one lookup (µs, log scale)')}</p>
          <Legend items={[[C.coral, 'x in list'], [C.mint, 'x in set']]} />
          <div className="relative h-[130px] rounded-[10px] border border-line bg-[#0d1422]"><canvas ref={bench.ref} className="absolute inset-0 h-full w-full" /></div>
          <Hint>{t('Pada 1 juta elemen: list ±4,1 ms, set ±0,03 µs. Diukur dengan timeit di mesin uji modul; elemen yang dicari ada di posisi terakhir.', 'With 1 million elements: list ±4.1 ms, set ±0.03 µs. Measured with timeit on the module test machine; the element searched for is in the last position.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}
