import { useEffect, useRef } from 'react'
import { src, type Frame } from './data'

type Props = {
  frames: Frame[]
  index: number | null
  onIndex: (i: number | null) => void
  title: string
}

export default function Lightbox({ frames, index, onIndex, title }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const touch = useRef<number | null>(null)
  const open = index !== null

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  if (index === null) return <dialog ref={ref} className="tm-lb" aria-label={title} onClose={() => onIndex(null)} />

  const fr = frames[index]
  const go = (d: number) => onIndex((index + d + frames.length) % frames.length)

  return (
    <dialog
      ref={ref}
      className="tm-lb"
      aria-label={`${title}, photograph ${index + 1} of ${frames.length}`}
      onClose={() => onIndex(null)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(1)
        else if (e.key === 'ArrowLeft') go(-1)
      }}
      onPointerDown={(e) => {
        touch.current = e.clientX
      }}
      onPointerUp={(e) => {
        if (touch.current === null) return
        const dx = e.clientX - touch.current
        touch.current = null
        if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1)
      }}
    >
      <div className="tm-lb-bar">
        <p aria-live="polite">
          {index + 1} / {frames.length}
        </p>
        <button type="button" onClick={() => onIndex(null)} autoFocus>
          Close
        </button>
      </div>
      <figure className="tm-lb-fig">
        <img key={fr.id} src={src(fr.id)} alt={fr.alt} />
        <figcaption>{fr.caption}</figcaption>
      </figure>
      <button type="button" className="tm-lb-nav tm-lb-prev" onClick={() => go(-1)} aria-label="Previous photograph">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 7 12l8 8" /></svg>
      </button>
      <button type="button" className="tm-lb-nav tm-lb-next" onClick={() => go(1)} aria-label="Next photograph">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 4 8 8-8 8" /></svg>
      </button>
    </dialog>
  )
}
