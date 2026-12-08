import { useState } from 'react'
import { useLang, useT } from '../../../lib/i18n'
import { fx } from '../../../lib/format'
import { Badge, Btn, Chips, Hint, Lab, LabBody, Readout, Readouts, Say, Side, Slider } from '../../ui/Lab'

/** Penyusun cerita STAR dengan pemeriksaan sederhana. */
export function StarLab() {
  const t = useT(), lang = useLang()
  const init = lang === 'id'
    ? { S: 'Data transaksi dengan fraud hanya ~2%, dan model awal tim mendapat akurasi 98%.', T: 'Saya bertugas membuat model yang benar-benar menangkap fraud dengan beban review yang bisa ditangani.', A: 'Saya mengganti metrik ke PR-AUC dan recall pada batas porsi review, memakai split berdasarkan waktu untuk mencegah leakage, memilih threshold dari kapasitas review, lalu membungkus model dalam API dengan test dan monitoring drift.', R: 'Recall naik dari X% ke Y% pada porsi review 3%; latency median ~4 ms. Kalau mengulang, saya akan menyiapkan golden set sejak hari pertama.' }
    : { S: 'Transaction data with only ~2% fraud, and the team’s first model scored 98% accuracy.', T: 'My job was to build a model that actually caught fraud with a review load the team could handle.', A: 'I switched the metric to PR-AUC and recall at a review-share limit, used a time-based split to prevent leakage, picked the threshold from review capacity, then wrapped the model in an API with tests and drift monitoring.', R: 'Recall rose from X% to Y% at a 3% review share; median latency ~4 ms. If I did it again, I would set up a golden set on day one.' }
  const [v, setV] = useState(init)
  const all = `${v.S} ${v.T} ${v.A} ${v.R}`
  const words = all.trim().split(/\s+/).filter(Boolean).length, secs = (words / 130) * 60
  const checks = [
    { ok: /\d/.test(v.R) && !/\b[XY]%/.test(v.R), l: t('Result berisi angka nyata (bukan X% atau Y%)', 'Result has real numbers (not X% or Y%)') },
    { ok: /\b(saya|aku)\b/i.test(v.A) || /\bI\b/.test(v.A), l: t('Action menyebut keputusanmu sendiri (“saya …”)', 'Action names your own decisions (“I …”)') },
    { ok: /(dari .+ ke |baseline|from .+ to |compared)/i.test(v.R), l: t('Ada pembanding (dari … ke …, atau baseline)', 'There is a comparison (from … to …, or a baseline)') },
    { ok: /(kalau mengulang|akan .*berbeda|lain kali|if I did it again|next time|differently)/i.test(all), l: t('Menyebut apa yang akan dilakukan berbeda', 'Mentions what you would do differently') },
    { ok: secs <= 120, l: t('Bisa diceritakan dalam 2 menit', 'Can be told in 2 minutes') },
  ]
  const F = [['S', 'Situation'], ['T', 'Task'], ['A', 'Action'], ['R', 'Result']] as const
  return (
    <Lab title={t('Susun cerita proyek dengan STAR', 'Build a project story with STAR')} desc={t('Situation, Task, Action, Result. Tulis cerita proyekmu sendiri; pemeriksaan di samping menandai bagian yang biasanya membuat cerita kurang meyakinkan.', 'Situation, Task, Action, Result. Write your own project’s story; the checks on the side flag what usually makes a story less convincing.')}>
      <LabBody>
        <div className="grid min-w-0 gap-2 border-b border-line p-4 lg:border-b-0 lg:border-r">
          {F.map(([k, n]) => <label key={k} className="text-[12.5px] text-soft"><b className="text-ink">{k}</b> · {n}
            <textarea value={v[k]} onChange={e => setV(o => ({ ...o, [k]: e.target.value }))} rows={k === 'A' ? 4 : 2} spellCheck={false}
              className="mt-1 w-full rounded-[10px] border border-line2 bg-[#0d1422] px-3 py-2 text-[13.5px] text-ink outline-none focus:border-blue" /></label>)}
        </div>
        <Side>
          <div className="mb-3 grid gap-1.5">{checks.map((c, i) => <div key={i} className="flex items-start gap-2 text-[13px]"><span className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full text-[10px] font-bold ${c.ok ? 'bg-mint/80 text-[#0b1120]' : 'bg-coral text-[#0b1120]'}`}>{c.ok ? '✓' : '!'}</span><span className={c.ok ? 'text-soft' : 'text-ink'}>{c.l}</span></div>)}</div>
          <Readouts><Readout label={t('kata · waktu bicara', 'words · speaking time')} value={`${words} · ${fx(secs / 60, 1)} ${t('menit', 'min')}`} /><Readout label={t('lolos', 'passed')} value={`${checks.filter(c => c.ok).length}/${checks.length}`} big /></Readouts>
          <Chips className="mb-3"><Btn small onClick={() => setV(init)}>{t('Kembalikan contoh', 'Restore the example')}</Btn><Btn small onClick={() => setV({ S: '', T: '', A: '', R: '' })}>{t('Kosongkan', 'Clear')}</Btn></Chips>
          <Say>{checks[0].ok ? t('Cerita yang kuat punya angka, keputusan yang kamu ambil sendiri beserta alasannya, dan refleksi tentang apa yang akan kamu ubah.', 'A strong story has numbers, decisions you made yourself with their reasons, and reflection on what you would change.')
            : t(<><Badge tone="warn">isi angkanya</Badge> Ganti X dan Y dengan angka dari proyekmu sendiri. Tanpa angka, “recall naik” hanya klaim.</>, <><Badge tone="warn">fill in the numbers</Badge> Replace X and Y with numbers from your own project. Without numbers, “recall rose” is just a claim.</>)}</Say>
          <Hint>{t('Pemeriksaannya sederhana (pola teks), bukan penilaian isi. Waktu bicara diperkirakan 130 kata per menit.', 'The checks are simple text patterns, not a judgment of the content. Speaking time assumes 130 words per minute.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}

/** Rubrik penilaian mandiri capstone. */
export function RubricLab() {
  const t = useT()
  const R = [
    { k: t('Kejelasan masalah dan metrik', 'Clarity of problem and metrics'), w: 15, full: t('Metrik bisnis dan batasan tertulis jelas dan dipakai untuk memilih threshold atau desain', 'Business metrics and constraints are written clearly and used to pick the threshold or design') },
    { k: t('Evaluasi yang jujur', 'Honest evaluation'), w: 25, full: t('Ada baseline, set evaluasi dibuat sebelum tuning, tidak ada leakage, hasil buruk juga dilaporkan', 'There is a baseline, the evaluation set was made before tuning, no leakage, bad results are reported too') },
    { k: t('Kualitas engineering', 'Engineering quality'), w: 20, full: t('Kode terstruktur, API dengan validasi dan test, bisa dijalankan orang lain dari README', 'Structured code, an API with validation and tests, runnable by others from the README') },
    { k: t('Operasi dan monitoring', 'Operations and monitoring'), w: 15, full: t('Log, laporan monitoring, dan rencana rilis yang masuk akal', 'Logs, a monitoring report, and a sensible release plan') },
    { k: 'Responsible AI', w: 10, full: t('Audit segmen atau red-team dengan angka dan mitigasi', 'A segment audit or red-team with numbers and mitigations') },
    { k: t('Komunikasi', 'Communication'), w: 15, full: t('README dan dokumen desain singkat, ada angka, trade-off, dan batasan', 'A short README and design document, with numbers, trade-offs, and limitations') },
  ]
  const lv = [t('belum ada', 'missing'), t('sebagian', 'partial'), t('cukup', 'adequate'), t('baik', 'good'), t('penuh', 'full')]
  const [s, setS] = useState(R.map(() => 2)), [i, setI] = useState(1)
  const score = R.reduce((a, r, k) => a + (r.w * s[k]) / 4, 0)
  const weakest = R.map((r, k) => ({ k, gap: r.w * (1 - s[k] / 4) })).sort((a, b) => b.gap - a.gap)[0]
  return (
    <Lab title={t('Rubrik penilaian mandiri capstone', 'Capstone self-assessment rubric')} desc={t('Nilai proyekmu sendiri per aspek. Bobot menunjukkan apa yang paling penting: evaluasi yang jujur lebih berbobot daripada kecanggihan model.', 'Score your own project on each aspect. The weights show what matters most: honest evaluation counts for more than model sophistication.')}>
      <LabBody>
        <div className="grid min-w-0 content-start gap-1 border-b border-line p-4 lg:border-b-0 lg:border-r">
          {R.map((r, k) => <div key={k} className={`cursor-pointer rounded-lg px-2 pt-2 ${k === i ? 'bg-[#0d1422]' : ''}`} onClick={() => setI(k)}>
            <Slider label={<span>{r.k} <span className="text-mute">· {r.w}%</span></span>} value={s[k]} min={0} max={4} step={1} onChange={v => { setS(o => o.map((x, j) => (j === k ? v : x))); setI(k) }} display={lv[s[k]]} />
          </div>)}
        </div>
        <Side>
          <Readouts><Readout label={t('skor tertimbang', 'weighted score')} value={`${fx(score, 0)}/100`} big /></Readouts>
          <div className="mb-3 rounded-xl border border-line bg-[#0d1422] p-3 text-[13px]"><div className="mb-1 font-semibold text-ink">{R[i].k}: {t('nilai penuh kalau', 'full marks if')}</div><div className="text-soft">{R[i].full}</div></div>
          <Say>{score >= 85 ? t('Siap dipamerkan. Minta seseorang menjalankan proyekmu hanya dari README sebelum menyebutnya selesai.', 'Ready to show. Ask someone to run your project from the README alone before calling it done.')
            : t(<>Perbaikan dengan dampak terbesar: <b>{R[weakest.k].k}</b> (bisa menambah {fx(weakest.gap, 0)} poin).</>, <>The improvement with the biggest impact: <b>{R[weakest.k].k}</b> (worth up to {fx(weakest.gap, 0)} points).</>)}</Say>
          <Hint>{t('Kualitas cerita dan kejujuran angka lebih penting daripada kecanggihan model.', 'The quality of the story and the honesty of the numbers matter more than model sophistication.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}
