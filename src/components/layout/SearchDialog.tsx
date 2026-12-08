import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { getEngine, snippet } from '../../lib/search'
import { MODULES } from '../../data/modules'
import { modulePath, useLang, useT } from '../../lib/i18n'

const SUGGEST = ['gradient descent', 'cosine similarity', 'chain rule', 'learning rate', 'cross-entropy', 'Bayes', 'transpose']

function mark(text: string, terms: string[]): ReactNode {
  if (!terms.length) return text
  const re = new RegExp(`(${terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi')
  return text.split(re).map((p, i) => (i % 2 ? <mark key={i} className="rounded bg-sun/25 px-0.5 text-ink">{p}</mark> : p))
}

/** Pencarian lintas modul (Ctrl+K atau /). */
export default function SearchDialog({ onClose }: { onClose: () => void }) {
  const lang = useLang(), t = useT()
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const nav = useNavigate()
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLUListElement>(null)
  useEffect(() => { input.current?.focus(); document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = '' } }, [])
  const results = useMemo(() => {
    if (q.trim().length < 2) return []
    const hits = getEngine(lang).search(q.trim())
    // satu hasil per sub-bagian supaya daftar tidak berulang
    const seen = new Set<string>(), out: typeof hits = []
    for (const h of hits) { const k = `${h.module}:${h.anchor}`; if (seen.has(k)) continue; seen.add(k); out.push(h); if (out.length >= 12) break }
    return out
  }, [q, lang])
  useEffect(() => setSel(0), [q])
  useEffect(() => { list.current?.querySelector(`[data-i="${sel}"]`)?.scrollIntoView({ block: 'nearest' }) }, [sel])
  const go = (i: number) => { const r = results[i]; if (!r) return; nav(`${modulePath(lang, r.slug)}#${r.anchor}`); onClose() }
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') onClose()
    else if (e.key === 'ArrowDown') { e.preventDefault(); setSel(s => Math.min(s + 1, results.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel(s => Math.max(s - 1, 0)) }
    else if (e.key === 'Enter') go(sel)
  }
  const ready = MODULES.filter(m => (lang === 'en' ? m.loadEn : m.load)).length
  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center bg-black/60 px-3 pt-[10vh] backdrop-blur-sm" onMouseDown={onClose} role="dialog" aria-modal="true" aria-label={t('Cari materi', 'Search lessons')}>
      <div className="w-full max-w-[640px] overflow-hidden rounded-2xl border border-line2 bg-panel shadow-2xl" onMouseDown={e => e.stopPropagation()} onKeyDown={onKey}>
        <div className="flex items-center gap-3 border-b border-line px-4">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9aa8c2" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input ref={input} value={q} onChange={e => setQ(e.target.value)} placeholder={t('Cari konsep, rumus, atau istilah…', 'Search concepts, formulas, or terms…')} aria-label={t('Kata kunci', 'Keywords')}
            className="min-h-[56px] flex-1 bg-transparent text-[17px] text-ink outline-none placeholder:text-mute" />
          <kbd className="hidden rounded-md border border-line2 px-1.5 py-0.5 font-mono text-xs text-mute sm:block">Esc</kbd>
        </div>
        <ul ref={list} className="max-h-[60vh] overflow-y-auto p-2">
          {q.trim().length < 2 && (
            <li className="px-3 py-3 text-sm text-soft">
              <p className="mb-2.5">{t('Coba cari:', 'Try searching:')}</p>
              <div className="flex flex-wrap gap-2">{SUGGEST.map(s => <button key={s} onClick={() => setQ(s)} className="rounded-full border border-line2 bg-panel2 px-3 py-1.5 text-[13.5px] text-ink hover:border-blue">{s}</button>)}</div>
              <p className="mt-3 text-xs text-mute">{t(`Mencari di ${ready} modul yang sudah tersedia. Modul baru otomatis ikut terindeks.`, `Searching ${ready} available module${ready === 1 ? '' : 's'}. New modules are indexed automatically.`)}</p>
            </li>
          )}
          {q.trim().length >= 2 && !results.length && <li className="px-3 py-6 text-center text-sm text-soft">{t(`Tidak ada hasil untuk “${q}”. Coba kata lain atau ejaan yang lebih pendek.`, `No results for “${q}”. Try another word or a shorter spelling.`)}</li>}
          {results.map((r, i) => (
            <li key={r.id} data-i={i}>
              <button onMouseEnter={() => setSel(i)} onClick={() => go(i)} className={`w-full rounded-xl px-3 py-2.5 text-left ${i === sel ? 'bg-panel2' : ''}`}>
                <div className="mb-0.5 flex flex-wrap items-center gap-2 text-xs text-mute">
                  <span className="rounded bg-blue/15 px-1.5 py-0.5 font-semibold text-blue">{t('Modul', 'Module')} {r.module}</span>{r.sectionTitle}
                </div>
                <div className="font-medium text-ink">{mark(r.heading, r.terms)}</div>
                <div className="text-[13.5px] leading-snug text-soft">{mark(snippet(r.text, r.terms), r.terms)}</div>
              </button>
            </li>
          ))}
        </ul>
        <div className="flex gap-4 border-t border-line px-4 py-2 text-xs text-mute"><span>↑ ↓ {t('pilih', 'select')}</span><span>Enter {t('buka', 'open')}</span><span>Esc {t('tutup', 'close')}</span></div>
      </div>
    </div>
  )
}
