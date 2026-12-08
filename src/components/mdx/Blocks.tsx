import { useState, type ReactNode } from 'react'
import { useT } from '../../lib/i18n'

/** Satu bagian modul. `id` stabil dipakai untuk TOC, tautan, dan pencarian. */
export function Section({ id, kicker, title, short, children }: { id: string; kicker: string; title: string; short: string; children: ReactNode }) {
  return (
    <section id={id} data-short={short} data-kicker={kicker} className="mdx-section scroll-mt-28 border-t border-line pb-6 pt-16 first:border-t-0 first:pt-6">
      <span className="mb-2.5 inline-block text-[13.5px] font-semibold text-mint">{kicker}</span>
      <h2 className="mb-6 font-display text-[clamp(28px,4vw,40px)] font-semibold leading-tight text-ink [text-wrap:balance]">{title}</h2>
      {children}
    </section>
  )
}

export function Intinya({ children }: { children: ReactNode }) {
  const t = useT()
  return (
    <div className="not-prose mb-7 rounded-2xl border border-blue/30 bg-gradient-to-br from-blue/[.12] to-mint/[.07] px-5 py-4 text-[17px] leading-relaxed text-ink">
      <b className="mb-1 block font-display text-[13.5px] text-blue">{t('Intinya', 'Key idea')}</b>
      {children}
    </div>
  )
}

export function Analogi({ title: tt, children }: { title?: string; children: ReactNode }) {
  const t = useT(), title = tt ?? t('Analogi', 'Analogy')
  return (
    <div className="not-prose my-5 rounded-2xl border border-dashed border-line2 bg-bg2 px-5 py-4 text-[16px] leading-relaxed text-ink">
      <b className="text-sun">{/[.?!]$/.test(title) ? title : title + '.'}</b> {children}
    </div>
  )
}

export function Target({ children }: { children: ReactNode }) {
  return <div className="not-prose my-5 rounded-2xl border border-line2 bg-panel px-5 py-4 leading-relaxed text-ink [&_b]:text-mint">{children}</div>
}

export function Latihan({ title: tt, children }: { title?: string; children: ReactNode }) {
  const t = useT(), title = tt ?? t('Latihan', 'Exercises')
  return (
    <div className="latihan my-7 rounded-2xl border border-line bg-bg2 px-5 py-4">
      <h4 className="mb-2 font-display text-base font-semibold text-sun">{title}</h4>
      {children}
    </div>
  )
}

export function Jawaban({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false), t = useT()
  return (
    <div className="mt-3 border-t border-line pt-2.5">
      <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} className="inline-flex min-h-9 items-center gap-2 text-[14.5px] font-semibold text-mint">
        <span className="grid h-[22px] w-[22px] place-items-center rounded-md bg-[#173a39]">{open ? '−' : '+'}</span>
        {open ? t('Sembunyikan jawaban', 'Hide answers') : t('Lihat jawaban', 'Show answers')}
      </button>
      {open && <div className="jawaban mt-2 text-[15.5px] text-[#cfe8e3]">{children}</div>}
    </div>
  )
}

/** Isian angka dengan pengecekan langsung. */
export function Cek({ ans, tol = 0.01, unit }: { ans: number; tol?: number; unit?: string }) {
  const [v, setV] = useState(''), [res, setRes] = useState<null | boolean | 'empty'>(null), t = useT()
  const go = () => {
    // terima 1.234,5 (id) maupun 1,234.5 (en)
    let w = v.replace(/\s/g, '').replace('−', '-')
    if (/,\d{1,2}$|,\d+$/.test(w) && !/\.\d+$/.test(w)) w = w.replace(/\./g, '').replace(',', '.'); else w = w.replace(/,/g, '')
    const x = parseFloat(w)
    setRes(Number.isNaN(x) ? 'empty' : Math.abs(x - ans) <= tol)
  }
  return (
    <span className="not-prose my-2 flex flex-wrap items-center gap-2">
      <input value={v} onChange={e => setV(e.target.value)} onKeyDown={e => e.key === 'Enter' && go()} inputMode="decimal" placeholder={unit ?? t('jawabanmu', 'your answer')} aria-label={t('Jawaban', 'Answer')}
        className="min-h-[42px] w-[140px] rounded-[10px] border border-line2 bg-[#0d1422] px-2.5 text-base text-ink" />
      <button type="button" onClick={go} className="min-h-9 rounded-[10px] border border-line2 bg-panel2 px-3 text-[13.5px] font-medium hover:border-blue">{t('Cek', 'Check')}</button>
      {res === 'empty' && <span className="text-sm text-soft">{t('Isi angka dulu.', 'Enter a number first.')}</span>}
      {res === true && <span className="text-sm text-mint">{t('Tepat!', 'Correct!')}</span>}
      {res === false && <span className="text-sm text-coral">{t('Belum tepat. Coba hitung ulang langkah demi langkah.', 'Not quite. Try working through it again step by step.')}</span>}
    </span>
  )
}

