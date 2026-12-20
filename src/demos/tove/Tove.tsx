import { Link, NavLink, Route, Routes, useLocation, useParams } from 'react-router-dom'
import '@fontsource/spectral/400.css'
import '@fontsource/spectral/400-italic.css'
import '@fontsource/spectral/500.css'
import './tove.css'
import { ThemeSwitch, useTheme } from '../../lib/theme'
import About from './About'
import { SERIES, seriesBySlug } from './data'
import Series from './Series'
import Walk from './Walk'

function SeriesRoute({ theme }: { theme: string }) {
  const s = seriesBySlug(useParams().slug)
  if (s) return <Series key={s.slug} s={s} theme={theme} />
  return (
    <main className="tm-lost">
      <h1>There’s nothing hanging here.</h1>
      <Link to="/tove">Back to the walk</Link>
    </main>
  )
}

export default function Tove() {
  const [theme, setTheme] = useTheme('tove')
  const onWalk = /^\/tove\/?$/.test(useLocation().pathname)
  return (
    <div className={`tm ${onWalk ? 'is-walk' : ''}`} data-theme={theme}>
      <header className="tm-head">
        <Link to="/tove" className="tm-name">Tove Marsh</Link>
        <nav aria-label="Tove Marsh">
          <NavLink to="/tove" end>The walk</NavLink>
          {SERIES.map((s) => <NavLink key={s.slug} to={`/tove/${s.slug}`} className="tm-nav-series">{s.title}</NavLink>)}
          <NavLink to="/tove/about">About</NavLink>
          <ThemeSwitch theme={theme} onTheme={setTheme} className="tm-theme" label="Dark wall" />
        </nav>
      </header>
      <Routes>
        <Route index element={<Walk theme={theme} />} />
        <Route path="about" element={<About />} />
        <Route path=":slug" element={<SeriesRoute theme={theme} />} />
      </Routes>
      {!onWalk && (
        <footer className="tm-colophon">
          <nav aria-label="Series">{SERIES.map((s) => <Link key={s.slug} to={`/tove/${s.slug}`}>{s.title}</Link>)}</nav>
          Tove Marsh is a fictional photographer. The photographs are by Unsplash contributors, credited under About this demo.
        </footer>
      )}
    </div>
  )
}
