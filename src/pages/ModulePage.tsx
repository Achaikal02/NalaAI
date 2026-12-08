import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { MDXProvider } from '@mdx-js/react'
import { findModule, localize, MODULES, type LocalModule } from '../data/modules'
import { homePath, modulePath, setHead, useLang, useT } from '../lib/i18n'
import { CodeBlock } from '../components/mdx/Code'
import NotFound from './NotFound'
import { HeroSurface } from '../components/labs/surface'

const mdxComponents = {
  table: (p: React.TableHTMLAttributes<HTMLTableElement>) => <div className="tbl"><table {...p} /></div>,
  pre: CodeBlock,
}

type Sec = { id: string; short: string; kicker: string }

function useSections(root: React.RefObject<HTMLElement | null>, ready: boolean) {
  const [secs, setSecs] = useState<Sec[]>([])
  const [active, setActive] = useState('')
  useEffect(() => {
    if (!ready || !root.current) return
    const els = [...root.current.querySelectorAll<HTMLElement>('section[data-short]')]
    setSecs(els.map(e => ({ id: e.id, short: e.dataset.short!, kicker: e.dataset.kicker! })))
    const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && setActive(e.target.id)), { rootMargin: '-40% 0px -55% 0px' })
    els.forEach(e => io.observe(e))
    return () => io.disconnect()
  }, [ready, root])
  return { secs, active }
}

function Content({ Comp, onReady }: { Comp: ComponentType; onReady: () => void }) {
  useEffect(() => { onReady() }, [onReady])
  return <MDXProvider components={mdxComponents}><Comp /></MDXProvider>
}

function ComingSoon({ m }: { m: LocalModule }) {
  const t = useT(), lang = useLang()
  return (
    <main className="mx-auto max-w-read px-4 py-20">
      <span className="text-sm font-semibold text-mint">{t('Modul', 'Module')} {m.no} · {m.weeks}</span>
      <h1 className="mb-4 mt-2 font-display text-[clamp(34px,5vw,52px)] font-semibold leading-tight">{m.title}</h1>
      <p className="mb-6 text-lg text-soft">{m.lede}</p>
      <div className="mb-8 flex flex-wrap gap-2">{m.topics.map(t => <span key={t} className="rounded-full border border-line2 bg-panel px-3 py-1 text-sm text-soft">{t}</span>)}</div>
      <p className="rounded-2xl border border-dashed border-line2 bg-bg2 p-5 text-soft">{m.untranslated
        ? <>The English version of this module is being prepared. The full interactive module is already available <Link to={modulePath('id', m.slug)} className="text-blue underline underline-offset-4" hrefLang="id">in Indonesian</Link>.</>
        : t('Versi interaktif modul ini sedang disiapkan.', 'The interactive version of this module is being prepared.')}</p>
      <Link to={homePath(lang)} className="mt-8 inline-block text-blue underline underline-offset-4">← {t('Kembali ke daftar modul', 'Back to all modules')}</Link>
    </main>
  )
}

