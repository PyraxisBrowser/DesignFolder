import { useEffect, useState, type FormEvent } from 'react'
import { Link, NavLink, Route, Routes, useLocation, useParams } from 'react-router-dom'
import '@fontsource-variable/archivo/wdth'
import './tove.css'
import { PROJECTS, projectBySlug, src } from './data'
import Lightbox from './Lightbox'
import Haar from './Haar'

function Header() {
  return (
    <header className="tm-header">
      <Link to="/tove" className="tm-name">Tove Marsh</Link>
      <nav aria-label="Portfolio">
        <NavLink to="/tove" end>Work</NavLink>
        <Link to="/tove#about">About</Link>
        <Link to="/tove#commissions">Commissions</Link>
      </nav>
    </header>
  )
}

function Index() {
  const [active, setActive] = useState(PROJECTS[0].slug)
  const current = projectBySlug(active)!
  const { hash } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [hash])
  return (
    <main className="tm-main">
      <section className="tm-index" aria-labelledby="tm-work">
        <div className="tm-index-list">
          <h1 id="tm-work" className="tm-intro">Photographs of weather, water, and the lines people draw across land.</h1>
          <ul>
            {PROJECTS.map((p) => (
              <li key={p.slug}>
                <Link
                  to={`/tove/${p.slug}`}
                  className={`tm-proj ${active === p.slug ? 'is-active' : ''}`}
                  onPointerEnter={() => setActive(p.slug)}
                  onFocus={() => setActive(p.slug)}
                >
                  <span className="tm-proj-title">{p.title}</span>
                  <span className="tm-proj-meta">
                    {p.years}, {p.frames.length} photographs
                    {p.slug === 'haar' && <span className="tm-proj-tag">Case study</span>}
                  </span>
                  <img className="tm-proj-mobile" src={src(p.lead, 's')} alt="" loading="lazy" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <figure className="tm-index-preview" aria-hidden="true">
          {PROJECTS.map((p) => (
            <img key={p.slug} src={src(p.lead)} alt="" className={p.slug === active ? 'is-on' : undefined} />
          ))}
          <figcaption>{current.summary}</figcaption>
        </figure>
      </section>

      <section className="tm-about" id="about" aria-labelledby="tm-about-h">
        <h2 id="tm-about-h">About</h2>
        <div className="tm-about-body">
          <p>
            Tove Marsh photographs the coast and the routes inland from it, working slowly and in series, mostly in the
            first hours of the day. Each project is edited into a short sequence for a book and a wall.
          </p>
          <p>Commissions for editorial, architecture and landscape work are taken twice a year.</p>
        </div>
      </section>

      <Commissions />
    </main>
  )
}

type Enquiry = { name: string; email: string; kind: string; message: string }

function Commissions() {
  const [form, setForm] = useState<Enquiry>({ name: '', email: '', kind: '', message: '' })
  const [errors, setErrors] = useState<Partial<Enquiry>>({})
  const [sent, setSent] = useState(false)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const errs: Partial<Enquiry> = {}
    if (!form.name.trim()) errs.name = 'Enter your name'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) errs.email = 'Enter an email address like name@example.com'
    if (!form.kind) errs.kind = 'Choose the kind of work'
    if (form.message.trim().length < 20) errs.message = 'Tell Tove a little more: at least 20 characters'
    setErrors(errs)
    const first = Object.keys(errs)[0]
    if (first) {
      document.getElementById(`tm-${first}`)?.focus()
      return
    }
    setSent(true)
  }

  const field = (k: keyof Enquiry) => ({
    id: `tm-${k}`,
    value: form[k],
    'aria-invalid': errors[k] ? true : undefined,
    'aria-describedby': errors[k] ? `tm-${k}-err` : undefined,
    onChange: (e: { target: { value: string } }) => {
      setForm({ ...form, [k]: e.target.value })
      if (errors[k]) setErrors({ ...errors, [k]: undefined })
    },
  })

  return (
    <section className="tm-comm" id="commissions" aria-labelledby="tm-comm-h">
      <h2 id="tm-comm-h">Commissions</h2>
      {sent ? (
        <div className="tm-sent" role="status">
          <p className="tm-sent-title">Thanks, {form.name.split(' ')[0]}.</p>
          <p>
            In a real site this enquiry would go to Tove’s inbox. This is a demo, so it stayed in your browser and nothing
            was sent.
          </p>
          <button type="button" className="tm-textbtn" onClick={() => setSent(false)}>Edit the enquiry</button>
        </div>
      ) : (
        <form className="tm-form" onSubmit={submit} noValidate>
          <div className="tm-field">
            <label htmlFor="tm-name">Name</label>
            {errors.name && <p className="tm-err" id="tm-name-err">{errors.name}</p>}
            <input autoComplete="name" {...field('name')} />
          </div>
          <div className="tm-field">
            <label htmlFor="tm-email">Email</label>
            {errors.email && <p className="tm-err" id="tm-email-err">{errors.email}</p>}
            <input type="email" autoComplete="email" {...field('email')} />
          </div>
          <div className="tm-field">
            <label htmlFor="tm-kind">Kind of work</label>
            {errors.kind && <p className="tm-err" id="tm-kind-err">{errors.kind}</p>}
            <select {...field('kind')}>
              <option value="">Choose one</option>
              <option>Editorial</option>
              <option>Architecture</option>
              <option>Book or exhibition</option>
              <option>Print sale</option>
              <option>Something else</option>
            </select>
          </div>
          <div className="tm-field tm-field-wide">
            <label htmlFor="tm-message">What do you have in mind?</label>
            {errors.message && <p className="tm-err" id="tm-message-err">{errors.message}</p>}
            <textarea rows={5} {...field('message')} />
          </div>
          <div className="tm-form-foot">
            <button type="submit" className="tm-btn">Send enquiry</button>
            <p>Demo form. Nothing is sent.</p>
          </div>
        </form>
      )}
    </section>
  )
}

