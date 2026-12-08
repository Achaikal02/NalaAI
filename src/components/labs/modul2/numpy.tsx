import { useRef, useState } from 'react'
import { useT } from '../../../lib/i18n'
import { useCanvas, useRaf, useVisible } from '../../../lib/canvas'
import { arrow, C, pill, txt } from '../../../lib/draw'
import { clamp, fx, numberLang, reducedMotion } from '../../../lib/format'
import { rng } from '../../../lib/rng'
import { Btn, Chips, Hint, Lab, LabBody, Readout, Readouts, Say, Side, Slider, Stage, Toggle } from '../../ui/Lab'

/* Hasil benchmark modul (mesin uji): 1 juta elemen, loop 27,0 ms vs NumPy 0,80 ms. */
const NS_LOOP = 27.0e6 / 1e6, NS_NP = 0.8e6 / 1e6

function human(ns: number) {
  const s = ns / 1e9
  if (s < 1e-3) return fx(s * 1e6, 1) + ' µs'
  if (s < 1) return fx(s * 1e3, 1) + ' ms'
  const en = numberLang() === 'en'
  if (s < 120) return fx(s, 1) + (en ? ' s' : ' detik')
  if (s < 7200) return fx(s / 60, 1) + (en ? ' min' : ' menit')
  return fx(s / 3600, 1) + (en ? ' h' : ' jam')
}

