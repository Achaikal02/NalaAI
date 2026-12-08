import { useMemo, useState } from 'react'
import { useLang, useT } from '../../../lib/i18n'
import { fx } from '../../../lib/format'
import { rng } from '../../../lib/rng'
import { runAgent, SCENARIOS } from '../../../lib/agent'
import { Badge, Btn, Chips, Hint, Lab, LabBody, Legend, Readout, Readouts, Say, Side, Slider } from '../../ui/Lab'

const pct = (x: number, d = 1) => `${fx(x * 100, d)}%`

/** pⁿ: kegagalan kecil per langkah menumpuk; retry hanya menolong kegagalan sementara. */
export function ReliabilityLab() {
  const t = useT()
  const [p, setP] = useState(0.95), [n, setN] = useState(10), [r, setR] = useState(2), [tau, setTau] = useState(1)
  const q = 1 - p
  const step = (retry: number) => (1 - q * (1 - tau)) * (1 - Math.pow(q * tau, retry + 1))
  const base = step(0), withR = step(r)
  const W = 560, H = 260, L = 44, B = 30, N = 40
  const X = (k: number) => L + (k - 1) / (N - 1) * (W - L - 12), Y = (v: number) => H - B - v * (H - B - 12)
  const path = (ps: number) => Array.from({ length: N }, (_, i) => `${i ? 'L' : 'M'}${X(i + 1).toFixed(1)},${Y(Math.pow(ps, i + 1)).toFixed(1)}`).join('')
  return (
    <Lab title={t('Matematika kegagalan berantai: pⁿ', 'The math of chained failures: pⁿ')} desc={t('Kalau setiap langkah berhasil dengan peluang p dan independen, tugas n langkah berhasil dengan peluang pⁿ. Retry hanya menolong kegagalan sementara (timeout, rate limit), bukan kesalahan logika.', 'If each step succeeds with probability p independently, an n-step task succeeds with probability pⁿ. Retries only help with transient failures (timeouts, rate limits), not with logic errors.')}>
      <LabBody>
        <div className="min-w-0 border-b border-line p-3 lg:border-b-0 lg:border-r">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={t('Peluang tugas berhasil terhadap jumlah langkah', 'Task success probability against number of steps')}>
            {[0, 0.25, 0.5, 0.75, 1].map(v => <g key={v}><line x1={L} x2={W - 12} y1={Y(v)} y2={Y(v)} stroke="#22304a" /><text x={L - 6} y={Y(v) + 4} fill="#6f7f9c" fontSize="10" textAnchor="end">{v * 100}%</text></g>)}
            {[1, 10, 20, 30, 40].map(k => <text key={k} x={X(k)} y={H - B + 16} fill="#6f7f9c" fontSize="10" textAnchor="middle">{k}</text>)}
            <text x={(W + L) / 2} y={H - 2} fill="#9aa8c2" fontSize="11" textAnchor="middle">{t('jumlah langkah', 'number of steps')}</text>
            <path d={path(base)} fill="none" stroke="#ff7b7b" strokeWidth={2.2} />
            <path d={path(withR)} fill="none" stroke="#47d7c3" strokeWidth={2.2} />
            <line x1={X(n)} x2={X(n)} y1={12} y2={H - B} stroke="#7aa2ff" strokeDasharray="4 3" />
            <circle cx={X(n)} cy={Y(Math.pow(base, n))} r={4.5} fill="#ff7b7b" /><circle cx={X(n)} cy={Y(Math.pow(withR, n))} r={4.5} fill="#47d7c3" />
          </svg>
          <Legend items={[['#ff7b7b', t('tanpa retry', 'no retry')], ['#47d7c3', `${t('dengan', 'with')} ${r} retry`]]} />
        </div>
        <Side>
          <Slider label={t('Keberhasilan per langkah (p)', 'Success per step (p)')} value={p} min={0.8} max={0.999} step={0.001} onChange={setP} display={pct(p)} />
          <Slider label={t('Jumlah langkah (n)', 'Number of steps (n)')} value={n} min={1} max={40} step={1} onChange={setN} />
          <Slider label="max_retry" value={r} min={0} max={3} step={1} onChange={setR} />
          <Slider label={t('Porsi kegagalan yang sementara', 'Share of failures that are transient')} value={tau} min={0} max={1} step={0.05} onChange={setTau} display={pct(tau, 0)} />
          <Readouts>
            <Readout label={t('tanpa retry', 'no retry')} value={pct(Math.pow(base, n))} />
            <Readout label={`${t('dengan', 'with')} ${r} retry`} value={pct(Math.pow(withR, n))} big />
          </Readouts>
          <Say>{tau < 0.5 ? t(<>Sebagian besar kegagalan bersifat <b>sistematis</b>, jadi retry hampir tidak menolong. Mengulang input yang sama menghasilkan kesalahan yang sama.</>, <>Most failures are <b>systematic</b>, so retries barely help. Repeating the same input produces the same error.</>)
            : t(<>Dengan p = {pct(p)} dan {n} langkah, tanpa retry hanya {pct(Math.pow(base, n))} tugas berhasil. Peluang satu langkah gagal total turun dari {pct(1 - base, 2)} menjadi {pct(1 - withR, 3)}.</>, <>With p = {pct(p)} and {n} steps, only {pct(Math.pow(base, n))} of tasks succeed without retries. The chance of a step failing completely drops from {pct(1 - base, 2)} to {pct(1 - withR, 3)}.</>)}</Say>
          <Hint>{t('Model ini mengandaikan kegagalan independen. Di agen nyata, satu langkah yang salah sering membuat langkah berikutnya ikut salah, jadi kenyataannya bisa lebih buruk.', 'This model assumes failures are independent. In real agents, one wrong step often makes the next steps wrong too, so reality can be worse.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}

/** Tiga pola arsitektur dengan model biaya, latency, dan keberhasilan yang sederhana dan ilustratif. */
export function ArchitectureLab() {
  const t = useT()
  const [k, setK] = useState(3), [s1, setS1] = useState(0.9), [s2, setS2] = useState(0.95), [c, setC] = useState(4)
  const lat = 2 /* detik per panggilan LLM, ilustrasi */
  const rows = [
    { key: 'single', name: t('Satu agen + tool', 'Single agent + tools'), succ: s1, calls: k * c, time: k * c * lat },
    { key: 'orch', name: t('Orkestrator + pekerja', 'Orchestrator + workers'), succ: s2 * Math.pow(s2, k), calls: k * c + 2 * c, time: c * lat + c * lat + c * lat },
    { key: 'pipe', name: t('Pipeline berurutan', 'Sequential pipeline'), succ: Math.pow(s2, k), calls: k * c, time: k * c * lat },
  ]
  const best = rows.reduce((a, b) => (b.succ > a.succ ? b : a))
  const Bar = ({ v, max, col }: { v: number; max: number; col: string }) => <div className="h-2 rounded bg-line"><div className="h-2 rounded" style={{ width: `${(v / max) * 100}%`, background: col }} /></div>
  const maxC = Math.max(...rows.map(r => r.calls)), maxT = Math.max(...rows.map(r => r.time))
  return (
    <Lab title={t('Satu agen, orkestrator, atau pipeline?', 'One agent, an orchestrator, or a pipeline?')} desc={t('Tugas yang bisa dipecah menjadi k sub-tugas. Model sederhana dan ilustratif: setiap agen butuh c panggilan LLM (±2 detik), dan kegagalan antar agen dianggap independen.', 'A task that can be split into k subtasks. A simple, illustrative model: each agent needs c LLM calls (about 2 seconds each), and failures across agents are treated as independent.')}>
      <LabBody>
        <div className="grid min-w-0 gap-3 border-b border-line p-4 lg:border-b-0 lg:border-r">
          {rows.map(r => <div key={r.key} className={`rounded-xl border p-3 ${r === best ? 'border-mint/60' : 'border-line'} bg-[#0d1422]`}>
            <div className="mb-2 flex items-center justify-between gap-2"><b className="text-[14px] text-ink">{r.name}</b><span className="font-mono text-[13px] text-ink">{pct(r.succ)}</span></div>
            <div className="grid grid-cols-[110px_1fr_64px] items-center gap-2 text-[12px] text-soft">
              <span>{t('keberhasilan', 'success')}</span><Bar v={r.succ} max={1} col="#47d7c3" /><span className="text-right font-mono">{pct(r.succ, 0)}</span>
              <span>{t('panggilan LLM', 'LLM calls')}</span><Bar v={r.calls} max={maxC} col="#ffcf6b" /><span className="text-right font-mono">{r.calls}</span>
              <span>{t('waktu', 'time')}</span><Bar v={r.time} max={maxT} col="#7aa2ff" /><span className="text-right font-mono">{r.time} s</span>
            </div>
          </div>)}
        </div>
        <Side>
          <Slider label={t('Jumlah sub-tugas / agen (k)', 'Number of subtasks / agents (k)')} value={k} min={2} max={6} step={1} onChange={setK} />
          <Slider label={t('Keberhasilan satu agen generalis', 'Success of one generalist agent')} value={s1} min={0.6} max={0.99} step={0.01} onChange={setS1} display={pct(s1, 0)} />
          <Slider label={t('Keberhasilan tiap agen spesialis', 'Success of each specialist agent')} value={s2} min={0.6} max={0.999} step={0.001} onChange={setS2} display={pct(s2)} />
          <Slider label={t('Panggilan LLM per agen (c)', 'LLM calls per agent (c)')} value={c} min={1} max={10} step={1} onChange={setC} />
          <Say>{best.key === 'single' ? t(<>Di sini satu agen <Badge>paling andal</Badge>. Dengan 3 agen 95%, peluang semuanya berhasil hanya 0,95³ ≈ 85,7%.</>, <>Here a single agent is the <Badge>most reliable</Badge>. With 3 agents at 95%, the chance that all succeed is only 0.95³ ≈ 85.7%.</>)
            : t('Multi-agent baru unggul kalau setiap spesialis jauh lebih andal daripada satu generalis. Orkestrator makin unggul soal waktu saat k membesar karena pekerjanya paralel, tapi panggilan LLM-nya selalu paling banyak.', 'Multi-agent only wins if each specialist is much more reliable than one generalist. The orchestrator pulls ahead on time as k grows because its workers run in parallel, but it always makes the most LLM calls.')}</Say>
          <Hint>{t('Model ini belum menghitung informasi yang hilang di setiap serah terima antar agen, yang di praktik sering menjadi masalah terbesar.', 'This model does not count the information lost at each hand-off between agents, which in practice is often the biggest problem.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}

/** Suite evaluasi sungguhan: 8 skenario × N ulangan, dengan fault injection, dijalankan di browser. */
export function EvalLab() {
  const t = useT(), lang = useLang()
  const [fr, setFr] = useState(0.3), [retry, setRetry] = useState(2), [reps, setReps] = useState(50), [seed, setSeed] = useState(1)
  const [grid, setGrid] = useState<{ p: number; r: number; succ: number; steps: number; calls: number }[] | null>(null)
  const evaluate = (p: number, r: number, n: number, s: number) => {
    const rand = rng(s), sc = SCENARIOS[lang], per = sc.map(() => 0)
    let ok = 0, steps = 0, calls = 0, total = 0
    for (let i = 0; i < n; i++) sc.forEach(([task, exp], j) => {
      const run = runAgent(lang, task, { approve: true, failRate: p, maxRetry: r, rand })
      const hit = run.answer.includes(exp); ok += +hit; per[j] += +hit; steps += run.steps; calls += run.calls; total++
    })
    return { succ: ok / total, steps: steps / total, calls: calls / total, per: per.map(v => v / n) }
  }
  const cur = useMemo(() => evaluate(fr, retry, reps, seed), [fr, retry, reps, seed, lang]) // eslint-disable-line react-hooks/exhaustive-deps
  const runGrid = () => setGrid([0, 0.1, 0.2, 0.3].flatMap(p => [0, 2].map(r => ({ p, r, ...evaluate(p, r, 200, 1) }))))
  return (
    <Lab title={t('Evaluasi agen dengan fault injection', 'Agent evaluation with fault injection')} desc={t('Suite evaluasi dari mini-project, dijalankan di browser: 8 skenario TokoKita, setiap panggilan tool bisa gagal acak (timeout), dan setiap skenario diulang berkali-kali. Sukses berarti jawaban memuat teks yang diharapkan.', 'The evaluation suite from the mini-project, running in your browser: 8 TokoKita scenarios, every tool call can fail at random (timeout), and every scenario is repeated many times. Success means the answer contains the expected text.')}>
      <LabBody>
        <div className="min-w-0 border-b border-line p-4 lg:border-b-0 lg:border-r">
          <div className="grid gap-1.5">
            {SCENARIOS[lang].map(([task, exp], j) => <div key={j} className="grid grid-cols-[1fr_150px] items-center gap-3 text-[12.5px]">
              <div className="min-w-0"><div className="truncate text-ink" title={task}>{task}</div><div className="font-mono text-[11px] text-mute">{t('harus memuat', 'must contain')} “{exp}”</div></div>
              <div className="flex items-center gap-2"><div className="h-2 flex-1 rounded bg-line"><div className="h-2 rounded bg-mint" style={{ width: `${cur.per[j] * 100}%` }} /></div><span className="w-11 text-right font-mono text-ink">{pct(cur.per[j], 0)}</span></div>
            </div>)}
          </div>
          {grid && <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[420px] text-[12.5px]">
            <thead><tr className="text-left text-soft"><th className="py-1 pr-2">{t('peluang gagal', 'failure rate')}</th><th className="pr-2">retry</th><th className="pr-2">{t('sukses', 'success')}</th><th className="pr-2">{t('langkah', 'steps')}</th><th>{t('panggilan tool', 'tool calls')}</th></tr></thead>
            <tbody className="font-mono">{grid.map((g, i) => <tr key={i} className="border-t border-line text-ink"><td className="py-1">{pct(g.p, 0)}</td><td>{g.r}</td><td>{pct(g.succ)}</td><td>{fx(g.steps, 2)}</td><td>{fx(g.calls, 2)}</td></tr>)}</tbody>
          </table></div>}
        </div>
        <Side>
          <Slider label={t('Peluang tool gagal', 'Tool failure rate')} value={fr} min={0} max={0.6} step={0.05} onChange={setFr} display={pct(fr, 0)} />
          <Slider label="max_retry" value={retry} min={0} max={4} step={1} onChange={setRetry} />
          <Slider label={t('Ulangan per skenario', 'Repeats per scenario')} value={reps} min={10} max={200} step={10} onChange={setReps} />
          <Chips className="mb-3"><Btn small onClick={() => setSeed(s => s + 1)}>{t('Seed baru', 'New seed')}</Btn><Btn small onClick={runGrid}>{t('Jalankan tabel lengkap (200×)', 'Run the full table (200×)')}</Btn></Chips>
          <Readouts>
            <Readout label={t('tugas berhasil', 'tasks succeeded')} value={pct(cur.succ)} big />
            <Readout label={t('langkah · panggilan tool', 'steps · tool calls')} value={`${fx(cur.steps, 2)} · ${fx(cur.calls, 2)}`} />
          </Readouts>
          <Say>{retry === 0 && fr > 0 ? t('Tanpa retry, keberhasilan turun hampir sebanding dengan peluang gagal, karena sebagian besar tugas hanya butuh 1–2 panggilan tool.', 'Without retries, success drops almost in proportion to the failure rate, because most tasks only need 1–2 tool calls.')
            : fr > 0 ? t(<>Retry menahan keberhasilan tetap tinggi. Harganya ada di <b>panggilan tool</b> per tugas, yaitu biaya dan latency.</>, <>Retries keep success high. The price shows up in <b>tool calls</b> per task, which means cost and latency.</>)
              : t('Dengan tool yang sempurna, agen berhasil 100%. Angka yang lebih jujur datang dari kondisi buruk.', 'With perfect tools, the agent succeeds 100% of the time. The more honest numbers come from bad conditions.')}</Say>
          <Hint>{t('Angkanya sedikit berbeda dari tabel Python di teks karena generator acak di browser berbeda. Polanya tetap sama.', 'The numbers differ slightly from the Python table in the text because the browser uses a different random generator. The pattern is the same.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}