function Gallery() {
  const { slug = '' } = useParams()
  const p = projectBySlug(slug)
  const [open, setOpen] = useState<number | null>(null)
  if (!p) return <NotHere />
  const i = PROJECTS.indexOf(p)
  const next = PROJECTS[(i + 1) % PROJECTS.length]
  return (
    <main className="tm-main">
      <header className="tm-gal-head">
        <h1>{p.title}</h1>
        <p>
          {p.summary} {p.years}.
        </p>
      </header>
      <ul className="tm-gal">
        {p.frames.map((fr, k) => (
          <li key={fr.id} style={{ ['--r' as string]: fr.ratio }}>
            <button type="button" onClick={() => setOpen(k)} aria-label={`Open photograph ${k + 1}: ${fr.caption}`}>
              <img src={src(fr.id, 's')} alt={fr.alt} loading={k < 4 ? 'eager' : 'lazy'} width={720} height={Math.round(720 / fr.ratio)} />
            </button>
            <p>{fr.caption}</p>
          </li>
        ))}
      </ul>
      <NextProject slug={next.slug} />
      <Lightbox frames={p.frames} index={open} onIndex={setOpen} title={p.title} />
    </main>
  )
}

export function NextProject({ slug }: { slug: string }) {
  const p = projectBySlug(slug)!
  return (
    <Link to={`/tove/${p.slug}`} className="tm-next">
      <span>Next project</span>
      <span className="tm-next-title">{p.title}</span>
      <img src={src(p.lead, 's')} alt="" loading="lazy" />
    </Link>
  )
}

function NotHere() {
  return (
    <main className="tm-main tm-nothere">
      <h1>No project at this address.</h1>
      <Link to="/tove">See all work</Link>
    </main>
  )
}

export default function Tove() {
  return (
    <div className="tm">
      <Header />
      <Routes>
        <Route index element={<Index />} />
        <Route path="haar" element={<Haar />} />
        <Route path=":slug" element={<Gallery />} />
      </Routes>
      <footer className="tm-footer">
        <p>Tove Marsh is a fictional photographer. The photographs are by Unsplash contributors, credited under About this demo.</p>
      </footer>
    </div>
  )
}
