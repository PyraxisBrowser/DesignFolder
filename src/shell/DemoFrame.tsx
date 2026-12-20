import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CATEGORIES, DEMOS, STUDIO_NAME, demoById } from './demos'
import './shell.css'

export default function DemoFrame({ id, children }: { id: string; children: ReactNode }) {
  const demo = demoById(id)
  const index = DEMOS.findIndex((d) => d.id === id)
  const prev = DEMOS[(index - 1 + DEMOS.length) % DEMOS.length]
  const next = DEMOS[(index + 1) % DEMOS.length]
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    document.title = `${demo.name}: ${demo.kind} (${STUDIO_NAME})`
  }, [demo])

  useEffect(() => {
    const d = dialogRef.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <>
      <header className="sb" aria-label={`${STUDIO_NAME} demo bar`}>
        <Link to="/" className="sb-home" aria-label={`${STUDIO_NAME}, front page`}>
          <span className="sb-mark" aria-hidden="true" />
          <span className="sb-name">{STUDIO_NAME}</span>
        </Link>
        <button type="button" className="sb-all" popoverTarget="sb-menu">
          All {DEMOS.length} demos
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>
        </button>
        <div id="sb-menu" className="sb-menu" popover="auto" ref={menuRef}>
          <nav aria-label="All demos" onClick={(e) => (e.target as HTMLElement).closest('a') && menuRef.current?.hidePopover()}>
            {CATEGORIES.map((c) => (
              <div key={c.id}>
                <p>{c.name}</p>
                <ul>
                  {DEMOS.filter((d) => d.category === c.id).map((d) => (
                    <li key={d.id}>
                      <Link to={d.path} aria-current={d.id === id ? 'page' : undefined}>{d.name}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <Link to="/" className="sb-menu-home">Front page</Link>
          </nav>
        </div>
        <p className="sb-current">{demo.kind}</p>
        <nav className="sb-nav" aria-label="Other demos">
          <button type="button" className="sb-about" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label="About this demo">
            About<span className="sb-about-long"> this demo</span>
          </button>
          <Link to={prev.path} className="sb-step" aria-label={`Previous demo: ${prev.name}`}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 5 8l5 5" /></svg>
          </Link>
          <Link to={next.path} className="sb-step" aria-label={`Next demo: ${next.name}`}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5" /></svg>
          </Link>
        </nav>
      </header>

      {children}

      <dialog
        ref={dialogRef}
        className="sb-drawer"
        aria-labelledby="sb-drawer-title"
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === dialogRef.current) setOpen(false)
        }}
      >
        <div className="sb-drawer-inner">
          <div className="sb-drawer-head">
            <p className="sb-drawer-kind">{demo.kind}</p>
            <button type="button" className="sb-close" onClick={() => setOpen(false)}>
              Close
            </button>
          </div>
          <h2 id="sb-drawer-title">{demo.name}</h2>
          <p className="sb-drawer-pitch">{demo.pitch}</p>
          <section>
            <h3>Try this</h3>
            <ul>{demo.tryThis.map((t) => <li key={t}>{t}</li>)}</ul>
          </section>
          <section>
            <h3>What it shows</h3>
            <ul>{demo.shows.map((t) => <li key={t}>{t}</li>)}</ul>
          </section>
          <section>
            <h3>What’s simulated</h3>
            <ul>{demo.simulated.map((t) => <li key={t}>{t}</li>)}</ul>
          </section>
          <section>
            <h3>A real build would add</h3>
            <ul>{demo.realBuild.map((t) => <li key={t}>{t}</li>)}</ul>
          </section>
          {demo.credits && <p className="sb-credits">{demo.credits}</p>}
          <div className="sb-drawer-foot">
            <Link to={next.path} onClick={() => setOpen(false)}>
              Next: {next.name}
            </Link>
            <Link to="/" onClick={() => setOpen(false)}>
              All demos
            </Link>
          </div>
        </div>
      </dialog>
    </>
  )
}