/** List Python (pointer ke objek tersebar) lawan array NumPy (berdampingan + SIMD). */
export function MemoryLab() {
  const t = useT()
  const N = 24
  const pos = useRef<{ x: number; y: number }[]>([])
  if (!pos.current.length) { const r = rng(3); pos.current = Array.from({ length: N }, () => ({ x: r(), y: r() })) }
  const st = useRef({ py: 0, np: 0, tPy: 0, tNp: 0, pause: 0 })
  const [logN, setLogN] = useState(6)
  const box = useRef<HTMLDivElement>(null), vis = useVisible(box)
  const { ref, paint } = useCanvas(({ ctx: c, W, H }) => {
    const pad = 18, cw = Math.min(26, (W - 2 * pad) / N), x0 = (W - cw * N) / 2
    const s = st.current, half = H * 0.56
    // ---- list Python
    txt(c, t('list Python: daftar alamat ke objek yang tersebar', 'Python list: a list of addresses to scattered objects'), pad, 16, C.soft, 'left', 12, 600)
    const ly = 34
    for (let i = 0; i < N; i++) {
      const on = Math.floor(s.py) === i, done = i < Math.floor(s.py)
      c.fillStyle = on ? 'rgba(255,207,107,.35)' : done ? 'rgba(122,162,255,.22)' : 'rgba(122,162,255,.08)'
      c.strokeStyle = 'rgba(122,162,255,.35)'; c.lineWidth = 1
      c.fillRect(x0 + i * cw + 1, ly, cw - 2, 18); c.strokeRect(x0 + i * cw + 1, ly, cw - 2, 18)
    }
    const objTop = ly + 34, objH = half - objTop - 14
    for (let i = 0; i < N; i++) {
      const p = pos.current[i], ox = pad + 12 + p.x * (W - 2 * pad - 24), oy = objTop + p.y * objH
      const on = Math.floor(s.py) === i
      c.fillStyle = on ? C.sun : 'rgba(180,156,255,.35)'; c.beginPath(); c.arc(ox, oy, on ? 7 : 4.5, 0, 7); c.fill()
      if (on) {
        arrow(c, x0 + i * cw + cw / 2, ly + 18, ox, oy - 8, C.sun, 1.6, 8)
        pill(c, t(['cek tipe', 'cari cara mengalikan', 'buat objek baru'], ['check type', 'look up how to multiply', 'create new object'])[Math.floor((s.py % 1) * 3)], clamp(ox, 80, W - 80), clamp(oy + 22, objTop, half - 10), C.sun)
      }
    }
    // ---- array NumPy
    c.strokeStyle = C.line; c.beginPath(); c.moveTo(pad, half); c.lineTo(W - pad, half); c.stroke()
    txt(c, t('array NumPy float64: angka berdampingan, diproses blok demi blok', 'NumPy float64 array: numbers side by side, processed block by block'), pad, half + 18, C.soft, 'left', 12, 600)
    const ay = half + 36, blk = Math.floor(s.np / 4) * 4
    for (let i = 0; i < N; i++) {
      const on = i >= blk && i < blk + 4 && s.np < N, done = i < blk || s.np >= N
      c.fillStyle = on ? 'rgba(71,215,195,.55)' : done ? 'rgba(71,215,195,.22)' : 'rgba(71,215,195,.08)'
      c.strokeStyle = 'rgba(71,215,195,.4)'; c.fillRect(x0 + i * cw + 1, ay, cw - 2, 26); c.strokeRect(x0 + i * cw + 1, ay, cw - 2, 26)
    }
    if (s.np < N) { c.strokeStyle = C.mint; c.lineWidth = 2; c.strokeRect(x0 + blk * cw - 1, ay - 3, cw * 4 + 2, 32); pill(c, t('SIMD: 4 angka sekaligus', 'SIMD: 4 numbers at once'), clamp(x0 + blk * cw + cw * 2, 90, W - 90), ay + 48, C.mint) }
    else pill(c, t('selesai', 'done'), W / 2, ay + 48, C.mint)
    txt(c, t(`loop Python: elemen ${Math.min(N, Math.floor(s.py) + 1)} dari ${N}`, `Python loop: element ${Math.min(N, Math.floor(s.py) + 1)} of ${N}`), pad, H - 12, C.sun, 'left', 11.5, 600)
  })
  useRaf(dt => {
    const s = st.current
    if (s.pause > 0) { s.pause -= dt; if (s.pause <= 0) { s.py = 0; s.np = 0 } paint(); return }
    s.py = Math.min(N - 0.001, s.py + dt / 380)
    s.np = Math.min(N, s.np + dt / 70)
    if (s.py >= N - 0.01) s.pause = 1500
    paint()
  }, vis && !reducedMotion())
  const n = Math.pow(10, logN), tl = n * NS_LOOP, tn = n * NS_NP
  return (
    <Lab title={t('Kenapa loop Python lambat: alamat tersebar lawan memori berdampingan', 'Why Python loops are slow: scattered addresses vs contiguous memory')}
      desc={t('Atas: setiap elemen list adalah alamat ke objek angka di tempat lain, dan setiap langkah loop harus mengecek tipe lalu membuat objek baru. Bawah: array NumPy menyimpan angka bertipe sama secara berdampingan, sehingga CPU memprosesnya dalam loop C yang ketat, beberapa angka sekaligus. Animasi diperlambat.', 'Top: each list element is an address to a number object somewhere else, and every loop step has to check the type and create a new object. Bottom: a NumPy array stores numbers of one type side by side, so the CPU processes them in a tight C loop, several at once. The animation is slowed down.')}>
      <div ref={box}><LabBody>
        <Stage canvasRef={ref} h={360} />
        <Side>
          <Slider label={t('Jumlah elemen n', 'Number of elements n')} value={logN} min={3} max={8} step={0.5} onChange={setLogN} display={fx(n, 0)} />
          <Readouts>
            <Readout label={t('loop Python (perkiraan)', 'Python loop (estimate)')} value={human(tl)} />
            <Readout label={t('NumPy (perkiraan)', 'NumPy (estimate)')} value={human(tn)} />
            <Readout big label={t('× 100 epoch, loop Python', '× 100 epochs, Python loop')} value={human(tl * 100)} sub={`NumPy: ${human(tn * 100)}`} />
          </Readouts>
          <Say>{t(<>Perkiraan ini memakai hasil benchmark modul di mesin uji: 1 juta elemen, loop <b>27,0 ms</b> lawan NumPy <b>0,80 ms</b> (34×), lalu diskalakan linear. Jalankan kode benchmark di bawah untuk angka di perangkatmu.</>, <>These estimates use the module's benchmark on the test machine: 1 million elements, loop <b>27.0 ms</b> vs NumPy <b>0.80 ms</b> (34×), scaled linearly. Run the benchmark code below for numbers on your device.</>)}</Say>
        </Side>
      </LabBody></div>
    </Lab>
  )
}

/* ---------------- Broadcasting ---------------- */
const parse = (s: string) => s.split(/[,×x\s]+/).filter(Boolean).map(v => parseInt(v, 10)).filter(v => v >= 1 && v <= 9999)

/** Cek aturan broadcasting dari kanan ke kiri. */
export function BroadcastLab() {
  const t = useT()
  const [a, setA] = useState('3, 1'), [b, setB] = useState('1, 4')
  const A = parse(a), B = parse(b), L = Math.max(A.length, B.length)
  const padA = [...Array(L - A.length).fill(null), ...A] as (number | null)[], padB = [...Array(L - B.length).fill(null), ...B] as (number | null)[]
  const cols = padA.map((x, i) => {
    const y = padB[i], xa = x ?? 1, yb = y ?? 1
    const ok = xa === yb || xa === 1 || yb === 1
    return { x, y, ok, out: ok ? Math.max(xa, yb) : null, note: !ok ? t('tidak cocok', 'mismatch') : x === null || y === null ? t('dimensi tidak ada = 1', 'missing dimension = 1') : xa === yb ? t('sama', 'equal') : t('yang 1 direntangkan', 'the 1 is stretched') }
  })
  const valid = A.length > 0 && B.length > 0 && cols.every(c => c.ok)
  const out = cols.map(c => c.out)
  // gambar grid untuk kasus 2D kecil
  const small = valid && out.length <= 2 && out.every(v => (v ?? 0) <= 8)
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    if (!small) {
      txt(c, valid ? t(`hasil: (${out.join(', ')})`, `result: (${out.join(', ')})`) : t('tidak bisa di-broadcast', 'cannot be broadcast'), W / 2, H / 2 - 10, valid ? C.mint : C.coral, 'center', 22, 700, 'Sora')
      txt(c, t('Gambar grid hanya untuk hasil 2 dimensi dengan ukuran ≤ 8', 'The grid is drawn only for 2-dimensional results with size ≤ 8'), W / 2, H / 2 + 22, C.mute, 'center', 12)
      return
    }
    const to2 = (s: number[]) => (s.length === 1 ? [1, s[0]] : s)
    const [ar, ac] = to2(A), [br, bc] = to2(B), [rr, rc] = to2(out as number[])
    const cs = Math.max(10, Math.min(34, (W - 120) / (ac + bc + rc + 2), (H - 80) / Math.max(rr, ar, br)))
    const yc = H / 2 + 8
    let x = (W - (ac + bc + rc) * cs - 120) / 2
    const grid = (x0: number, r: number, cc: number, rgb: string, label: string, sr = r, sc = cc) => {
      const y0 = yc - (Math.max(r, sr) * cs) / 2
      txt(c, label, x0 + (Math.max(cc, sc) * cs) / 2, y0 - 14, C.soft, 'center', 12, 600)
      for (let i = 0; i < Math.max(r, sr); i++) for (let j = 0; j < Math.max(cc, sc); j++) {
        const real = i < r && j < cc
        c.fillStyle = `rgba(${rgb},${real ? 0.55 : 0.14})`; c.fillRect(x0 + j * cs + 2, y0 + i * cs + 2, cs - 4, cs - 4)
        if (!real) { c.setLineDash([3, 3]); c.strokeStyle = `rgba(${rgb},.6)`; c.strokeRect(x0 + j * cs + 2, y0 + i * cs + 2, cs - 4, cs - 4); c.setLineDash([]) }
      }
    }
    grid(x, ar, ac, '122,162,255', `A (${A.join(', ')})`, rr, rc); x += rc * cs + 30
    txt(c, '+', x - 15, yc, C.ink, 'center', 20, 700)
    grid(x, br, bc, '71,215,195', `B (${B.join(', ')})`, rr, rc); x += rc * cs + 30
    txt(c, '=', x - 15, yc, C.ink, 'center', 20, 700)
    grid(x, rr, rc, '255,207,107', t(`hasil (${out.join(', ')})`, `result (${out.join(', ')})`))
    txt(c, t('kotak putus-putus = salinan hasil “merentangkan” dimensi berukuran 1', 'dashed boxes = copies made by “stretching” a size-1 dimension'), W / 2, H - 14, C.mute, 'center', 11.5)
  }, [a, b])
  const presets: [string, string, string][] = [['200, 2', '2', t('Standardisasi kolom', 'Column standardization')], ['3, 1', '1, 4', t('Baris × kolom', 'Rows × columns')], ['200, 2', '3', 'Error'], ['32, 1, 5', '4, 1', t('Latihan 2', 'Exercise 2')], ['3, 1', '3', 'Bug (n,1) − (n,)']]
  return (
    <Lab title={t('Pemeriksa broadcasting', 'Broadcasting checker')} desc={t('Ketik dua shape. Ukuran dibandingkan dari kanan ke kiri: cocok kalau sama atau salah satunya 1, dan dimensi yang tidak ada dianggap 1.', 'Type two shapes. Sizes are compared from right to left: compatible if equal or one of them is 1, and a missing dimension counts as 1.')}>
      <LabBody>
        <Stage canvasRef={ref} h={320} />
        <Side>
          <div className="mb-3 grid grid-cols-2 gap-2.5">
            {[['Shape A', a, setA], ['Shape B', b, setB]].map(([l, v, set]) => (
              <label key={l as string} className="grid gap-1 text-sm text-soft">{l as string}
                <input value={v as string} onChange={e => (set as (s: string) => void)(e.target.value)} className="min-h-[42px] rounded-[10px] border border-line2 bg-[#0d1422] px-2.5 font-mono text-base text-ink" />
              </label>
            ))}
          </div>
          <table className="mb-3 w-full text-center font-mono text-[13.5px]">
            <tbody>
              <tr><td className="pr-2 text-left font-sans text-xs text-mute">A</td>{cols.map((c, i) => <td key={i} className="px-1 py-1">{c.x ?? '–'}</td>)}</tr>
              <tr><td className="pr-2 text-left font-sans text-xs text-mute">B</td>{cols.map((c, i) => <td key={i} className="px-1 py-1">{c.y ?? '–'}</td>)}</tr>
              <tr className="border-t border-line"><td className="pr-2 text-left font-sans text-xs text-mute">{t('hasil', 'result')}</td>{cols.map((c, i) => <td key={i} className={`px-1 py-1 font-semibold ${c.ok ? 'text-mint' : 'text-coral'}`}>{c.ok ? c.out : '✕'}</td>)}</tr>
              <tr><td /> {cols.map((c, i) => <td key={i} className="px-1 font-sans text-[10.5px] leading-tight text-mute">{c.note}</td>)}</tr>
            </tbody>
          </table>
          <Say>{!A.length || !B.length ? t('Isi kedua shape dengan angka, misalnya 200, 2.', 'Fill in both shapes with numbers, for example 200, 2.') : valid
            ? <><b className="text-mint">Valid.</b> {t('Hasilnya shape', 'The result has shape')} <b>({out.join(', ')})</b>.{a.replace(/\s/g, '') === '3,1' && b.replace(/\s/g, '') === '3' && t(<> Perhatikan: kamu mungkin berharap (3,), tapi hasilnya 3 × 3. Inilah bug MSE di lab berikutnya.</>, <> Notice: you might expect (3,), but the result is 3 × 3. This is the MSE bug in the next lab.</>)}</>
            : <><b className="text-coral">Error:</b> <code>operands could not be broadcast together with shapes ({A.join(',')}) ({B.join(',')})</code></>}</Say>
          <Chips className="mt-3">{presets.map(([x, y, l]) => <Btn key={l} small active={a === x && b === y} onClick={() => { setA(x); setB(y) }}>{l}</Btn>)}</Chips>
        </Side>
      </LabBody>
    </Lab>
  )
}