export default function ModulePage() {
  const { slug } = useParams()
  const lang = useLang(), t = useT()
  const raw = findModule(slug), m = raw ? localize(raw, lang) : undefined
  const loc = useLocation()
  const Comp = useMemo(() => (m?.load ? lazy(m.load) : null), [m?.slug, lang]) // eslint-disable-line react-hooks/exhaustive-deps
  const [ready, setReady] = useState(false)
  const onReady = useCallback(() => setReady(true), [])
  const art = useRef<HTMLElement>(null)
  const { secs, active } = useSections(art, ready)
  const [prog, setProg] = useState(0)
  useEffect(() => { if (m) setHead(lang, loc.pathname, m.title) }, [m?.title, lang, loc.pathname]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setReady(false) }, [slug, lang])
  useEffect(() => {
    const f = () => { const h = document.documentElement; setProg(h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) }
    window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f)
  }, [])
  // gulir ke #anchor setelah konten siap (juga dari hasil pencarian)
  useEffect(() => {
    if (!ready) return
    const id = decodeURIComponent(loc.hash.slice(1))
    if (!id) { window.scrollTo(0, 0); return }
    const t = setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
    return () => clearTimeout(t)
  }, [ready, loc.hash, loc.key])
  // chip aktif di navigasi HP ikut bergeser
  const chips = useRef<HTMLElement>(null)
  useEffect(() => {
    const a = chips.current?.querySelector<HTMLElement>(`[data-id="${active}"]`)
    if (a && chips.current) chips.current.scrollTo({ left: a.offsetLeft - chips.current.clientWidth / 2 + a.clientWidth / 2, behavior: 'smooth' })
  }, [active])
  if (!m) return <NotFound />
  if (!Comp) return <ComingSoon m={m} />
  const prev = MODULES[m.no - 2] && localize(MODULES[m.no - 2], lang), next = MODULES[m.no] && localize(MODULES[m.no], lang)
  return (
    <>
      <section className="relative overflow-hidden border-b border-line">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_80%_at_75%_40%,rgba(71,215,195,.10),transparent_70%)]" />
        <div className="relative mx-auto grid max-w-[1240px] items-center gap-4 px-[max(4vw,16px)] pt-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] md:pt-6">
          <div className="pb-2 md:pb-12">
            <p className="mb-3.5 text-sm text-soft"><b className="font-semibold text-mint">{t(`Modul ${m.no} dari ${MODULES.length}`, `Module ${m.no} of ${MODULES.length}`)}</b> · Nala</p>
            <h1 className="max-w-[12ch] font-display text-[clamp(40px,6.4vw,72px)] font-bold leading-[1.02] tracking-[-0.02em] [text-wrap:balance]">{m.title}</h1>
            <p className="mb-6 mt-4 max-w-[520px] text-lg text-[#c6d0e4]">{m.lede}</p>
            <dl className="flex flex-wrap gap-7 text-sm">
              <div><dt className="text-[12.5px] text-mute">{t('Jadwal saran', 'Suggested pace')}</dt><dd>{m.weeks}</dd></div>
              <div><dt className="text-[12.5px] text-mute">{t('Lab interaktif', 'Interactive labs')}</dt><dd>{m.labs ?? '–'}</dd></div>
              <div><dt className="text-[12.5px] text-mute">{t('Hasil akhir', 'You will build')}</dt><dd>{m.outcome}</dd></div>
            </dl>
          </div>
          <div className="relative -mx-[max(4vw,16px)] h-[320px] md:mx-0 md:h-[480px]">
            <HeroSurface className="absolute inset-0" />
            <p className="pointer-events-none absolute bottom-3 right-4 max-w-[240px] text-right text-xs text-mute">{t('Gradient descent sungguhan di permukaan loss. Seret untuk memutar.', 'Real gradient descent on a loss surface. Drag to rotate.')}</p>
          </div>
        </div>
      </section>
      <div className="fixed left-0 top-14 z-50 h-0.5 bg-gradient-to-r from-blue to-mint" style={{ width: `${prog * 100}%` }} />
      <nav ref={chips} aria-label={t('Bagian modul', 'Module sections')} className="sticky top-14 z-40 flex gap-1.5 overflow-x-auto border-b border-line bg-bg/90 px-[max(4vw,16px)] py-2 backdrop-blur-md [scrollbar-width:none] xl:hidden">
        {secs.map(s => <a key={s.id} data-id={s.id} href={`#${s.id}`} className={`flex-none whitespace-nowrap rounded-full border px-3 py-1.5 text-[13.5px] ${active === s.id ? 'border-line2 bg-panel text-ink' : 'border-transparent text-soft'}`}>{s.short}</a>)}
      </nav>
      <div className="mx-auto max-w-[1240px] px-[max(4vw,16px)] xl:grid xl:grid-cols-[200px_minmax(0,1fr)] xl:gap-10">
        <aside className="hidden xl:block">
          <nav aria-label={t('Daftar isi', 'Contents')} className="sticky top-24 pt-8">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-mute">{t('Modul', 'Module')} {m.no}</p>
            <ol className="space-y-0.5 border-l border-line">
              {secs.map(s => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className={`-ml-px block border-l-2 py-1.5 pl-3.5 text-[14px] leading-snug transition-colors ${active === s.id ? 'border-mint text-ink' : 'border-transparent text-soft hover:text-ink'}`}>
                    <span className="block text-[11.5px] text-mute">{s.kicker}</span>{s.short}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </aside>
        <article ref={art} className="mdx mx-auto w-full max-w-read pb-10">
          <Suspense fallback={<div className="py-32 text-center text-soft">{t('Memuat materi…', 'Loading lesson…')}</div>}>
            <Content Comp={Comp} onReady={onReady} />
          </Suspense>
          <div className="mt-14 grid gap-3 sm:grid-cols-2">
            {prev ? <Link to={modulePath(prev.load ? lang : 'id', prev.slug)} className="rounded-2xl border border-line2 bg-panel p-4 hover:border-blue"><span className="text-xs text-mute">← {t('Sebelumnya', 'Previous')}</span><b className="block font-display">{prev.title}</b></Link> : <span />}
            {next && <Link to={modulePath(next.load || !next.untranslated ? lang : 'id', next.slug)} className="rounded-2xl border border-line2 bg-panel p-4 text-right hover:border-blue"><span className="text-xs text-mute">{t('Selanjutnya', 'Next')} →</span><b className="block font-display">{next.title}</b>{next.untranslated ? <span className="text-xs text-sun">Indonesian only for now</span> : !next.load && <span className="text-xs text-mute">{t('segera', 'coming soon')}</span>}</Link>}
          </div>
        </article>
      </div>
    </>
  )
}
