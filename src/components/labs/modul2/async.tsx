import { useMemo, useRef, useState } from 'react'
import { useT } from '../../../lib/i18n'
import { useCanvas, useRaf, useVisible } from '../../../lib/canvas'
import { C, pill, txt } from '../../../lib/draw'
import { fx, reducedMotion } from '../../../lib/format'
import { rng } from '../../../lib/rng'
import { Btn, Chips, Hint, Lab, LabBody, Legend, Readout, Readouts, Say, Side, Slider, Stage, Toggle } from '../../ui/Lab'

type Seg = { a: number; b: number; kind: 'run' | 'fail' | 'wait' | 'queue' }
type Req = { segs: Seg[]; ok: boolean; end: number }

/** Jadwal simulasi: tiap request memegang slot semaphore selama seluruh percobaan + jeda retry. */
function simulate(n: number, slots: number, pFail: number, retry: boolean, seed: number): Req[] {
  const r = rng(seed), free = Array(slots).fill(0)
  const out: Req[] = []
  for (let i = 0; i < n; i++) {
    const s = free.indexOf(Math.min(...free)), start = free[s]
    const segs: Seg[] = start > 0 ? [{ a: 0, b: start, kind: 'queue' }] : []
    let t = start, ok = false
    const tries = retry ? 4 : 1
    for (let k = 0; k < tries; k++) {
      const lat = 0.85 + 0.3 * r(), fail = r() < pFail
      segs.push({ a: t, b: t + lat, kind: fail ? 'fail' : 'run' }); t += lat
      if (!fail) { ok = true; break }
      if (k < tries - 1) { const w = 0.5 * 2 ** k; segs.push({ a: t, b: t + w, kind: 'wait' }); t += w }
    }
    free[s] = t; out.push({ segs, ok, end: t })
  }
  return out
}

