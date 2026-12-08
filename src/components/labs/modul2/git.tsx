import { useState } from 'react'
import { useT } from '../../../lib/i18n'
import { useCanvas } from '../../../lib/canvas'
import { C, txt } from '../../../lib/draw'
import { Btn, Chips, Hint, Lab, LabBody, Say, Side, Stage } from '../../ui/Lab'

type Commit = { id: number; branch: 'main' | 'fitur'; msg: string; parents: number[] }
const CC = /^(feat|fix|test|docs|refactor|chore|perf|ci|build|style)(\([\w-]+\))?!?: \S.{3,}$/

function checkMsg(m: string, en: boolean) {
  const s = m.trim(), L = (id: string, e: string) => (en ? e : id)
  if (!s) return { ok: false, why: L('Pesan kosong.', 'Empty message.') }
  if (CC.test(s)) return { ok: true, why: L('Format Conventional Commits: jenis, titik dua, lalu ringkasan.', 'Conventional Commits format: type, colon, then a summary.') }
  if (/^(update|fix bug|final|asdf|wip|perubahan|edit|changes)$/i.test(s)) return { ok: false, why: L('Terlalu umum. Orang lain (dan kamu 3 bulan lagi) tidak tahu apa yang berubah.', 'Too vague. Others (and you, 3 months from now) cannot tell what changed.') }
  if (!/^\w+(\(.+\))?: /.test(s)) return { ok: false, why: L('Awali dengan jenis perubahan, misalnya “feat: …”, “fix: …”, atau “test: …”.', 'Start with the change type, e.g. “feat: …”, “fix: …”, or “test: …”.') }
  return { ok: false, why: L('Jenisnya tidak dikenal atau ringkasannya terlalu pendek. Pakai feat, fix, test, docs, refactor, chore, perf, atau ci.', 'Unknown type or summary too short. Use feat, fix, test, docs, refactor, chore, perf, or ci.') }
}

