import { useEffect, useRef } from 'react'
import type { Photo } from './data'
import Pic from './Pic'

type Props = { photos: Photo[]; index: number | null; onIndex: (i: number | null) => void; title: string; theme: string }

/** One photograph at a time. The horizon stays at the same height, so the world changes around it. */
export default function Viewer({ photos, index, onIndex, title, theme }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const close = useRef<HTMLButtonElement>(null)
  const start = useRef<[number, number] | null>(null)
  const open = index !== null

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) {
      d.showModal()
      close.current?.focus()
    }
    if (!open && d.open) d.close()
  }, [open])

  // Have the neighbours ready so the change is instant.
  useEffect(() => {
    if (index === null) return
    for (const k of [1, -1]) new Image().src = `/img/folio/${photos[(index + k + photos.length) % photos.length].id}.webp`
  }, [index, photos])

  const go = (d: number) => index !== null && onIndex((index + d + photos.length) % photos.length)
  const ph = index === null ? null : photos[index]

  return (
    <dialog
      ref={ref}
      className="tm-view"
      data-theme={theme}
      aria-label={ph ? `${title}, photograph ${index! + 1} of ${photos.length}` : title}
      onClose={() => onIndex(null)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(1)
        else if (e.key === 'ArrowLeft') go(-1)
      }}
      onPointerDown={(e) => (start.current = [e.clientX, e.clientY])}
      onPointerUp={(e) => {
        const s = start.current
        start.current = null
        if (!s) return
        const dx = e.clientX - s[0]
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - s[1])) go(dx < 0 ? 1 : -1)
      }}
    >
      {ph && (
        <>
          <div className="tm-view-stage">
            <div key={ph.id} className="tm-view-pic"><Pic ph={{ ...ph, s: 1 }} sizes="100vw" eager /></div>
          </div>
          <div className="tm-view-bar">
            <p aria-live="polite">{ph.caption}<span>{index! + 1} of {photos.length}</span></p>
            <div>
              <button type="button" onClick={() => go(-1)}>Back</button>
              <button type="button" onClick={() => go(1)}>Next</button>
              <button type="button" ref={close} onClick={() => onIndex(null)}>Close</button>
            </div>
          </div>
        </>
      )}
    </dialog>
  )
}
