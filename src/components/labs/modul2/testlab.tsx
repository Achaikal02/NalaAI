import { useMemo, useState } from 'react'
import { useT } from '../../../lib/i18n'
import { rng } from '../../../lib/rng'
import { fx } from '../../../lib/format'
import { Btn, Hint, Lab, Say, Toggle } from '../../ui/Lab'

/* Versi JavaScript dari package linreg (Modul 2) supaya test bisa dijalankan sungguhan di browser. */
type Bugs = { noValidate: boolean; noStd: boolean; tinyLr: boolean; fewEpochs: boolean; noFitCheck: boolean; en?: boolean }
type Y = number[] | number[][]

function makeData(n: number, seed: number) {
  const r = rng(seed), X: number[][] = [], y: number[] = []
  for (let i = 0; i < n; i++) { const l = 30 + 120 * r(), k = 1 + Math.floor(4 * r()); X.push([l, k]); y.push(6 * l + 40 * k + 150 + 30 * r.n()) }
  return { X, y }
}
class Model {
  weights_: number[] | null = null; bias_ = 0; history_: number[] = []
  private b: Bugs
  constructor(b: Bugs) { this.b = b }
  fit(X: number[][], yIn: Y) {
    if (!this.b.noValidate) {
      if (!Array.isArray(yIn) || Array.isArray(yIn[0]) || yIn.length !== X.length) throw new Error(this.b.en ? `ValueError: y must be 1-dimensional with length ${X.length}` : `ValueError: y harus 1 dimensi dengan panjang ${X.length}`)
    }
    // tanpa validasi, y (n,1) "diratakan" diam-diam atau panjangnya salah; perilaku mengikuti data yang ada
    const y = (yIn as (number | number[])[]).map(v => (Array.isArray(v) ? v[0] : v))
    const n = X.length, d = 2, lr = this.b.tinyLr ? 0.005 : 0.1, epochs = this.b.fewEpochs ? 20 : 200
    const mu = [0, 1].map(j => X.reduce((s, r) => s + r[j], 0) / n)
    const sg = [0, 1].map(j => Math.sqrt(X.reduce((s, r) => s + (r[j] - mu[j]) ** 2, 0) / n))
    const Z = this.b.noStd ? X : X.map(r => r.map((v, j) => (v - mu[j]) / sg[j]))
    let w = [0, 0], bb = 0
    this.history_ = []
    for (let e = 0; e < epochs; e++) {
      const g = [0, 0]; let gb = 0, L = 0
      for (let i = 0; i < n; i++) { const err = Z[i][0] * w[0] + Z[i][1] * w[1] + bb - (y[i] ?? 0); L += err * err; g[0] += err * Z[i][0]; g[1] += err * Z[i][1]; gb += err }
      this.history_.push(L / n); w = w.map((v, j) => v - (lr * 2 * g[j]) / n); bb -= (lr * 2 * gb) / n
    }
    if (this.b.noStd) { this.weights_ = w; this.bias_ = bb }
    else { this.weights_ = w.map((v, j) => v / sg[j]); this.bias_ = bb - this.weights_.reduce((s, v, j) => s + v * mu[j], 0) }
    void d
    return this
  }
  predict(X: number[][]) {
    if (!this.b.noFitCheck && this.weights_ === null) throw new Error(this.b.en ? 'RuntimeError: Model is not fitted yet' : 'RuntimeError: Model belum di-fit')
    const w = this.weights_ ?? [NaN, NaN]
    return X.map(r => r[0] * w[0] + r[1] * w[1] + this.bias_)
  }
}
function lstsq(X: number[][], y: number[]) {
  const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], bv = [0, 0, 0]
  X.forEach((r, i) => { const x = [r[0], r[1], 1]; for (let p = 0; p < 3; p++) { bv[p] += x[p] * y[i]; for (let q = 0; q < 3; q++) A[p][q] += x[p] * x[q] } })
  const M = A.map((r, i) => [...r, bv[i]])
  for (let c = 0; c < 3; c++) { let p = c; for (let r = c + 1; r < 3; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; [M[c], M[p]] = [M[p], M[c]]; for (let r = 0; r < 3; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k < 4; k++) M[r][k] -= f * M[c][k] } }
  return M.map((r, i) => r[3] / r[i])
}
const approx = (a: number, b: number, rel: number) => Number.isFinite(a) && Math.abs(a - b) <= rel * Math.abs(b)

