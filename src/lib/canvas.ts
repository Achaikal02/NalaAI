import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import type { Ctx } from './draw'

export type Stage = { ctx: Ctx; W: number; H: number }

/**
 * Canvas responsif dengan devicePixelRatio. `draw` selalu memakai closure terbaru,
 * jadi cukup panggil `paint()` dari animasi atau biarkan hook menggambar ulang saat `deps` berubah.
 */
export function useCanvas(draw: (s: Stage) => void, deps: unknown[] = []) {
  const ref = useRef<HTMLCanvasElement>(null)
  const size = useRef({ W: 0, H: 0 })
  const drawRef = useRef(draw)
  drawRef.current = draw
  const paint = useCallback(() => {
    const cv = ref.current
    if (!cv || !size.current.W) return
    const ctx = cv.getContext('2d')!
    const d = Math.min(window.devicePixelRatio || 1, 2)
    ctx.setTransform(d, 0, 0, d, 0, 0)
    ctx.clearRect(0, 0, size.current.W, size.current.H)
    drawRef.current({ ctx, W: size.current.W, H: size.current.H })
  }, [])
  useEffect(() => {
    const cv = ref.current!
    const ro = new ResizeObserver(() => {
      const r = cv.getBoundingClientRect()
      if (!r.width || !r.height) return
      const d = Math.min(window.devicePixelRatio || 1, 2)
      cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d)
      size.current = { W: r.width, H: r.height }
      paint()
    })
    ro.observe(cv)
    return () => ro.disconnect()
  }, [paint])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { paint() }, deps)
  return { ref, paint, size }
}

/** Seret titik di canvas. `pick` mengembalikan id pegangan atau null. */
export function useDrag<K>(ref: RefObject<HTMLCanvasElement | null>, pick: (p: { x: number; y: number }) => K | null, move: (k: K, p: { x: number; y: number }) => void) {
  const pickRef = useRef(pick), moveRef = useRef(move)
  pickRef.current = pick; moveRef.current = move
  useEffect(() => {
    const cv = ref.current!
    let act: K | null = null
    const pos = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
    const down = (e: PointerEvent) => { const p = pos(e); act = pickRef.current(p); if (act !== null) { cv.setPointerCapture(e.pointerId); e.preventDefault(); moveRef.current(act, p) } }
    const mv = (e: PointerEvent) => { const p = pos(e); if (act !== null) moveRef.current(act, p); else cv.style.cursor = pickRef.current(p) !== null ? 'grab' : 'default' }
    const up = () => { act = null }
    cv.style.touchAction = 'none'
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', mv)
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up)
    return () => { cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', mv); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up) }
  }, [ref])
}

/** true selama elemen terlihat di layar; dipakai untuk menghentikan animasi di luar layar. */
export function useVisible(ref: RefObject<Element | null>, margin = '120px') {
  const [vis, setVis] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setVis(e.isIntersecting), { rootMargin: margin })
    io.observe(el)
    return () => io.disconnect()
  }, [ref, margin])
  return vis
}

/** Loop requestAnimationFrame yang hanya berjalan saat `active`. */
export function useRaf(cb: (dt: number, t: number) => void, active: boolean) {
  const cbRef = useRef(cb)
  cbRef.current = cb
  useEffect(() => {
    if (!active) return
    let id = 0, last = 0
    const loop = (t: number) => { id = requestAnimationFrame(loop); const dt = Math.min(64, t - (last || t)); last = t; cbRef.current(dt, t) }
    id = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(id)
  }, [active])
}
