import { lazy, Suspense, useRef, useState, type ReactNode } from 'react'
import { runPython } from '../../lib/pyodide'
import { fx } from '../../lib/format'
import { useT } from '../../lib/i18n'

const PY_EN: Record<string, string> = {
  'Menyiapkan Python di browser… (sekali saja, ±10–20 detik)': 'Setting up Python in your browser… (one time only, ±10–20 s)',
  'Memuat NumPy…': 'Loading NumPy…',
  'Memuat scikit-learn…': 'Loading scikit-learn…',
  'Pyodide tidak bisa dimuat. Periksa koneksi internet, lalu coba lagi.': 'Pyodide could not be loaded. Check your internet connection, then try again.',
}

const Editor = lazy(() => import('./Editor'))

function useCopy() {
  const t = useT(), [st, setSt] = useState<0 | 1 | 2>(0)
  const label = [t('Salin', 'Copy'), t('Tersalin ✓', 'Copied ✓'), t('Salin manual', 'Copy manually')][st]
  return { label, copy: async (txt: string) => { try { await navigator.clipboard.writeText(txt); setSt(1) } catch { setSt(2) } setTimeout(() => setSt(0), 1600) } }
}
const btn = 'min-h-8 rounded-lg border border-line2 bg-panel2 px-2.5 text-[13px] font-medium text-ink hover:border-blue disabled:opacity-50'

/** Kode Python yang bisa diedit dan dijalankan di browser (Pyodide). */
export function CodeRunner({ title, code }: { title: string; code: string }) {
  const orig = code.replace(/^\n/, '').replace(/\s+$/, '')
  const [src, setSrc] = useState(orig)
  const [out, setOut] = useState<ReactNode>(null)
  const [busy, setBusy] = useState(false)
  const [rev, setRev] = useState(0)
  const { label, copy } = useCopy(), t = useT()
  const srcRef = useRef(src); srcRef.current = src
  async function run() {
    setBusy(true)
    try {
      setOut(<span className="text-mute">{t('Memulai…', 'Starting…')}</span>)
      const r = await runPython(srcRef.current, m => setOut(<span className="text-mute">{t(m, PY_EN[m] ?? m)}</span>))
      setOut(<>{r.out || (r.ok ? t('(tidak ada output)', '(no output)') : '')}{!r.ok && <span className="text-coral">{(r.out ? '\n' : '') + r.err}</span>}{'\n'}<span className="text-mute">— {t('selesai dalam', 'finished in')} {fx(r.ms / 1000, 2)} {t('detik', 's')}</span></>)
    } catch (e) { const msg = String((e as Error).message ?? e); setOut(<span className="text-coral">{t(msg, PY_EN[msg] ?? msg)}</span>) }
    setBusy(false)
  }
  return (
    <div className="not-prose my-6 overflow-hidden rounded-2xl border border-line2 bg-[#0c121e]">
      <div className="flex flex-wrap items-center gap-2 border-b border-line py-2 pl-3.5 pr-2.5 text-[13px] text-mute">
        <span className="mr-auto font-mono">{title}</span>
        <button className={btn} onClick={() => { setSrc(orig); setRev(r => r + 1); setOut(null) }}>Reset</button>
        <button className={btn} onClick={() => copy(srcRef.current)}>{label}</button>
        <button className="min-h-8 rounded-lg border border-blue bg-blue px-3 text-[13px] font-semibold text-bg hover:brightness-110 disabled:opacity-60" disabled={busy} onClick={run}>▶ {t('Jalankan', 'Run')}</button>
      </div>
      <Suspense fallback={<pre className="m-0 overflow-x-auto p-4 font-mono text-[13.5px] leading-relaxed text-[#cdd6ea]">{orig}</pre>}>
        <Editor key={rev} value={src} onChange={setSrc} onRun={run} />
      </Suspense>
      {out !== null && <pre className="m-0 max-h-[340px] overflow-auto whitespace-pre-wrap border-t border-line bg-[#070b12] px-4 py-3 font-mono text-[13px] leading-relaxed text-[#b9f5e8]">{out}</pre>}
    </div>
  )
}

/** Blok kode statis dari Markdown (``` … ```), dengan tombol salin. */
export function CodeBlock(props: React.HTMLAttributes<HTMLPreElement>) {
  const ref = useRef<HTMLPreElement>(null)
  const { label, copy } = useCopy()
  const child = (props.children as { props?: { className?: string } })?.props
  const lang = /language-(\w+)/.exec(child?.className ?? '')?.[1]
  return (
    <div className="not-prose my-6 overflow-hidden rounded-2xl border border-line2 bg-[#0c121e]">
      <div className="flex items-center gap-2 border-b border-line py-2 pl-3.5 pr-2.5 text-[13px] text-mute">
        <span className="mr-auto font-mono">{lang ?? 'code'}</span>
        <button className={btn} onClick={() => copy(ref.current?.innerText ?? '')}>{label}</button>
      </div>
      <pre ref={ref} {...props} className="m-0 overflow-x-auto p-4 font-mono text-[13.5px] leading-relaxed text-[#cdd6ea]" />
    </div>
  )
}