type Result = { name: string; ok: boolean; msg: string }
function runTests(b: Bugs): Result[] {
  const { X, y } = makeData(2000, 0), en = !!b.en, L = (id: string, e: string) => (en ? e : id)
  const t = (name: string, fn: () => string | true): Result => {
    try { const r = fn(); return r === true ? { name, ok: true, msg: 'ok' } : { name, ok: false, msg: r } }
    catch (e) { return { name, ok: false, msg: String((e as Error).message) } }
  }
  const raises = (fn: () => unknown, kind: string) => { try { fn() } catch (e) { return String((e as Error).message).startsWith(kind) ? true as const : L(`error lain: ${(e as Error).message}`, `other error: ${(e as Error).message}`) } return L(`tidak ada ${kind}`, `no ${kind} raised`) }
  return [
    t(L('test_menemukan_bobot_asli', 'test_recovers_true_weights'), () => { const m = new Model(b).fit(X, y); const w = m.weights_!; return approx(w[0], 6, 0.05) && approx(w[1], 40, 0.05) ? true : L(`bobot = [${fx(w[0], 2)}, ${fx(w[1], 2)}], harapan ≈ [6, 40] ± 5%`, `weights = [${fx(w[0], 2)}, ${fx(w[1], 2)}], expected ≈ [6, 40] ± 5%`) }),
    t(L('test_sama_dengan_least_squares', 'test_matches_least_squares'), () => { const m = new Model(b).fit(X, y); const s = lstsq(X, y); const w = m.weights_!; return approx(w[0], s[0], 1e-3) && approx(w[1], s[1], 1e-3) && approx(m.bias_, s[2], 1e-3) ? true : `GD [${fx(w[0], 2)}, ${fx(w[1], 2)}, ${fx(m.bias_, 1)}] ≠ LS [${fx(s[0], 2)}, ${fx(s[1], 2)}, ${fx(s[2], 1)}]` }),
    t(L('test_loss_turun', 'test_loss_decreases'), () => { const h = new Model(b).fit(X, y).history_; return h[h.length - 1] < h[0] ? true : L(`loss awal ${fx(h[0], 0)} → akhir`, `initial loss ${fx(h[0], 0)} → final`) + ` ${Number.isFinite(h[h.length - 1]) ? fx(h[h.length - 1], 0) : 'NaN/∞'}` }),
    t(L('test_bentuk_output_prediksi', 'test_prediction_output_shape'), () => { const p = new Model(b).fit(X, y).predict(X.slice(0, 5)); return p.length === 5 ? true : L(`panjang ${p.length}`, `length ${p.length}`) }),
    t(L('test_hasil_bisa_diulang', 'test_results_are_repeatable'), () => { const a = new Model(b).fit(X, y).predict(X), c = new Model(b).fit(X, y).predict(X); return a.every((v, i) => Math.abs(v - c[i]) <= 1e-7 * Math.abs(c[i])) ? true : L('hasil dua kali training berbeda (atau NaN)', 'two training runs gave different results (or NaN)') }),
    t(L('test_predict_sebelum_fit_error', 'test_predict_before_fit_raises'), () => raises(() => new Model(b).predict([[50, 3]]), 'RuntimeError')),
    t(L('test_tolak_bentuk_y_salah[(2000, 1)]', 'test_rejects_bad_y_shape[(2000, 1)]'), () => raises(() => new Model(b).fit(X, y.map(v => [v])), 'ValueError')),
    t(L('test_tolak_bentuk_y_salah[(10,)]', 'test_rejects_bad_y_shape[(10,)]'), () => raises(() => new Model(b).fit(X, y.slice(0, 10)), 'ValueError')),
  ]
}

type BugKey = 'noValidate' | 'noStd' | 'tinyLr' | 'fewEpochs' | 'noFitCheck'
const BUGS_ID: [BugKey, string, string][] = [
  ['noValidate', 'Hapus validasi input', 'fit() tidak lagi mengecek bentuk y'],
  ['noStd', 'Lupa standardisasi', 'fitur mentah dengan learning rate 0,1'],
  ['tinyLr', 'Learning rate terlalu kecil', '0,005 alih-alih 0,1'],
  ['fewEpochs', 'Epoch terlalu sedikit', '20 alih-alih 200'],
  ['noFitCheck', 'Hapus cek “belum di-fit”', 'predict() jalan walau bobot belum ada'],
]
const BUGS_EN: [BugKey, string, string][] = [
  ['noValidate', 'Remove input validation', 'fit() no longer checks the shape of y'],
  ['noStd', 'Forget standardization', 'raw features with learning rate 0.1'],
  ['tinyLr', 'Learning rate too small', '0.005 instead of 0.1'],
  ['fewEpochs', 'Too few epochs', '20 instead of 200'],
  ['noFitCheck', 'Remove the “not fitted” check', 'predict() runs even with no weights yet'],
]

