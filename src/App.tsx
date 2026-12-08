import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useState, useEffect } from 'react'
import TopBar from './components/layout/TopBar'
import SearchDialog from './components/layout/SearchDialog'
import Footer from './components/layout/Footer'
import Home from './pages/Home'
import ModulePage from './pages/ModulePage'
import NotFound from './pages/NotFound'
import { applyLang, browserLang, langOfPath, LangProvider, savedLang, setHead } from './lib/i18n'

export default function App() {
  const [search, setSearch] = useState(false)
  const loc = useLocation(), lang = langOfPath(loc.pathname)
  applyLang(lang)
  // kunjungan pertama ke beranda: ikuti pilihan tersimpan, kalau belum ada ikuti bahasa browser
  useEffect(() => { if (!/\/(modul|module)\//.test(loc.pathname)) setHead(lang, loc.pathname) }, [lang, loc.pathname])
  const [first] = useState(() => loc.pathname === '/' && (savedLang() ?? browserLang()) === 'en')
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = /INPUT|TEXTAREA/.test((e.target as HTMLElement).tagName) || (e.target as HTMLElement).isContentEditable
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) { e.preventDefault(); setSearch(true) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  if (first && loc.pathname === '/') return <Navigate to="/en" replace />
  return (
    <LangProvider value={lang}>
      <TopBar onSearch={() => setSearch(true)} />
      <Routes>
        <Route path="/" element={<Home onSearch={() => setSearch(true)} />} />
        <Route path="/modul/:slug" element={<ModulePage key={'id' + loc.pathname} />} />
        <Route path="/en" element={<Home onSearch={() => setSearch(true)} />} />
        <Route path="/en/module/:slug" element={<ModulePage key={'en' + loc.pathname} />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Footer />
      {search && <SearchDialog onClose={() => setSearch(false)} />}
    </LangProvider>
  )
}
