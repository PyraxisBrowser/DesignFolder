import { useEffect, useRef } from 'react'

export type Paint = { ctx: CanvasRenderingContext2D; w: number; h: number; dt: number; ink: string; pale: string; hot: string; wall: string; floor: string }

/**
 * Runs `draw` while the canvas can be seen. `w` and `h` are CSS pixels; `dt` is seconds, or 0 for a still.
 * Colours come from the page, so dark mode needs no extra code in the drawings.
 */
export function useCanvas(draw: (p: Paint) => void, still: boolean, key: unknown) {
  const ref = useRef<HTMLCanvasElement>(null)
  const fn = useRef(draw)
  fn.current = draw
  useEffect(() => {
    const el = ref.current!
    const ctx = el.getContext('2d')!
    let raf = 0
    let last = 0
    let on = false
    const paint = (dt: number) => {
      const w = el.clientWidth
      const h = el.clientHeight
      if (!w || !h) return
      const k = Math.min(2, devicePixelRatio)
      if (el.width !== Math.round(w * k) || el.height !== Math.round(h * k)) {
        el.width = Math.round(w * k)
        el.height = Math.round(h * k)
      }
      ctx.setTransform(k, 0, 0, k, 0, 0)
      ctx.clearRect(0, 0, w, h)
      const css = getComputedStyle(el)
      const v = (n: string) => css.getPropertyValue(n).trim()
      fn.current({ ctx, w, h, dt, ink: v('--ink'), pale: v('--pale'), hot: v('--hot'), wall: v('--wall'), floor: v('--floor') })
    }
    const tick = (t: number) => {
      paint(Math.min(0.05, last ? (t - last) / 1000 : 0))
      last = t
      raf = requestAnimationFrame(tick)
    }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting === on) return
      on = e.isIntersecting
      cancelAnimationFrame(raf)
      last = 0
      if (!on) return
      if (still) paint(0)
      else raf = requestAnimationFrame(tick)
    })
    io.observe(el)
    const ro = new ResizeObserver(() => paint(0))
    ro.observe(el)
    // Stills need a nudge when the model or the theme changes under them.
    const nudge = () => still && paint(0)
    addEventListener('vl-paint', nudge)
    const mo = new MutationObserver(nudge)
    mo.observe(el.closest('[data-theme]')!, { attributeFilter: ['data-theme'] })
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
      mo.disconnect()
      removeEventListener('vl-paint', nudge)
    }
  }, [still, key])
  return ref
}