/** Suntikkan bug ke package linreg, lalu jalankan 8 test sungguhan di browser. */
export function TestLab() {
  const t = useT()
  const [bugs, setBugs] = useState<Bugs>({ noValidate: false, noStd: false, tinyLr: false, fewEpochs: false, noFitCheck: false })
  const [run, setRun] = useState(0)
  const en = t(false, true), BUGS = en ? BUGS_EN : BUGS_ID
  const res = useMemo(() => { const t0 = performance.now(); const r = runTests({ ...bugs, en }); return { r, ms: performance.now() - t0 } }, [bugs, run, en])
  const fail = res.r.filter(r => !r.ok).length
  const any = (Object.keys(bugs) as BugKey[]).some(k => bugs[k])
  return (
    <Lab title={t('Suntikkan bug, lihat test mana yang menangkapnya', 'Inject a bug, see which tests catch it')} desc={t('Ini versi JavaScript dari package linreg dan 8 test-nya, dijalankan sungguhan di browser setiap kali kamu mengubah pilihan. Nyalakan satu bug, tebak test mana yang merah, lalu cek.', 'This is a JavaScript version of the linreg package and its 8 tests, actually run in your browser every time you change a setting. Turn on one bug, guess which tests go red, then check.')}>
      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div className="border-b border-line p-5 lg:border-b-0 lg:border-r">
          <p className="mb-2 text-sm font-semibold text-soft">{t('Bug yang disuntikkan', 'Injected bugs')}</p>
          {BUGS.map(([k, label, d]) => (
            <div key={k}>
              <Toggle checked={bugs[k]} onChange={v => setBugs(s => ({ ...s, [k]: v }))}>{label}</Toggle>
              <p className="-mt-2 mb-3 pl-[30px] text-[13px] text-mute">{d}</p>
            </div>
          ))}
          <Btn small onClick={() => { setBugs({ noValidate: false, noStd: false, tinyLr: false, fewEpochs: false, noFitCheck: false }); setRun(r => r + 1) }}>{t('Kembalikan kode yang benar', 'Restore the correct code')}</Btn>
        </div>
        <div className="p-5">
          <div className="mb-3 overflow-hidden rounded-xl border border-line bg-[#070b12] font-mono text-[13px]">
            <div className="flex items-center justify-between border-b border-line px-3.5 py-2 text-mute"><span>$ pytest -v</span><span>{fx(res.ms, 0)} ms</span></div>
            <ul className="m-0 list-none p-0">
              {res.r.map(r => (
                <li key={r.name} className="border-b border-line/60 px-3.5 py-1.5 last:border-0">
                  <div className="flex justify-between gap-3"><span className="truncate text-[#cdd6ea]">{r.name}</span><b className={r.ok ? 'text-mint' : 'text-coral'}>{r.ok ? 'PASSED' : 'FAILED'}</b></div>
                  {!r.ok && <div className="mt-0.5 text-[12px] text-coral/80">{r.msg}</div>}
                </li>
              ))}
            </ul>
            <div className={`px-3.5 py-2 font-semibold ${fail ? 'bg-coral/15 text-coral' : 'bg-mint/10 text-mint'}`}>{fail ? `${fail} failed, ${8 - fail} passed` : '8 passed'}</div>
          </div>
          <Say>{!any ? t('Semua test lulus. Sekarang nyalakan satu bug di kiri.', 'All tests pass. Now turn on one bug on the left.') : fail === 0 ? t(<><b>Tidak ada test yang menangkap bug ini.</b> Itu juga pelajaran: test hanya menangkap apa yang ia periksa. Test apa yang perlu ditambahkan?</>, <><b>No test catches this bug.</b> That is a lesson too: tests only catch what they check. Which test should you add?</>) : t(<><b>{fail} test</b> menangkap bug ini. Tanpa test, model tetap menghasilkan angka, dan bug-nya diam.</>, <><b>{fail} test{fail > 1 ? 's' : ''}</b> caught this bug. Without tests, the model still produces numbers and the bug stays silent.</>)}</Say>
          <Hint>{t('Data test: 2.000 rumah sintetis (seed 0). Angka berbeda sedikit dari NumPy karena generator acaknya berbeda, tapi logika model dan test-nya sama dengan versi Python di mini-project.', 'Test data: 2,000 synthetic houses (seed 0). The numbers differ slightly from NumPy because the random generator is different, but the model and test logic are the same as the Python version in the mini-project.')}</Hint>
        </div>
      </div>
    </Lab>
  )
}
