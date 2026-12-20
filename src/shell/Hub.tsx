import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import '@fontsource/young-serif/400.css'
import '@fontsource-variable/bricolage-grotesque/wdth'
import '@fontsource-variable/big-shoulders-display/wght'
import '@fontsource-variable/newsreader/opsz'
import '@fontsource-variable/archivo/wdth'
import '@fontsource-variable/ibm-plex-sans/wdth'
import '@fontsource-variable/ysabeau-office/wght'
import '@fontsource-variable/gabarito/wght'
import '@fontsource-variable/besley/wght'
import '@fontsource-variable/onest/wght'
import '@fontsource-variable/familjen-grotesk/wght'
import '@fontsource-variable/vollkorn/wght'
import '@fontsource/bowlby-one/400.css'
import '@fontsource/spectral/300.css'
import './hub.css'
import { CATEGORIES, DEMOS, STUDIO_NAME, type DemoMeta } from './demos'
import { SAMPLES } from './samples'
import { ThemeSwitch, useTheme } from '../lib/theme'

function Tile({ demo }: { demo: DemoMeta }) {
  const [x, setX] = useState<number | null>(null)
  const Sample = SAMPLES[demo.id]
  return (
    <li className={`hub-tile is-${demo.id}`}>
      <Link
        to={demo.path}
        onPointerMove={(e) => {
          if (e.pointerType === 'touch') return
          const r = e.currentTarget.getBoundingClientRect()
          setX(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)))
        }}
        onPointerLeave={() => setX(null)}
      >
        <span className="hub-sample" aria-hidden="true"><Sample x={x} /></span>
        <span className="hub-label">
          <span className="hub-name">{demo.name}</span>
          <span className="hub-kind">{demo.kind}</span>
        </span>
      </Link>
    </li>
  )
}

export default function Hub() {
  const [theme, setTheme] = useTheme('hub')
  useEffect(() => {
    document.title = `${STUDIO_NAME}: thirteen working websites to try`
  }, [])

  return (
    <main className="hub" data-theme={theme}>
      <div className="hub-quilt">
        <header className="hub-intro">
          <p className="hub-mark">
            <span className="sb-mark" aria-hidden="true" />
            {STUDIO_NAME}
            <ThemeSwitch theme={theme} onTheme={setTheme} className="hub-theme" />
          </p>
          <h1>Websites you can use, not only look at.</h1>
          <p className="hub-lead">
            Thirteen working samples for thirteen made-up clients. <span className="hub-mouse">Run the pointer across one and it does a little of what the real thing does. </span>
            Open any of them, or <a href="#needs">start from what you need</a>.
          </p>
        </header>
        <ul>
          {DEMOS.map((d) => <Tile key={d.id} demo={d} />)}
        </ul>
      </div>

      <section className="hub-needs" id="needs" aria-labelledby="needs-h">
        <h2 id="needs-h">Start from what you need</h2>
        {CATEGORIES.map((c) => (
          <section key={c.id} aria-labelledby={`need-${c.id}`}>
            <h3 id={`need-${c.id}`}>{c.need}.</h3>
            <ul>
              {DEMOS.filter((d) => d.category === c.id).map((d) => (
                <li key={d.id} className={`is-${d.id}`}>
                  <Link to={d.path}>
                    <strong>{d.name}</strong>
                    <span>{d.pitch}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </section>

      <section className="hub-how" aria-labelledby="hub-how-h">
        <h2 id="hub-how-h">What’s real and what isn’t</h2>
        <div>
          <p>The interfaces are real. Baskets add up, forms check what you type, the boatyard obeys its tides, the paper folds flat and the watch knows when your sun sets.</p>
          <p>The businesses are not. Every brand, person and product is made up. Nothing you type leaves your browser, and no demo asks for payment details.</p>
          <p>Each one has a button called About this demo. It says what to try, what’s simulated, and what a full build would add.</p>
        </div>
      </section>
      <footer className="hub-foot">
        <p>Photographs in Furrow, Tove Marsh and Glassroom are from Unsplash and credited there. Everything else is drawn in code.</p>
      </footer>
    </main>
  )
}