/** Timeline request API: berurutan, gather, semaphore, dan retry dengan exponential backoff. */
export function AsyncLab() {
  const t = useT()
  const [n, setN] = useState(5), [mode, setMode] = useState<'seq' | 'gather' | 'sem'>('seq'), [k, setK] = useState(3)
  const [pFail, setPFail] = useState(0), [retry, setRetry] = useState(true), [seed, setSeed] = useState(7)
  const slots = mode === 'seq' ? 1 : mode === 'gather' ? n : Math.min(k, n)
  const reqs = useMemo(() => simulate(n, slots, pFail, retry, seed), [n, slots, pFail, retry, seed])
  const total = Math.max(...reqs.map(q => q.end))
  const [tm, setT] = useState(0), [playing, setPlaying] = useState(false)
  const box = useRef<HTMLDivElement>(null), vis = useVisible(box)
  const play = () => { if (reducedMotion()) { setT(total); return } setT(0); setPlaying(true) }
  useRaf(dt => setT(v => { const nv = v + dt / 1000; if (nv >= total) { setPlaying(false); return total } return nv }), playing && vis)
  const reset = () => { setPlaying(false); setT(0) }
  const sec = t('dtk', 's')
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    const L = 78, R = 16, T = 26, B = 34, span = Math.max(total, 1) * 1.04
    const X = (s: number) => L + (s / span) * (W - L - R), rh = Math.min(34, (H - T - B) / n)
    const step = span > 30 ? 10 : span > 12 ? 2 : 1
    for (let s = 0; s <= span; s += step) { c.strokeStyle = C.grid; c.beginPath(); c.moveTo(X(s), T - 6); c.lineTo(X(s), T + n * rh); c.stroke(); txt(c, `${s} ${sec}`, X(s), T + n * rh + 14, C.mute, 'center', 10.5) }
    const col = { run: C.blue, fail: C.coral, wait: C.sun, queue: 'rgba(154,168,194,.18)' }
    reqs.forEach((q, i) => {
      const y = T + i * rh
      txt(c, `request ${i + 1}`, L - 10, y + rh / 2, q.end <= tm ? (q.ok ? C.mint : C.coral) : C.soft, 'right', 11.5)
      for (const sg of q.segs) {
        if (sg.a >= tm) continue
        const b = Math.min(sg.b, tm)
        c.fillStyle = col[sg.kind]; c.globalAlpha = sg.kind === 'wait' ? 0.45 : 0.9
        c.fillRect(X(sg.a), y + 4, Math.max(1, X(b) - X(sg.a)), rh - 8); c.globalAlpha = 1
        if (sg.kind === 'fail' && sg.b <= tm) txt(c, '✕', X(sg.b) - 7, y + rh / 2, '#fff', 'center', 11, 700)
      }
      if (q.end <= tm) txt(c, q.ok ? '✓' : '!', X(q.end) + 8, y + rh / 2, q.ok ? C.mint : C.coral, 'center', 13, 700)
    })
    c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(X(tm), T - 10); c.lineTo(X(tm), T + n * rh + 2); c.stroke()
    pill(c, `${fx(tm, 1)} ${sec}`, Math.min(X(tm), W - 40), T - 14, C.ink)
  }, [reqs, tm, sec])
  const okN = reqs.filter(q => q.ok).length
  return (
    <Lab title={t('Timeline request API: berurutan, bersamaan, dan dibatasi', 'API request timeline: sequential, concurrent, and limited')} desc={t('Simulasi: setiap request butuh sekitar 1 detik (0,85–1,15) karena menunggu server. Pilih mode, tekan Putar, dan bandingkan total waktunya. Naikkan peluang gagal untuk melihat retry dengan exponential backoff.', 'Simulation: each request takes about 1 second (0.85–1.15) waiting for the server. Pick a mode, press Play, and compare the total time. Raise the failure chance to see retry with exponential backoff.')}>
      <div ref={box}><LabBody>
        <Stage canvasRef={ref} h={Math.max(320, n * 26 + 80)} />
        <Side>
          <Chips className="mb-3.5">
            <Btn small active={mode === 'seq'} onClick={() => { setMode('seq'); reset() }}>{t('Berurutan', 'Sequential')}</Btn>
            <Btn small active={mode === 'gather'} onClick={() => { setMode('gather'); reset() }}>asyncio.gather</Btn>
            <Btn small active={mode === 'sem'} onClick={() => { setMode('sem'); reset() }}>Semaphore</Btn>
          </Chips>
          <Slider label={t('Jumlah request', 'Number of requests')} value={n} min={2} max={16} step={1} onChange={v => { setN(v); reset() }} />
          {mode === 'sem' && <Slider label={t('Batas bersamaan (Semaphore)', 'Concurrency limit (Semaphore)')} value={k} min={1} max={8} step={1} onChange={v => { setK(v); reset() }} />}
          <Slider label={t('Peluang request gagal (429)', 'Request failure chance (429)')} value={pFail} min={0} max={0.6} step={0.05} onChange={v => { setPFail(v); reset() }} display={fx(pFail * 100, 0) + '%'} />
          <Toggle checked={retry} onChange={v => { setRetry(v); reset() }}>{t('Retry dengan exponential backoff (0,5 → 1 → 2 dtk)', 'Retry with exponential backoff (0.5 → 1 → 2 s)')}</Toggle>
          <Chips className="mb-3"><Btn primary onClick={play}>{playing ? t('Memutar…', 'Playing…') : t('▶ Putar', '▶ Play')}</Btn><Btn onClick={() => { setSeed(s => s + 1); reset() }}>{t('Acak ulang', 'Reshuffle')}</Btn></Chips>
          <Legend items={[[C.blue, t('menunggu server', 'waiting for server')], [C.coral, t('gagal', 'failed')], [C.sun, t('jeda retry', 'retry delay')], ['rgba(154,168,194,.35)', t('antre slot', 'queued for slot')]]} />
          <Readouts><Readout label={t('total waktu', 'total time')} value={fx(total, 1) + ' ' + sec} /><Readout label={t('berhasil', 'succeeded')} value={t(`${okN} dari ${n}`, `${okN} of ${n}`)} /></Readouts>
          <Say>{mode === 'seq' ? t(<>Satu per satu: total ≈ jumlah semua waktu tunggu. Ganti ke <b>asyncio.gather</b>.</>, <>One at a time: total ≈ the sum of all wait times. Switch to <b>asyncio.gather</b>.</>) : mode === 'gather' ? t(<>Semua dikirim sekaligus: total ≈ request paling lama. Tapi server sungguhan punya <b>rate limit</b>, jadi biasanya dibatasi dengan Semaphore.</>, <>All sent at once: total ≈ the slowest request. But real servers have a <b>rate limit</b>, so this is usually capped with a Semaphore.</>) : t(<>Hanya {Math.min(k, n)} berjalan bersamaan: sekitar {Math.ceil(n / Math.min(k, n))} gelombang. Request lain <b>antre</b> sampai ada slot kosong.</>, <>Only {Math.min(k, n)} run at once: about {Math.ceil(n / Math.min(k, n))} waves. Other requests <b>queue</b> until a slot frees up.</>)}</Say>
          <Hint>{t('Simulasi di browser, bukan panggilan API sungguhan. Logikanya sama dengan kode asyncio di bawah: slot semaphore dipegang selama seluruh percobaan dan jeda retry.', 'A browser simulation, not real API calls. The logic matches the asyncio code below: a semaphore slot is held through every attempt and retry delay.')}</Hint>
        </Side>
      </LabBody></div>
    </Lab>
  )
}