/** Bug (n,1) − (n,): matriks 3×3 diam-diam. */
export function ShapeBugLab() {
  const t = useT()
  const y = [3, 5, 7], yp = [2.5, 5.5, 6]
  const [fix, setFix] = useState(false)
  const M = yp.map(p => y.map(t => (p - t) ** 2))
  const wrong = M.flat().reduce((s, v) => s + v, 0) / 9, right = yp.reduce((s, p, i) => s + (p - y[i]) ** 2, 0) / 3
  return (
    <Lab title={t('Bug paling berbahaya: (n, 1) bertemu (n,)', 'The most dangerous bug: (n, 1) meets (n,)')} desc={t('y_pred berbentuk (3, 1), y berbentuk (3,). Tanpa .ravel(), setiap prediksi dikurangi setiap target, dan MSE dihitung dari 9 angka, bukan 3. Tidak ada error sama sekali.', 'y_pred has shape (3, 1) and y has shape (3,). Without .ravel(), every prediction is subtracted from every target, and the MSE is computed from 9 numbers instead of 3. There is no error at all.')}>
      <LabBody one>
        <div className="grid gap-6 p-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-center">
          <div className="overflow-x-auto">
            <table className="mx-auto border-separate border-spacing-1 text-center font-mono text-sm">
              <thead><tr><th className="p-1 text-xs font-normal text-mute">y_pred \ y</th>{y.map(t => <th key={t} className="px-3 py-1 text-mint">{t}</th>)}</tr></thead>
              <tbody>{yp.map((p, i) => (
                <tr key={i}><td className="px-3 py-1 text-blue">{p}</td>
                  {M[i].map((v, j) => {
                    const diag = i === j, show = !fix || diag
                    return <td key={j} className={`h-12 w-16 rounded-lg transition-all duration-500 ${show ? (diag ? 'bg-mint/25 text-ink' : 'bg-coral/25 text-ink') : 'bg-transparent text-transparent'}`}>{fx(v, 2)}</td>
                  })}
                </tr>))}</tbody>
            </table>
            <p className="mt-2 text-center text-xs text-mute">{t('isi sel', 'cell value')}: (y_pred − y)²</p>
          </div>
          <div>
            <Toggle checked={fix} onChange={setFix}>{t('Pakai', 'Use')} <code className="font-mono">y_pred.ravel()</code></Toggle>
            <Readouts>
              <Readout label={t('shape selisih', 'difference shape')} value={fix ? '(3,)' : '(3, 3)'} />
              <Readout label="MSE" value={fx(fix ? right : wrong, 4)} sub={fix ? t('benar', 'correct') : t(`salah, ${fx(wrong / right, 1)}× terlalu besar`, `wrong, ${fx(wrong / right, 1)}× too large`)} />
            </Readouts>
            <Say>{fix ? t(<>Hanya diagonal yang dihitung: setiap prediksi dibandingkan dengan target pasangannya. MSE = <b>0,5</b>.</>, <>Only the diagonal is counted: each prediction is compared with its own target. MSE = <b>0.5</b>.</>) : t(<>Sel merah adalah pasangan yang seharusnya tidak dibandingkan. MSE = <b>5,1667</b>, dan model tetap “berjalan” dengan loss yang salah.</>, <>The red cells are pairs that should never be compared. MSE = <b>5.1667</b>, and the model keeps “running” with the wrong loss.</>)}</Say>
            <Hint>{t(<>Cegah dengan <code>.ravel()</code> atau <code>.squeeze()</code>, dan tulis <code>assert y_pred.shape == y.shape</code> di tempat penting.</>, <>Prevent it with <code>.ravel()</code> or <code>.squeeze()</code>, and write <code>assert y_pred.shape == y.shape</code> in key places.</>)}</Hint>
          </div>
        </div>
      </LabBody>
    </Lab>
  )
}
