import type { ReactNode, RefObject } from 'react'

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ')

/** Panel lab interaktif yang melebar keluar kolom bacaan di layar lebar. */
export function Lab({ title, desc, tag = 'Lab', children }: { title: string; desc?: ReactNode; tag?: string; children: ReactNode }) {
  return (
    <figure className="lab not-prose my-8 overflow-hidden rounded-2xl border border-line2 bg-panel shadow-[0_24px_60px_-30px_rgba(0,0,0,.8)]">
      <figcaption className="flex flex-wrap items-baseline gap-3 border-b border-line px-5 py-4">
        <span className="rounded-md bg-mint px-2 py-0.5 text-[12.5px] font-semibold text-bg">{tag}</span>
        <h4 className="font-display text-[17px] font-semibold text-ink">{title}</h4>
        {desc && <p className="w-full text-[14.5px] leading-relaxed text-soft">{desc}</p>}
      </figcaption>
      {children}
    </figure>
  )
}

export function LabBody({ children, one }: { children: ReactNode; one?: boolean }) {
  return <div className={cx('grid', one ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]')}>{children}</div>
}

export function Stage({ canvasRef, h = 360, className, children }: { canvasRef: RefObject<HTMLCanvasElement | null>; h?: number; className?: string; children?: ReactNode }) {
  return (
    <div className={cx('stage relative border-b border-line lg:border-b-0 lg:border-r', className)} style={{ minHeight: h }}>
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" style={{ touchAction: 'pan-y' }} />
      {children}
    </div>
  )
}

export function Side({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('p-5', className)}>{children}</div>
}

export function Slider({ label, value, min, max, step, onChange, display }: {
  label: ReactNode; value: number; min: number; max: number; step: number; onChange: (v: number) => void; display?: ReactNode
}) {
  const p = ((value - min) / (max - min)) * 100
  return (
    <label className="mb-3.5 grid gap-1">
      <span className="flex justify-between gap-3 text-sm text-soft">
        <span>{label}</span>
        <output className="whitespace-nowrap font-mono text-[13.5px] text-ink">{display ?? value}</output>
      </span>
      <input type="range" className="range" min={min} max={max} step={step} value={value}
        style={{ ['--p' as string]: `${p}%` }} onChange={e => onChange(+e.target.value)} />
    </label>
  )
}

export function Readouts({ children }: { children: ReactNode }) {
  return <div className="mb-3.5 mt-1 grid grid-cols-2 gap-2">{children}</div>
}
export function Readout({ label, value, big, sub }: { label: ReactNode; value: ReactNode; big?: boolean; sub?: ReactNode }) {
  return (
    <div className={cx('rounded-[10px] border border-line bg-[#0d1422] px-2.5 py-2', big && 'col-span-2')}>
      <span className="block text-[12.5px] text-mute">{label}</span>
      <b className={cx('whitespace-nowrap font-mono font-medium text-ink', big ? 'text-2xl' : 'text-base')}>{value}</b>
      {sub && <span className="block text-xs text-mute">{sub}</span>}
    </div>
  )
}

export function Btn({ children, onClick, primary, small, active, disabled, className }: {
  children: ReactNode; onClick?: () => void; primary?: boolean; small?: boolean; active?: boolean; disabled?: boolean; className?: string
}) {
  return (
    <button type="button" disabled={disabled} onClick={onClick}
      className={cx('inline-flex items-center justify-center gap-2 rounded-[10px] border font-medium transition-colors disabled:opacity-50',
        small ? 'min-h-9 px-3 py-1.5 text-[13.5px]' : 'min-h-[42px] px-4 py-2 text-[14.5px]',
        primary || active ? 'border-blue bg-blue font-semibold text-bg hover:brightness-110' : 'border-line2 bg-panel2 text-ink hover:border-blue', className)}>
      {children}
    </button>
  )
}

export function Chips({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('flex flex-wrap gap-2', className)}>{children}</div>
}

export function Say({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('min-h-11 rounded-[10px] border border-line bg-[#0d1422] px-3 py-2.5 text-[14.5px] leading-relaxed text-soft [&_b]:text-ink', className)}>{children}</div>
}

export function Hint({ children }: { children: ReactNode }) {
  return <p className="mt-2.5 text-[13px] leading-relaxed text-mute">{children}</p>
}

export function Legend({ items }: { items: [string, string][] }) {
  return (
    <div className="mb-3 flex flex-wrap gap-3.5 text-[13px] text-soft">
      {items.map(([c, l]) => <span key={l}><i className="mr-1.5 inline-block h-2.5 w-2.5 rounded-[3px] align-[-1px]" style={{ background: c }} />{l}</span>)}
    </div>
  )
}

export function Badge({ children, tone = 'ok' }: { children: ReactNode; tone?: 'ok' | 'warn' | 'bad' }) {
  const t = { ok: 'bg-[#173a39] text-mint', warn: 'bg-[#3a3218] text-sun', bad: 'bg-[#3a1b24] text-coral' }[tone]
  return <span className={cx('inline-block rounded-full px-2.5 py-0.5 text-[12.5px] font-semibold', t)}>{children}</span>
}

export function Toggle({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className="mb-3 flex cursor-pointer items-center gap-2.5 text-[14.5px] text-ink">
      <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} className="h-5 w-5 accent-mint" />
      {children}
    </label>
  )
}

export function NumInput({ value, onChange, label, step = 1 }: { value: number | string; onChange: (v: string) => void; label?: string; step?: number }) {
  return (
    <label className="grid gap-1 text-sm text-soft">
      {label && <span>{label}</span>}
      <input type="number" inputMode="decimal" step={step} value={value} onChange={e => onChange(e.target.value)}
        className="min-h-[42px] w-full rounded-[10px] border border-line2 bg-[#0d1422] px-2.5 py-2 text-base text-ink" />
    </label>
  )
}
