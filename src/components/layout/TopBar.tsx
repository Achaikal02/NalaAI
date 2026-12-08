import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { MODULES, localize } from '../../data/modules'
import { NalaLogo } from '../brand/NalaLogo'
import { homePath, modulePath, saveLang, switchPath, useLang, useT } from '../../lib/i18n'

export default function TopBar({ onSearch }: { onSearch: () => void }) {
  const [open, setOpen] = useState(false)
  const loc = useLocation(), nav = useNavigate(), lang = useLang(), t = useT()
  const L = MODULES.map(m => localize(m, lang))
  const cur = L.find(m => loc.pathname.endsWith(`/${m.slug}`))
  const other = lang === 'en' ? 'id' : 'en'
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', close); return () => document.removeEventListener('mousedown', close)
  }, [])
  useEffect(() => setOpen(false), [loc.pathname])
  const mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-bg/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1240px] items-center gap-2 px-[max(4vw,16px)]">
        <Link to={homePath(lang)} aria-label={t('Nala, beranda', 'Nala, home')} className="flex min-w-0 items-center gap-2.5 whitespace-nowrap font-display text-[15px] font-semibold text-ink">
          <NalaLogo className="h-[18px] w-auto" strokeWidth={15} />
        </Link>
        <div className="ml-auto flex items-center gap-2" ref={box}>
          <button onClick={onSearch} aria-label={t('Cari materi', 'Search lessons')}
            className="flex min-h-10 items-center gap-2 rounded-full border border-line bg-panel px-3.5 text-sm text-soft hover:border-blue">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            <span className="hidden sm:inline">{t('Cari', 'Search')}</span>
            <kbd className="hidden rounded border border-line2 px-1.5 font-mono text-[11px] text-mute md:inline">{mac ? '⌘' : 'Ctrl'} K</kbd>
          </button>
          <Link to={switchPath(loc.pathname, loc.hash, other)} onClick={() => saveLang(other)} hrefLang={other} lang={other}
            aria-label={other === 'en' ? 'Read in English' : 'Baca dalam bahasa Indonesia'} title={other === 'en' ? 'English' : 'Bahasa Indonesia'}
            className="flex min-h-10 items-center rounded-full border border-line bg-panel px-3 font-mono text-[13px] font-semibold text-soft hover:border-blue hover:text-ink">
            {other.toUpperCase()}
          </Link>
          <div className="relative">
            <button onClick={() => setOpen(o => !o)} aria-expanded={open} aria-haspopup="menu"
              className="flex min-h-10 items-center gap-2 whitespace-nowrap rounded-full border border-line bg-panel px-3.5 text-sm hover:border-blue">
              {cur ? <><span className="hidden text-soft sm:inline">{t('Modul', 'Module')} {cur.no}</span><b className="max-w-[30vw] truncate font-semibold sm:max-w-none">{cur.short}</b></> : <b className="font-semibold">{t('Modul', 'Modules')}</b>}
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
            </button>
            {open && (
              <nav role="menu" className="absolute right-0 top-12 w-[min(340px,90vw)] rounded-2xl border border-line2 bg-panel p-1.5 shadow-2xl">
                <button onClick={() => nav(homePath(lang))} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-soft hover:bg-panel2">← {t('Semua modul', 'All modules')}</button>
                {L.map(m => (
                  <button key={m.no} role="menuitem" disabled={!m.load && !m.untranslated} onClick={() => nav(m.load ? modulePath(lang, m.slug) : modulePath('id', m.slug))}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm ${m.load || m.untranslated ? 'text-ink hover:bg-panel2' : 'cursor-default text-mute'}`}>
                    <span className={`grid h-[26px] w-[26px] flex-none place-items-center rounded-lg text-xs font-semibold ${cur?.no === m.no ? 'bg-blue text-bg' : 'bg-[#1d2940]'}`}>{m.no}</span>
                    {m.title}{m.untranslated ? <small className="ml-auto whitespace-nowrap text-xs text-sun">ID only</small> : !m.load && <small className="ml-auto text-xs">{t('segera', 'soon')}</small>}
                  </button>
                ))}
              </nav>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
