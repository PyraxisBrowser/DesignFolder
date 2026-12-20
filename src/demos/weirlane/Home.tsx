import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { churchYear, coming, near, nextService, onDay, over, plus, ROOMS, running, said, SEASONS, seasonOn, shortDate, weekday, type Booking, type RoomId, type SeasonId } from './almanac'
import Building from './Building'

/** The year as a strip of colour. Choosing a season shows the site in it. */
function Year({ now, season, onSeason }: { now: Date; season: SeasonId; onSeason: (s: SeasonId | null) => void }) {
  const year = useMemo(() => churchYear(now), [now])
  const from = year[0].from.getTime()
  const all = plus(year[year.length - 1].to, 1).getTime() - from
  const today = seasonOn(now).id
  const s = SEASONS[season]
  const spans = year.filter((y) => y.id === season)
  return (
    <section className="wl-sec wl-year" aria-labelledby="wl-year-h">
      <h2 id="wl-year-h">The colour of this site is the colour of the church today</h2>
      <div className="wl-strip" role="group" aria-label="Show the site in another season">
        {year.map((y) => {
          const w = (plus(y.to, 1).getTime() - y.from.getTime()) / all
          return (
            <button key={y.id + y.from} type="button" aria-pressed={season === y.id} onClick={() => onSeason(y.id === today ? null : y.id)} style={{ flexGrow: w * 100, background: SEASONS[y.id].color, color: SEASONS[y.id].on }} title={SEASONS[y.id].name}>
              <span className={w < 0.1 ? 'is-thin' : ''}>{SEASONS[y.id].name}</span>
              {now >= y.from && now < plus(y.to, 1) && <i style={{ left: `${((now.getTime() - y.from.getTime()) / (plus(y.to, 1).getTime() - y.from.getTime())) * 100}%` }}>Today</i>}
            </button>
          )
        })}
      </div>
      <div className="wl-year-text" aria-live="polite">
        <h3>{s.name}</h3>
        <p>{spans.map((y) => (y.from.getTime() === y.to.getTime() ? shortDate(y.from) : `${shortDate(y.from)} to ${shortDate(y.to)}`)).join(', then ')}. {s.text}</p>
        {season !== today && <button type="button" className="wl-btn is-plain" onClick={() => onSeason(null)}>Back to {SEASONS[today].name}, where we are now</button>}
      </div>
    </section>
  )
}

export default function Home({ now, season, onSeason }: { now: Date; season: SeasonId; onSeason: (s: SeasonId | null) => void }) {
  const [offset, setOffset] = useState(() => (onDay(now).some((e) => !over(e, now)) ? 0 : 1))
  const [room, setRoom] = useState<RoomId | null>(null)
  const date = plus(now, offset)
  const events = useMemo(() => onDay(date), [date.getTime()])
  const next = nextService(now)
  const live = onDay(now).find((e) => running(e, now))
  const inRoom = room ? events.filter((e) => e.room === room || e.also === room) : events
  const specials = useMemo(() => coming(now, 45).filter((e) => e.special).slice(0, 4), [now])
  const state = (e: Booking) => (offset ? '' : over(e, now) ? 'Finished' : running(e, now) ? 'On now' : '')

  return (
    <>
      <section className="wl-hero">
        <div className="wl-hello">
          <h1>Come in. There’s usually someone here.</h1>
          <div>
            <p className="wl-next">
              {live ? <><strong>{live.title} is on now</strong> in {ROOMS[live.room].name.toLowerCase()}, until {said(live.end)}.</> : <><strong>{next.title}</strong> is next, {near(next.date, now)} at {said(next.start)}.</>}
            </p>
            <p className="wl-acts"><Link className="wl-btn" to="/weir-lane/visit">Plan a first visit</Link><Link to="/weir-lane/help">I need some help</Link></p>
          </div>
        </div>
        <Building events={events} room={room} onRoom={(r) => setRoom(r === room ? null : r)} />
      </section>

      <section className="wl-day" aria-label="What’s on in the building">
        <div className="wl-days" role="group" aria-label="Pick a day">
          {Array.from({ length: 7 }, (_, i) => {
            const d = plus(now, i)
            return (
              <button key={i} type="button" aria-pressed={i === offset} onClick={() => { setOffset(i); setRoom(null) }}>
                <span>{i === 0 ? 'Today' : weekday(d, 'short')}</span>{d.getDate()}
              </button>
            )
          })}
        </div>
        <div className="wl-day-body" aria-live="polite">
          <div>
            <h2>{room ? ROOMS[room].name : offset === 0 ? 'Today' : weekday(date)}</h2>
            <p>{room ? ROOMS[room].note : events.length ? 'The lit rooms are in use. Choose one to see what’s on in it.' : 'No groups today. The church is open for quiet from 9am to 4pm.'}</p>
            {room && <button type="button" className="wl-link" onClick={() => setRoom(null)}>Show the whole day</button>}
          </div>
          <ul>
            {inRoom.map((e) => (
              <li key={e.id} className={state(e) === 'Finished' ? 'is-over' : ''}>
                <span className="wl-when">{said(e.start)}</span>
                <div>
                  <h3>{e.title}</h3>
                  <p>{e.text}</p>
                  <button type="button" className="wl-link" onClick={() => setRoom(e.room)} aria-label={`Find ${ROOMS[e.room].name} in the picture`}>{ROOMS[e.room].name}</button>
                  {state(e) && <strong className={state(e) === 'On now' ? 'wl-on' : ''}>{state(e)}</strong>}
                </div>
              </li>
            ))}
            {room && !inRoom.length && <li className="is-none">Nothing booked in here {offset === 0 ? 'today' : `on ${weekday(date)}`}. <Link to="/weir-lane/hire">You could hire it</Link>.</li>}
          </ul>
        </div>
      </section>

      {specials.length > 0 && (
        <section className="wl-sec wl-specials" aria-labelledby="wl-sp">
          <h2 id="wl-sp">{now.getMonth() === 11 ? 'Christmas at Weir Lane' : 'Dates worth knowing'}</h2>
          <ul>
            {specials.map((e) => (
              <li key={e.id + e.date}>
                <p><strong>{weekday(e.date)} {shortDate(e.date)}</strong> {said(e.start)}</p>
                <h3>{e.title}</h3>
                <p>{e.text}</p>
              </li>
            ))}
          </ul>
          <Link className="wl-btn" to="/weir-lane/whats-on">See everything that’s on</Link>
        </section>
      )}

      <section className="wl-sec wl-doors">
        <Link to="/weir-lane/help"><h2>Short of food, money or company</h2><p>The pantry is open on Fridays and lunch is on Thursdays. You won’t be asked to prove anything, or to come to church.</p></Link>
        <Link to="/weir-lane/visit"><h2>Thinking of coming on a Sunday</h2><p>What happens, how long it lasts, where to sit, and what to do with a wriggling toddler.</p></Link>
        <Link to="/weir-lane/hire"><h2>Looking for a room</h2><p>Parties, rehearsals, meetings and wakes. Check a date and see the price before you ask.</p></Link>
      </section>

      <Year now={now} season={season} onSeason={onSeason} />
    </>
  )
}
