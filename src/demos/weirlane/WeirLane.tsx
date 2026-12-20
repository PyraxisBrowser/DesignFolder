import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import '@fontsource-variable/vollkorn/wght.css'
import '@fontsource-variable/atkinson-hyperlegible-next/wght'
import './weirlane.css'
import { ThemeSwitch, useTheme } from '../../lib/theme'
import { SEASONS, seasonOn, type SeasonId } from './almanac'
import Give from './Give'
import Help from './Help'
import Hire from './Hire'
import Home from './Home'
import { Tel } from './parts'
import People from './People'
import Visit from './Visit'
import WhatsOn from './WhatsOn'

const PAGES = [
  { to: 'visit', name: 'First visit' },
  { to: 'whats-on', name: 'What’s on' },
  { to: 'help', name: 'Getting help' },
  { to: 'hire', name: 'Hire a room' },
  { to: 'give', name: 'Give' },
  { to: 'people', name: 'Who to talk to' },
]

export default function WeirLane() {
  const [theme, setTheme] = useTheme('weirlane')
  const [now, setNow] = useState(() => new Date())
  const [preview, setPreview] = useState<SeasonId | null>(null)
  const [menu, setMenu] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const { pathname, hash } = useLocation()
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60000)
    return () => clearInterval(t)
  }, [])
  useEffect(() => setMenu(false), [pathname])
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [pathname, hash])
  useEffect(() => {
    if (!menu) return
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setMenu(false)
      toggle.current?.focus()
    }
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [menu])
  const season = preview ?? seasonOn(now).id
  const s = SEASONS[season]

  return (
    <div className="wl" data-theme={theme} data-bright={s.on !== '#fff' && s.on !== '#ffffff'} style={{ '--season': s.color, '--on-season': s.on, '--lead': s.lead } as CSSProperties}>
      <a className="wl-skip" href="#wl-main">Skip to the page</a>
      <header className="wl-head">
        <Link to="/weir-lane" className="wl-name">Weir Lane Church<small>Aldermere</small></Link>
        <button ref={toggle} type="button" className="wl-menu" aria-expanded={menu} aria-controls="wl-nav" onClick={() => setMenu(!menu)}>{menu ? 'Close' : 'Menu'}</button>
        <nav id="wl-nav" aria-label="Weir Lane Church" data-open={menu}>
          {PAGES.map((p) => <NavLink key={p.to} to={`/weir-lane/${p.to}`}>{p.name}</NavLink>)}
        </nav>
        <ThemeSwitch theme={theme} onTheme={setTheme} className="wl-theme" />
      </header>
      <main id="wl-main" tabIndex={-1}>
        <Routes>
          <Route index element={<Home now={now} season={season} onSeason={setPreview} />} />
          <Route path="visit" element={<Visit />} />
          <Route path="whats-on" element={<WhatsOn now={now} />} />
          <Route path="help" element={<Help now={now} />} />
          <Route path="hire" element={<Hire now={now} />} />
          <Route path="give" element={<Give />} />
          <Route path="people" element={<People />} />
          <Route path="*" element={<div className="wl-title"><h1>This door’s locked</h1><p>There’s no page here. <Link to="/weir-lane">Go back to the front</Link>.</p></div>} />
        </Routes>
      </main>
      <footer className="wl-foot">
        <div><h2>Weir Lane Church</h2><p>Weir Lane, Aldermere, AM4 2QW<br /><Tel /><br /><a href="mailto:hello@weirlane.example">hello@weirlane.example</a></p></div>
        <div><h2>Open</h2><p>Church: 9am to 4pm every day<br />Office: 9am to 4pm, Monday to Friday<br />Sundays: 10am, all welcome</p></div>
        <nav aria-label="More"><Link to="/weir-lane/visit#find">Find us</Link><Link to="/weir-lane/visit#access">Access</Link><Link to="/weir-lane/help#safeguarding">Safeguarding</Link><Link to="/weir-lane/people">Contact</Link></nav>
        <p className="wl-demo">Weir Lane Church, Aldermere and everyone named here are fictional. Their phone numbers are reserved for drama and don’t connect. 999 and Samaritans are real.</p>
      </footer>
    </div>
  )
}
