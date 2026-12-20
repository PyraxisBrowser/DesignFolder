import { useState } from 'react'
import { Link } from 'react-router-dom'
import { EDIT, SERIES, photo, type Photo, type Series as S } from './data'
import Pic from './Pic'
import Viewer from './Viewer'

function Plate({ ph, sizes, onOpen }: { ph: Photo; sizes: string; onOpen: () => void }) {
  return (
    <figure>
      <button type="button" onClick={onOpen} aria-label={`Open photograph: ${ph.caption}`}><Pic ph={ph} sizes={sizes} /></button>
      <figcaption>{ph.caption}</figcaption>
    </figure>
  )
}

export default function Series({ s, theme }: { s: S; theme: string }) {
  const [open, setOpen] = useState<number | null>(null)
  const lead = photo(s.lead)
  const next = SERIES[(SERIES.indexOf(s) + 1) % SERIES.length]
  const show = (id: string) => () => setOpen(s.photos.findIndex((x) => x.id === id))

  return (
    <main className="tm-series">
      <header className="tm-lead" style={{ ['--h' as string]: lead.h, ['--r' as string]: lead.ratio }}>
        <img src={`/img/folio/${lead.id}.webp`} alt={lead.alt} />
        <h1>{s.title}</h1>
      </header>
      <div className="tm-say">
        <p>{s.years}</p>
        <div>{s.text.map((t) => <p key={t}>{t}</p>)}</div>
      </div>

      <div className="tm-plates">
        {s.plates.map((pl, i) => {
          if (pl.kind === 'words') return <p key={i} className="tm-words">{pl.text}</p>
          if (pl.kind === 'pair') {
            const [a, b] = pl.ids.map(photo)
            // Two prints of equal width, lowered until their horizons agree.
            const top = Math.max(a.h / a.ratio, b.h / b.ratio)
            return (
              <div key={i} className="tm-pair">
                {[a, b].map((ph) => (
                  <div key={ph.id} style={{ ['--drop' as string]: `${((top - ph.h / ph.ratio) * 100).toFixed(2)}%` }}>
                    <Plate ph={ph} sizes="50vw" onOpen={show(ph.id)} />
                  </div>
                ))}
              </div>
            )
          }
          return (
            <div key={i} className={`tm-plate is-${pl.kind} ${photo(pl.id).ratio < 1 ? 'is-upright' : ''}`}>
              <Plate ph={photo(pl.id)} sizes={pl.kind === 'full' ? '100vw' : '70vw'} onOpen={show(pl.id)} />
            </div>
          )
        })}
      </div>

      {s.slug === 'haar' && <Edit />}

      <nav className="tm-next" aria-label="More work">
        <Link to={`/tove/${next.slug}`}>
          <Pic ph={photo(next.lead)} sizes="40vw" />
          <span>Next, {next.title}</span>
        </Link>
        <Link to="/tove">Back to the walk</Link>
      </nav>
      <Viewer photos={s.photos} index={open} onIndex={setOpen} title={s.title} theme={theme} />
    </main>
  )
}

/** A wobbly grease-pencil loop. */
function Loop({ seed }: { seed: number }) {
  const j = (n: number) => ((Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453) % 1) * 3
  const d = `M${6 + j(1)} ${50 + j(2)}C${2 + j(3)} ${14 + j(4)} ${30 + j(5)} ${4 + j(6)} ${52 + j(7)} ${5 + j(8)}S${98 + j(9)} ${18 + j(10)} ${96 + j(11)} ${52 + j(12)}S${70 + j(13)} ${97 + j(14)} ${46 + j(15)} ${95 + j(16)}S${3 + j(17)} ${80 + j(18)} ${9 + j(19)} ${42 + j(20)}`
  return <svg className="tm-loop" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d={d} /></svg>
}

function Edit() {
  const [on, setOn] = useState(4)
  const e = EDIT[on]
  const ph = photo(e.id)
  return (
    <section className="tm-edit" aria-labelledby="tm-edit-h">
      <div className="tm-edit-say">
        <h2 id="tm-edit-h">I printed fourteen of these and hung eight.</h2>
        <p>The ones with a ring stayed. Pick any frame and I’ll tell you why, or why not.</p>
      </div>
      <ol className="tm-sheet">
        {EDIT.map((x, i) => {
          const f = photo(x.id)
          return (
            <li key={x.id} className={x.kept ? 'is-kept' : undefined}>
              <button type="button" aria-pressed={i === on} aria-label={`Frame ${i + 1}, ${x.kept ? 'kept' : 'left out'}: ${f.caption}`} onClick={() => setOn(i)}>
                <span style={{ aspectRatio: f.ratio, width: f.ratio < 1 ? '50%' : '100%' }}>
                  <img src={`/img/folio/${x.id}-s.webp`} alt="" loading="lazy" />
                  {x.kept && <Loop seed={i + 1} />}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
      <div className="tm-verdict">
        <img key={ph.id} src={`/img/folio/${ph.id}.webp`} alt={ph.alt} loading="lazy" style={{ aspectRatio: ph.ratio }} />
        <p aria-live="polite">
          <span>{ph.caption}. {e.kept ? 'Kept.' : 'Left out.'}</span> {e.note}
        </p>
      </div>
    </section>
  )
}
