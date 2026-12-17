import { useEffect, useRef, useState } from 'react'
import { projectBySlug, src, type Frame } from './data'
import Lightbox from './Lightbox'
import { NextProject } from './Tove'

type Mode = 'sheet' | 'selects' | 'sequence'
const MODES: { id: Mode; label: string }[] = [
  { id: 'sheet', label: 'All 14 frames' },
  { id: 'selects', label: 'The selects' },
  { id: 'sequence', label: 'The sequence' },
]

/** A wobbly grease-pencil loop, drawn around a selected frame. */
function Loop({ seed }: { seed: number }) {
  const j = (n: number) => ((Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453) % 1) * 3
  const d = `M ${6 + j(1)} ${50 + j(2)} C ${2 + j(3)} ${14 + j(4)}, ${30 + j(5)} ${4 + j(6)}, ${52 + j(7)} ${5 + j(8)} S ${98 + j(9)} ${18 + j(10)}, ${96 + j(11)} ${52 + j(12)} S ${70 + j(13)} ${97 + j(14)}, ${46 + j(15)} ${95 + j(16)} S ${3 + j(17)} ${80 + j(18)}, ${9 + j(19)} ${42 + j(20)}`
  return (
    <svg className="tm-loop" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

export default function Haar() {
  const p = projectBySlug('haar')!
  const [mode, setMode] = useState<Mode>('sheet')
  const [focus, setFocus] = useState<Frame>(p.frames[0])
  const [open, setOpen] = useState<number | null>(null)
  const [pos, setPos] = useState(0)
  const seq = p.frames.filter((f) => f.seq).sort((a, b) => a.seq! - b.seq!)
  const track = useRef<HTMLOListElement>(null)
  const reduced = typeof window !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

  const goTo = (i: number) => {
    const n = Math.max(0, Math.min(seq.length - 1, i))
    const el = track.current?.children[n] as HTMLElement | undefined
    el?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest', inline: 'center' })
    setPos(n)
  }

  // Keep the counter honest when the sequence is scrolled by touch or trackpad
  useEffect(() => {
    if (mode !== 'sequence' || !track.current) return
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setPos(Number((e.target as HTMLElement).dataset.i))),
      { root: track.current, threshold: 0.6 },
    )
    Array.from(track.current.children).forEach((c) => io.observe(c))
    return () => io.disconnect()
  }, [mode])

  const kept = p.frames.filter((f) => f.seq).length

  return (
    <main className="tm-haar">
      <section className="tm-hero">
        <img src={src('279')} alt="A grey sea meeting a band of pale fog, with no visible horizon." />
        <div className="tm-hero-text">
          <h1>Haar</h1>
          <p>{p.summary}</p>
        </div>
      </section>

      <section className="tm-cs-intro">
        <div className="tm-cs-text">
          <p className="tm-cs-big">
            Haar is the word on this coast for the sea fog that comes in on warm spring days, when the air is warmer than
            the water. It can sit offshore for an afternoon and arrive in ten minutes.
          </p>
          <p>
            The project started as a single picture of the jetty and became a year of early mornings. Most of the work
            was in the edit: deciding which fourteen frames from the year were worth printing, and which eight could tell
            the story in order.
          </p>
        </div>
        <dl className="tm-cs-facts">
          <div><dt>Made</dt><dd>March 2023 to April 2024</dd></div>
          <div><dt>Camera</dt><dd>Medium format film, 6×7</dd></div>
          <div><dt>Printed</dt><dd>14 work prints</dd></div>
          <div><dt>Kept</dt><dd>{kept} in the final sequence</dd></div>
          <div><dt>Shown as</dt><dd>A 32-page book and a wall of eight prints</dd></div>
        </dl>
      </section>

      <section className="tm-edit" aria-labelledby="tm-edit-h">
        <div className="tm-edit-head">
          <h2 id="tm-edit-h">Fourteen frames, eight kept</h2>
          <div className="tm-modes" role="radiogroup" aria-label="View the edit">
            {MODES.map((m) => (
              <button key={m.id} type="button" role="radio" aria-checked={mode === m.id} onClick={() => setMode(m.id)}>
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {mode !== 'sequence' ? (
          <div className={`tm-sheet-wrap is-${mode}`}>
            <ol className="tm-sheet">
              {p.frames.map((fr, i) => {
                const keep = !!fr.seq
                return (
                  <li key={fr.id} className={`${keep ? 'is-keep' : 'is-cut'} ${focus.id === fr.id ? 'is-focus' : ''}`}>
                    <button
                      type="button"
                      onClick={() => setFocus(fr)}
                      aria-pressed={focus.id === fr.id}
                      aria-label={`Frame ${String(i + 1).padStart(2, '0')}, ${keep ? 'kept' : 'cut'}: ${fr.caption}`}
                    >
                      <span className="tm-sheet-img">
                        <span className="tm-sheet-frame" style={{ ['--r' as string]: fr.ratio, width: fr.ratio >= 1 ? '100%' : `${fr.ratio * 100}%` }}>
                          <img src={src(fr.id, 's')} alt="" loading="lazy" />
                          {keep && <Loop seed={i + 1} />}
                        </span>
                      </span>
                      <span className="tm-sheet-n">{String(i + 1).padStart(2, '0')}</span>
                    </button>
                  </li>
                )
              })}
            </ol>
            <aside className="tm-note" aria-live="polite">
              <img src={src(focus.id, 's')} alt={focus.alt} />
              <p className="tm-note-state">{focus.seq ? `Kept, number ${focus.seq} of ${kept} in the sequence` : 'Cut from the sequence'}</p>
              <p className="tm-note-cap">{focus.caption}</p>
              <p>{focus.note}</p>
              <button type="button" className="tm-textbtn" onClick={() => setOpen(p.frames.indexOf(focus))}>
                View full size
              </button>
            </aside>
          </div>
        ) : (
          <div className="tm-seq">
            <ol className="tm-seq-track" ref={track} tabIndex={0} aria-label="The final sequence" onKeyDown={(e) => {
              if (e.key === 'ArrowRight') { e.preventDefault(); goTo(pos + 1) }
              if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(pos - 1) }
            }}>
              {seq.map((fr, i) => (
                <li key={fr.id} data-i={i} style={{ ['--r' as string]: fr.ratio }}>
                  <figure>
                    <img src={src(fr.id)} alt={fr.alt} loading={i < 2 ? 'eager' : 'lazy'} />
                    <figcaption>
                      <span className="tm-seq-cap">{fr.caption}</span>
                      <span className="tm-seq-note">{fr.note}</span>
                    </figcaption>
                  </figure>
                </li>
              ))}
            </ol>
            <div className="tm-seq-ctrl">
              <button type="button" onClick={() => goTo(pos - 1)} disabled={pos === 0}>Previous</button>
              <p aria-live="polite">{pos + 1} of {seq.length}</p>
              <button type="button" onClick={() => goTo(pos + 1)} disabled={pos === seq.length - 1}>Next</button>
            </div>
          </div>
        )}
      </section>

      <NextProject slug="salt-line" />
      <Lightbox frames={p.frames} index={open} onIndex={setOpen} title="Haar" />
    </main>
  )
}
