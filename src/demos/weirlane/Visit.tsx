import { Title } from './parts'

const SUNDAY = [
  { t: '9.40', h: 'The door’s open', p: 'Somebody will say hello and hand you a sheet with everything on it, so you never need to find a page. There’s a ramp to the left of the steps.' },
  { t: '9.50', h: 'Sit anywhere', p: 'Really. Nobody owns a seat. The back left is handy if you might want to leave early, and the front right is closest to the hearing loop.' },
  { t: '10.00', h: 'We begin', p: 'A hymn, and a few words said together. They’re printed in bold. Stand, sit or just listen.' },
  { t: '10.10', h: 'Children go up to junior church', p: 'If they’d like to. Go with them if you want. There’s also a rug and a box of toys at the back, and noise is fine.' },
  { t: '10.20', h: 'A reading and a short talk', p: 'Ten minutes, usually about something ordinary.' },
  { t: '10.40', h: 'Communion', p: 'Come up for bread and wine, or for a blessing, or stay where you are. Lots of people do. Gluten-free and alcohol-free are there for everyone who asks.' },
  { t: '11.10', h: 'Coffee in the hall', p: 'This is where you’ll meet people. If you’d rather slip away, the side door by the chapel is the quiet way out.' },
]
const ASK = [
  { q: 'What should I wear?', a: 'Whatever you’ve got on. It’s an old building, so bring a jumper from October to April.' },
  { q: 'Do I have to believe in it?', a: 'No. Plenty of people who come aren’t sure, and some of them have been not sure for thirty years.' },
  { q: 'Will I be asked for money?', a: 'A plate goes round during one hymn. Let it go past. Visitors are guests.' },
  { q: 'Will anyone make me stand up and say who I am?', a: 'Never.' },
  { q: 'Can I bring my dog?', a: 'Assistance dogs anywhere, always. Calm dogs are welcome at the evening service.' },
]
const ACCESS = [
  { h: 'Getting in', p: 'Ramp to the main door, level floor throughout, and a lift to the upper room. The cellar has stairs only, so the pantry packs your bags upstairs.' },
  { h: 'Toilets', p: 'Two accessible toilets by the hall, one with a changing table. No key needed.' },
  { h: 'Hearing and sight', p: 'Hearing loop in the church and the hall. Large print every week. British Sign Language on the first Sunday of the month.' },
  { h: 'If busy places are hard', p: 'The side chapel has a window into the church and a speaker you can turn down. There are ear defenders in the basket by the door.' },
]

/** The streets around the church, drawn by hand. */
function Map() {
  return (
    <svg className="wl-map" viewBox="0 0 640 420" role="img" aria-label="Map. The church is on Weir Lane, by the river, five minutes’ walk from Aldermere station and one minute from the Market Square bus stop. Parking is behind the hall.">
      <path className="m-river" d="M-10 330C90 300 150 382 260 358S430 322 520 340S620 360 660 330V430H-10Z" />
      <path className="m-road" d="M-10 92H660M210 -10V300M210 210H520V92M400 -10V210M90 92V262M520 210L600 248H660" />
      <path className="m-rail" d="M-10 30C160 10 420 36 660 16" /><path className="m-tie" d="M-10 30C160 10 420 36 660 16" />
      <path className="m-bridge" d="M210 290V384" />
      <path className="m-green" d="M246 118H372V186H246Z" />
      <path className="m-park" d="M456 232H520V264H456Z" />
      <path className="m-church" d="M332 230H352V214L362 200L372 214V230H440V262H332Z" />
      <g className="m-text">
        <text x="446" y="322" textAnchor="end" className="is-big">Weir Lane Church</text>
        <text x="309" y="158" textAnchor="middle">Market Square</text>
        <text x="452" y="202">Weir Lane</text>
        <text x="20" y="82">Station Road</text>
        <text x="70" y="360" className="is-water">River Alder</text>
        <text x="489" y="282" textAnchor="middle">Parking</text>
        <text x="318" y="58">Aldermere station</text>
        <text x="196" y="288" textAnchor="end">Bridge</text>
      </g>
      <circle className="m-dot" cx="300" cy="24" r="8" />
      <path className="m-walk" d="M300 24V92H400V210L386 228" />
    </svg>
  )
}

export default function Visit() {
  return (
    <>
      <Title lead="Here’s a whole Sunday morning, so there are no surprises. Ten o’clock, every week, and it’s about seventy minutes.">Your first visit</Title>
      <section className="wl-sec">
        <ol className="wl-sunday">
          {SUNDAY.map((s) => <li key={s.t}><span>{s.t}</span><div><h2>{s.h}</h2><p>{s.p}</p></div></li>)}
        </ol>
      </section>
      <section className="wl-sec wl-tint wl-ask">
        <h2>Things people ask us on the way in</h2>
        <div>{ASK.map((a) => <details key={a.q}><summary>{a.q}</summary><p>{a.a}</p></details>)}</div>
      </section>
      <section className="wl-sec wl-find" id="find">
        <div>
          <h2>Finding us</h2>
          <p>Weir Lane, Aldermere, AM4 2QW</p>
          <p>The tower is the tallest thing in town, so walk towards that. It’s five minutes from the station and one from the Market Square bus stop. Twelve parking spaces behind the hall, three of them wide ones by the door.</p>
        </div>
        <Map />
      </section>
      <section className="wl-sec wl-tint" id="access">
        <h2>Access</h2>
        <div className="wl-four">{ACCESS.map((a) => <div key={a.h}><h3>{a.h}</h3><p>{a.p}</p></div>)}</div>
      </section>
    </>
  )
}