export type QuizItem = { q: string; o: string[]; a: number; w: string }

export function Quiz({ items, title: tt }: { items: QuizItem[]; title?: string }) {
  const t = useT(), title = tt ?? t('Kuis cepat', 'Quick quiz')
  const [picked, setPicked] = useState<(number | null)[]>(items.map(() => null))
  const done = picked.filter(p => p !== null).length, score = picked.filter((p, i) => p === items[i].a).length
  return (
    <div className="not-prose my-7 overflow-hidden rounded-2xl border border-line2">
      <div className="flex justify-between gap-2.5 bg-panel px-5 py-3 font-display text-[15px] font-semibold">
        {title}<span className="font-sans text-[13px] font-medium text-mute">{done < items.length ? t(`${done} dari ${items.length} terjawab`, `${done} of ${items.length} answered`) : t(`Skor: ${score} dari ${items.length}`, `Score: ${score} of ${items.length}`)}</span>
      </div>
      {items.map((q, i) => (
        <div key={i} className="border-t border-line px-5 py-4">
          <p className="mb-2.5 font-medium text-ink">{i + 1}. {q.q}</p>
          <div className="grid gap-2">
            {q.o.map((o, j) => {
              const p = picked[i], good = p !== null && j === q.a, bad = p === j && j !== q.a
              return (
                <button key={j} type="button" disabled={p !== null} onClick={() => setPicked(s => s.map((x, k) => (k === i ? j : x)))}
                  className={`min-h-11 w-full rounded-[10px] border px-3.5 py-2.5 text-left text-[15px] leading-snug transition-colors ${good ? 'border-mint bg-mint/10' : bad ? 'border-coral bg-coral/10' : 'border-line2 bg-[#0d1422] enabled:hover:border-blue'}`}>
                  {o}
                </button>
              )
            })}
          </div>
          {picked[i] !== null && <p className="mt-2.5 text-[14.5px] text-soft"><b className={picked[i] === q.a ? 'text-mint' : 'text-coral'}>{picked[i] === q.a ? t('Benar.', 'Correct.') : t('Belum tepat.', 'Not quite.')}</b> {q.w}</p>}
        </div>
      ))}
    </div>
  )
}

export function Checklist({ items }: { items: string[] }) {
  const [on, setOn] = useState(items.map(() => false)), t = useT()
  return (
    <div className="not-prose my-4">
      {items.map((t, i) => (
        <label key={i} className="flex cursor-pointer items-start gap-3 py-2 text-ink">
          <input type="checkbox" checked={on[i]} onChange={() => setOn(s => s.map((x, k) => (k === i ? !x : x)))} className="mt-1 h-5 w-5 flex-none accent-mint" />
          <span className={on[i] ? 'text-soft line-through decoration-mint/60' : ''}>{t}</span>
        </label>
      ))}
      <p className="mt-1 text-sm text-mute">{t(`${on.filter(Boolean).length} dari ${items.length} tercentang`, `${on.filter(Boolean).length} of ${items.length} checked`)}</p>
    </div>
  )
}

export function Ideas({ items }: { items: { t: string; d: string; icon: ReactNode }[] }) {
  return (
    <div className="not-prose my-6 grid grid-cols-2 gap-3 md:grid-cols-4">
      {items.map(it => (
        <div key={it.t} className="rounded-2xl border border-line bg-panel p-4">
          <div className="mb-2.5">{it.icon}</div>
          <b className="block font-display text-base">{it.t}</b>
          <p className="mt-1.5 text-sm leading-relaxed text-soft">{it.d}</p>
        </div>
      ))}
    </div>
  )
}