/** Simulator branch, commit, dan merge dengan pemeriksa pesan commit. */
export function GitLab() {
  const t = useT()
  const en = t(false, true), FB = t('fitur', 'feature')
  const [commits, setCommits] = useState<Commit[]>([{ id: 0, branch: 'main', msg: t('chore: inisialisasi proyek linreg', 'chore: initialize linreg project'), parents: [] }])
  const [head, setHead] = useState<'main' | 'fitur'>('main')
  const [hasFitur, setHasFitur] = useState(false)
  const [base, setBase] = useState(0)
  const [msg, setMsg] = useState(t('feat: tolak y berbentuk (n, 1) di fit()', 'feat: reject y with shape (n, 1) in fit()'))
  const [note, setNote] = useState<string | null>(null)
  const tip = (b: 'main' | 'fitur') => { const id = [...commits].reverse().find(c => c.branch === b && (b === 'main' || c.id > base))?.id; return id ?? (b === 'fitur' ? base : 0) }
  const chk = checkMsg(msg, en)
  const commit = () => {
    if (!chk.ok) { setNote(t('Commit ditolak oleh pemeriksa pesan: ', 'Commit rejected by the message checker: ') + chk.why); return }
    setCommits(cs => [...cs, { id: cs.length, branch: head, msg: msg.trim(), parents: [tip(head)] }]); setNote(null)
  }
  const branch = () => { if (hasFitur) { setHead('fitur'); return } setHasFitur(true); setBase(tip('main')); setHead('fitur'); setNote(t('git switch -c fitur: branch baru dibuat dari commit terakhir main.', 'git switch -c feature: a new branch created from the latest commit on main.')) }
  const merge = () => {
    if (!hasFitur) return
    const ft = tip('fitur')
    if (!commits.some(c => c.branch === 'fitur' && c.id > base)) { setNote(t('Branch fitur belum punya commit.', 'The feature branch has no commits yet.')); return }
    setCommits(cs => [...cs, { id: cs.length, branch: 'main', msg: t('Merge pull request: fitur', 'Merge pull request: feature'), parents: [tip('main'), ft] }])
    setHead('main'); setHasFitur(false); setNote(t('Pull Request di-merge ke main setelah review. Branch fitur bisa dihapus.', 'Pull Request merged into main after review. The feature branch can be deleted.'))
  }
  const { ref } = useCanvas(({ ctx: c, W, H }) => {
    const L = 64, gap = Math.min(70, (W - L - 30) / Math.max(commits.length, 6)), yMain = H * 0.38, yF = H * 0.68
    const X = (i: number) => L + i * gap, Y = (b: string) => (b === 'main' ? yMain : yF)
    txt(c, 'main', 12, yMain, C.blue, 'left', 13, 600); if (hasFitur || commits.some(x => x.branch === 'fitur')) txt(c, FB, 12, yF, C.mint, 'left', 13, 600)
    for (const cm of commits) for (const p of cm.parents) {
      const pc = commits[p]; c.strokeStyle = cm.branch === 'fitur' || pc.branch === 'fitur' ? C.mint : C.blue; c.lineWidth = 2.5
      c.beginPath(); c.moveTo(X(p), Y(pc.branch)); c.bezierCurveTo(X(p) + gap / 2, Y(pc.branch), X(cm.id) - gap / 2, Y(cm.branch), X(cm.id), Y(cm.branch)); c.stroke()
    }
    for (const cm of commits) {
      const x = X(cm.id), y = Y(cm.branch), merge = cm.parents.length > 1
      c.fillStyle = '#0a0e16'; c.strokeStyle = cm.branch === 'main' ? C.blue : C.mint; c.lineWidth = 3
      c.beginPath(); c.arc(x, y, merge ? 9 : 7, 0, 7); c.fill(); c.stroke()
      const isHead = cm.id === tip(head) && (cm.branch === head || (head === 'fitur' && cm.id === base))
      if (isHead) txt(c, 'HEAD', x, y - 20, C.sun, 'center', 11, 700)
    }
    const last = commits[commits.length - 1]
    txt(c, t(`${last.id + 1} commit · terakhir: ${last.msg}`, `${last.id + 1} commit${last.id ? 's' : ''} · latest: ${last.msg}`), 12, H - 16, C.soft, 'left', 12)
  }, [commits, head, hasFitur, en])
  return (
    <Lab title={t('Simulator Git: branch, commit, dan merge', 'Git simulator: branch, commit, and merge')} desc={t('Tulis pesan commit, lalu commit. Buat branch fitur, commit di sana, lalu merge kembali ke main lewat Pull Request. Pesan commit diperiksa dengan format Conventional Commits.', 'Write a commit message, then commit. Create a feature branch, commit there, then merge it back into main through a Pull Request. Commit messages are checked against the Conventional Commits format.')}>
      <LabBody>
        <Stage canvasRef={ref} h={280} />
        <Side>
          <label className="mb-2 grid gap-1 text-sm text-soft">{t('Pesan commit', 'Commit message')}
            <input value={msg} onChange={e => { setMsg(e.target.value); setNote(null) }} className="min-h-[42px] rounded-[10px] border border-line2 bg-[#0d1422] px-2.5 font-mono text-[15px] text-ink" />
          </label>
          <p className={`mb-3 text-[13.5px] ${chk.ok ? 'text-mint' : 'text-coral'}`}>{chk.ok ? '✓ ' : '✕ '}{chk.why}</p>
          <Chips className="mb-3">
            <Btn primary onClick={commit}>git commit</Btn>
            <Btn onClick={branch}>{hasFitur ? `git switch ${FB}` : `git switch -c ${FB}`}</Btn>
            <Btn onClick={() => setHead('main')} disabled={head === 'main'}>git switch main</Btn>
            <Btn onClick={merge} disabled={!hasFitur}>{t('Merge PR ke main', 'Merge PR into main')}</Btn>
          </Chips>
          <Chips className="mb-3">{(en ? ['update', 'fix: flatten y_pred so MSE does not broadcast to (n, n)', 'test: ensure predict returns no NaN', 'final'] : ['update', 'fix: ratakan y_pred agar MSE tidak broadcast ke (n, n)', 'test: pastikan predict tanpa NaN', 'final']).map(m => <Btn key={m} small onClick={() => { setMsg(m); setNote(null) }}>{m.length > 22 ? m.slice(0, 22) + '…' : m}</Btn>)}</Chips>
          <Say>{note ?? t(<>Kamu sekarang di branch <b>{head}</b>. Satu branch untuk satu fitur, lalu digabung lewat Pull Request setelah di-review.</>, <>You are now on branch <b>{head === 'fitur' ? FB : head}</b>. One branch per feature, merged through a Pull Request after review.</>)}</Say>
          <Hint>{t('Jenis yang umum: feat (fitur baru), fix (perbaikan bug), test, docs, refactor, chore.', 'Common types: feat (new feature), fix (bug fix), test, docs, refactor, chore.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}

const FILES_EN: string[] = [
  'Main code: must be in Git.',
  'Contains API keys. Never commit it.',
  'Large, frequently changing data; keep it in cloud storage or DVC.',
  'Tests are part of the code.',
  'Model file of hundreds of MB; GitHub rejects files over 100 MB.',
  'The environment can be recreated from pyproject.toml.',
  'Dependency list: others need it to install.',
  'Python cache created automatically.',
  'How to install and results: must exist.',
  'Jupyter automatic copies.',
]
const FILES: [string, boolean, string][] = [
  ['src/linreg/model.py', false, 'Kode utama: wajib masuk Git.'],
  ['.env', true, 'Berisi API key. Jangan pernah di-commit.'],
  ['data/transaksi_2026.csv', true, 'Data besar dan sering berubah; simpan di cloud storage atau DVC.'],
  ['tests/test_model.py', false, 'Test adalah bagian dari kode.'],
  ['models/model_v3.pt', true, 'File model ratusan MB; GitHub menolak file di atas 100 MB.'],
  ['.venv/', true, 'Environment bisa dibuat ulang dari pyproject.toml.'],
  ['pyproject.toml', false, 'Daftar dependency: orang lain butuh ini untuk install.'],
  ['__pycache__/', true, 'Cache Python yang dibuat otomatis.'],
  ['README.md', false, 'Cara install dan hasil: wajib ada.'],
  ['notebooks/.ipynb_checkpoints/', true, 'Salinan otomatis Jupyter.'],
]

/** Kuis .gitignore: klik file yang seharusnya diabaikan. */
export function GitignoreLab() {
  const t = useT()
  const [pick, setPick] = useState<boolean[]>(FILES.map(() => false))
  const [checked, setChecked] = useState(false)
  const score = FILES.filter((f, i) => f[1] === pick[i]).length
  return (
    <Lab title={t('Mana yang masuk .gitignore?', 'What goes in .gitignore?')} desc={t('Klik file atau folder yang seharusnya TIDAK masuk Git, lalu tekan Periksa.', 'Click the files or folders that should NOT go into Git, then press Check.')}>
      <div className="p-5">
        <div className="grid gap-2 sm:grid-cols-2">
          {FILES.map(([f, ign, why], i) => {
            const wrong = checked && pick[i] !== ign
            return (
              <button key={f} type="button" onClick={() => { setPick(p => p.map((v, j) => (j === i ? !v : v))); setChecked(false) }}
                className={`min-h-11 rounded-[10px] border px-3 py-2 text-left font-mono text-[13.5px] transition-colors ${pick[i] ? 'border-coral/60 bg-coral/10 text-ink line-through decoration-coral/70' : 'border-line2 bg-[#0d1422] text-ink'} ${wrong ? 'ring-2 ring-sun' : ''}`}>
                {f}
                {checked && <span className={`mt-1 block font-sans text-[12.5px] no-underline ${pick[i] === ign ? 'text-mint' : 'text-sun'}`} style={{ textDecoration: 'none' }}>{pick[i] === ign ? '✓ ' : '✕ '}{t(why, FILES_EN[i])}</span>}
              </button>
            )
          })}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Btn primary onClick={() => setChecked(true)}>{t('Periksa', 'Check')}</Btn>
          <Btn onClick={() => { setPick(FILES.map(() => false)); setChecked(false) }}>{t('Ulang', 'Reset')}</Btn>
          {checked && <span className={`text-sm font-semibold ${score === FILES.length ? 'text-mint' : 'text-sun'}`}>{t(`${score} dari ${FILES.length} benar`, `${score} of ${FILES.length} correct`)}</span>}
        </div>
      </div>
    </Lab>
  )
}
