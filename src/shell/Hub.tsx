import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import '@fontsource/young-serif/400.css'
import '@fontsource-variable/bricolage-grotesque/wdth'
import '@fontsource-variable/big-shoulders-display/wght'
import '@fontsource-variable/newsreader/opsz'
import '@fontsource-variable/archivo/wdth'
import '@fontsource-variable/ibm-plex-sans/wdth'
import './hub.css'
import { DEMOS, STUDIO_NAME } from './demos'
import Packet from '../demos/furrow/Packet'
import { seedBySlug } from '../demos/furrow/data'

function TalusFrag() {
  return <img className="hf-talus" src="/img/talus-lamp.webp" alt="" width={480} height={544} />
}

function FurrowFrag() {
  return (
    <div className="hf-furrow" aria-hidden="true">
      <Packet seed={seedBySlug('beetroot-chioggia')!} className="hf-pk hf-pk-1" />
      <Packet seed={seedBySlug('tomato-black-krim')!} className="hf-pk hf-pk-2" />
      <Packet seed={seedBySlug('nasturtium-empress-of-india')!} className="hf-pk hf-pk-3" />
    </div>
  )
}

function LowbandFrag() {
  return (
    <div className="hf-lowband" aria-hidden="true">
      <span className="hf-lb-num">95.1</span>
      <span className="hf-lb-ticks" />
    </div>
  )
}

function ToveFrag() {
  return (
    <div className="hf-tove" aria-hidden="true">
      <img src="/img/folio/279-s.webp" alt="" />
      <img src="/img/folio/728-s.webp" alt="" />
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <path d="M 6 52 C 2 15, 31 4, 53 6 S 99 19, 96 51 S 70 97, 46 95 S 3 81, 9 42" />
      </svg>
    </div>
  )
}

function GlassFrag() {
  return (
    <div className="hf-glass" aria-hidden="true">
      <img src="/img/lens/670-s.webp" alt="" />
      <span style={{ width: '68.6%', height: '68.6%', borderColor: '#1f6bff' }} />
      <span style={{ width: '48%', height: '48%', borderColor: '#0f9e66' }} />
      <span style={{ width: '28.2%', height: '28.2%', borderColor: '#ff5b14' }} />
    </div>
  )
}

const FRAGS: Record<string, () => React.JSX.Element> = {
  talus: TalusFrag,
  furrow: FurrowFrag,
  lowband: LowbandFrag,
  tove: ToveFrag,
  glassroom: GlassFrag,
}

export default function Hub() {
  useEffect(() => {
    document.title = `${STUDIO_NAME}: five working website demos`
  }, [])

  return (
    <main className="hub">
      <header className="hub-top">
        <p className="hub-mark">
          <span className="sb-mark" aria-hidden="true" />
          {STUDIO_NAME}
        </p>
        <p className="hub-top-note">Every demo runs in your browser. Nothing you type is sent anywhere.</p>
      </header>

      <section className="hub-intro">
        <h1>Websites you can use, not only look at.</h1>
        <p>
          Five working demos, each built for a different kind of client. Click through them the way your customers
          would: fill the basket, turn the lamp, tune the dial.
        </p>
      </section>

      <ol className="hub-list">
        {DEMOS.map((d) => {
          const Frag = FRAGS[d.id]
          return (
            <li key={d.id} className={`hub-row hub-row-${d.id}`}>
              <Link to={d.path} className="hub-link">
                <span className="hub-text">
                  <span className="hub-kind">{d.kind}</span>
                  <span className="hub-name">{d.name}</span>
                  <span className="hub-pitch">{d.pitch}</span>
                  <span className="hub-open">Open {d.name}</span>
                </span>
                <span className="hub-frag">
                  <Frag />
                </span>
              </Link>
            </li>
          )
        })}
      </ol>

      <section className="hub-how" aria-labelledby="hub-how-h">
        <h2 id="hub-how-h">Showing these to someone?</h2>
        <div className="hub-how-cols">
          <p>
            Each demo has an <strong>About this demo</strong> button in the top bar. It lists what to try, what is
            simulated, and what a full build would add.
          </p>
          <p>
            Carts, reservations and enquiries all validate and confirm, but stop short of sending. No payment details are
            ever requested.
          </p>
          <p>
            The arrows in the top bar step through the demos in order, so you can walk through all five without coming
            back here.
          </p>
        </div>
      </section>

      <footer className="hub-foot">
        <p>All brands, people and products in these demos are fictional. Photographs are from Unsplash and credited in each demo.</p>
      </footer>
    </main>
  )
}
