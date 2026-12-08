import { Link } from 'react-router-dom'
import { LAYERS, MODULES, layerDesc, localize } from '../data/modules'
import { modulePath, useLang, useT } from '../lib/i18n'
import { HeroSurface } from '../components/labs/surface'
import { NalaLogo } from '../components/brand/NalaLogo'

const LAYER_COL: Record<string, string> = { Fondasi: '#7aa2ff', Model: '#b49cff', Aplikasi: '#47d7c3', Produksi: '#ffcf6b' }

export default function Home({ onSearch }: { onSearch: () => void }) {
  const lang = useLang(), t = useT()
  const L = MODULES.map(m => localize(m, lang))
  const ready = L.filter(m => m.load)
  const labs = MODULES.reduce((s, m) => s + (m.labs ?? 0), 0)
  return (
    <main>
      <section className="relative overflow-hidden border-b border-line">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_70%_at_72%_45%,rgba(122,162,255,.12),transparent_70%)]" />
        <div className="relative mx-auto grid max-w-[1240px] items-center gap-2 px-[max(4vw,16px)] pt-12 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:pt-4">
          <div className="pb-4 md:pb-14">
            <p className="mb-4 text-sm text-soft"><b className="font-semibold text-mint">{t('Kurikulum 12 minggu', '12-week curriculum')}</b> · {t('gratis dan interaktif', 'free and interactive')}</p>
            <h1 className="text-ink"><NalaLogo className="h-[clamp(44px,6.4vw,76px)] w-auto" strokeWidth={12} /><span className="mt-4 block font-display text-[clamp(22px,2.6vw,30px)] font-semibold leading-tight tracking-[-0.01em] text-soft">{t('Belajar AI engineering dari nol sampai produksi', 'Learn AI engineering from zero to production')}</span></h1>
            <p className="mb-7 mt-5 max-w-[540px] text-lg text-[#c6d0e4]">{t('Sepuluh modul yang menjelaskan cara kerja AI dari dalam: intuisi dulu, lalu hitungan manual, simulasi yang bisa kamu putar, dan kode yang benar-benar berjalan.', 'Ten modules that explain how AI works from the inside: intuition first, then hand calculations, simulations you can play with, and code that actually runs.')}</p>
            <div className="flex flex-wrap gap-3">
              <Link to={modulePath(lang, (ready[0] ?? L[0]).slug)} className="inline-flex min-h-12 items-center rounded-xl bg-blue px-5 font-semibold text-bg hover:brightness-110">{t('Mulai Modul 1 →', 'Start Module 1 →')}</Link>
              <button onClick={onSearch} className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-line2 bg-panel px-5 text-ink hover:border-blue">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>{t('Cari materi', 'Search lessons')}
              </button>
            </div>
            <dl className="mt-9 grid max-w-[460px] grid-cols-3 gap-3">
              {[[String(MODULES.length), t('modul', 'modules')], ['12', t('minggu', 'weeks')], [String(labs), t('lab interaktif', 'interactive labs')]].map(([v, l]) => (
                <div key={l} className="rounded-2xl border border-line bg-panel/70 px-4 py-3"><dd className="font-display text-2xl font-semibold">{v}</dd><dt className="text-[13px] text-mute">{l}</dt></div>
              ))}
            </dl>
          </div>
          <div className="relative -mx-[max(4vw,16px)] h-[340px] md:mx-0 md:h-[560px]">
            <HeroSurface className="absolute inset-0" />
            <p className="pointer-events-none absolute bottom-3 right-4 max-w-[250px] text-right text-xs text-mute">{t('Bola menuruni permukaan loss dengan gradient descent dan momentum. Seret untuk memutar.', 'A ball rolling down a loss surface with gradient descent and momentum. Drag to rotate.')}</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1240px] px-[max(4vw,16px)] pt-16">
        <h2 className="mb-2 font-display text-[clamp(28px,4vw,40px)] font-semibold">{t('Untuk siapa', 'Who it is for')}</h2>
        <p className="mb-8 max-w-[720px] text-soft">{t('Untuk siapa saja yang ingin belajar AI engineering dari awal: memahami cara model belajar, membangunnya sendiri, sampai menjalankannya di produksi. Cocok untuk mahasiswa, programmer yang ingin pindah ke AI, atau siapa pun yang sudah memakai library AI tapi ingin paham isinya.', 'For anyone who wants to learn AI engineering from the ground up: understand how models learn, build them yourself, and run them in production. A good fit for students, programmers moving into AI, or anyone who already uses AI libraries but wants to understand what is inside them.')}</p>
        <div className="grid gap-4 md:grid-cols-3">
          {t([
            ['Yang perlu kamu bawa', ['Python dasar: variabel, fungsi, list, perulangan', 'Matematika SMA: aljabar dan fungsi', 'Laptop atau HP dengan browser modern']],
            ['Yang tidak perlu', ['Kalkulus atau aljabar linear tingkat kuliah: dibangun ulang dari intuisi di Modul 1', 'Pengalaman machine learning sebelumnya', 'GPU atau instalasi apa pun untuk mulai: kode berjalan di browser']],
            ['Yang kamu dapat', ['Paham matematika di balik model, bukan hanya memanggil fungsi', 'Mini-project di setiap modul untuk portofolio', 'Jalur lengkap: model, LLM, RAG, agent, sampai deployment dan monitoring']],
          ], [
            ['What to bring', ['Basic Python: variables, functions, lists, loops', 'High-school math: algebra and functions', 'A laptop or phone with a modern browser']],
            ['What you do not need', ['University-level calculus or linear algebra: rebuilt from intuition in Module 1', 'Prior machine learning experience', 'A GPU or any installation to get started: code runs in the browser']],
            ['What you get', ['The math behind models, not just function calls', 'A mini-project in every module for your portfolio', 'The full path: models, LLMs, RAG, agents, through deployment and monitoring']],
          ]).map(([t, items]) => (
            <div key={t as string} className="rounded-2xl border border-line bg-panel p-5">
              <b className="mb-3 block font-display text-lg">{t}</b>
              <ul className="space-y-2 text-[15px] leading-relaxed text-soft">{(items as string[]).map(i => <li key={i} className="flex gap-2.5"><span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-mint" />{i}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1240px] px-[max(4vw,16px)] pt-16">
        <h2 className="mb-2 font-display text-[clamp(28px,4vw,40px)] font-semibold">{t('Peta kurikulum', 'Curriculum map')}</h2>
        <p className="mb-10 max-w-[640px] text-soft">{t(<>Empat lapisan, masing-masing dibangun di atas lapisan sebelumnya. {MODULES.filter(m => m.load).length} dari {MODULES.length} modul sudah tersedia dalam versi interaktif; sisanya menyusul.</>, <>Four layers, each built on the one before. {ready.length} of {MODULES.length} modules are available in English so far; {MODULES.filter(m => m.load).length - ready.length > 0 ? `${MODULES.filter(m => m.load).length - ready.length} more are available in Indonesian, and the rest are on the way.` : 'the rest are on the way.'}</>)}</p>
        <div className="space-y-12">
          {LAYERS.map(layer => {
            const mods = L.filter(m => m.layer === layer.name), col = LAYER_COL[layer.name]
            return (
              <div key={layer.name} className="grid gap-5 lg:grid-cols-[220px_minmax(0,1fr)]">
                <div>
                  <h3 className="flex items-center gap-2.5 font-display text-xl font-semibold"><i className="h-3 w-3 rounded-full" style={{ background: col }} />{lang === 'en' ? mods[0]?.layerLabel ?? layer.name : layer.name}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-soft">{layerDesc(layer.name, lang)}</p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {mods.map(m => {
                    const card = (
                      <>
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <span className="grid h-9 w-9 place-items-center rounded-xl font-display text-[15px] font-semibold" style={{ background: `${col}22`, color: col }}>{m.no}</span>
                          {m.load ? <span className="rounded-full bg-mint/15 px-2.5 py-0.5 text-xs font-semibold text-mint">{t('Tersedia', 'Available')} · {m.labs} lab{lang === 'en' && m.labs !== 1 ? 's' : ''}</span> : m.untranslated ? <span className="rounded-full bg-sun/15 px-2.5 py-0.5 text-xs font-semibold text-sun">Indonesian only · {m.labs} labs</span> : <span className="rounded-full bg-panel2 px-2.5 py-0.5 text-xs text-mute">{t('Segera', 'Coming soon')}</span>}
                        </div>
                        <h4 className="font-display text-lg font-semibold leading-snug">{m.title}</h4>
                        <p className="mb-3 mt-1 text-[13px] text-mute">{m.weeks} · {m.outcome}</p>
                        <div className="flex flex-wrap gap-1.5">{m.topics.slice(0, 4).map(t => <span key={t} className="rounded-md bg-bg2 px-2 py-0.5 text-xs text-soft">{t}</span>)}</div>
                      </>
                    )
                    return m.load || m.untranslated
                      ? <Link key={m.no} to={m.load ? modulePath(lang, m.slug) : modulePath('id', m.slug)} className="group rounded-2xl border border-line2 bg-panel p-5 transition hover:-translate-y-0.5 hover:border-blue hover:shadow-[0_20px_50px_-25px_rgba(122,162,255,.5)]">{card}</Link>
                      : <Link key={m.no} to={modulePath(lang, m.slug)} className="rounded-2xl border border-line bg-panel/50 p-5 opacity-80 hover:opacity-100">{card}</Link>
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <section className="mx-auto max-w-[1240px] px-[max(4vw,16px)] pt-20">
        <h2 className="mb-8 font-display text-[clamp(26px,3.5vw,34px)] font-semibold">{t('Cara belajar yang disarankan', 'How to study')}</h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {t([
            ['Satu bagian per sesi', 'Sekitar 30–45 menit. Hitung ulang contoh angkanya dengan tangan; bagian inilah yang membuat konsepnya menempel.'],
            ['Tebak, lalu putar', 'Sebelum menggeser slider di lab, tebak dulu apa yang akan terjadi. Kejutan adalah tanda kamu sedang belajar.'],
            ['Jalankan dan ubah kodenya', 'Kode Python berjalan langsung di browser. Ubah angkanya, rusak kodenya, lalu perbaiki.'],
          ], [
            ['One section per session', 'About 30–45 minutes. Redo the worked numbers by hand; that is what makes the ideas stick.'],
            ['Predict, then play', 'Before you move a slider in a lab, guess what will happen. Surprise is a sign you are learning.'],
            ['Run and change the code', 'The Python code runs right in your browser. Change the numbers, break the code, then fix it.'],
          ]).map(([t, d], i) => (
            <li key={t} className="rounded-2xl border border-line bg-panel p-5">
              <span className="mb-3 grid h-8 w-8 place-items-center rounded-lg bg-panel2 text-sm font-semibold text-blue">{i + 1}</span>
              <b className="block font-display text-lg">{t}</b>
              <p className="mt-1.5 text-[15px] leading-relaxed text-soft">{d}</p>
            </li>
          ))}
        </ol>
      </section>
    </main>
  )
}
