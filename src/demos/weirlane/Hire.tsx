import { useState } from 'react'
import { longDate, onDay, plus, ROOMS, said, toMin, type RoomId } from './almanac'
import { DemoForm, Title } from './parts'

const FOR_HIRE: { id: RoomId; seats: number; rate: number; good: string }[] = [
  { id: 'hall', seats: 120, rate: 28, good: 'Parties, dances, big meetings. Tables and chairs included.' },
  { id: 'upper', seats: 30, rate: 14, good: 'Classes, committees, quiet work. Screen and whiteboard.' },
  { id: 'chapel', seats: 20, rate: 12, good: 'Small concerts, meditation, recording.' },
  { id: 'church', seats: 260, rate: 45, good: 'Concerts and choirs. The piano was tuned last month.' },
]
const KITCHEN = 15
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${m % 60 ? '30' : '00'}`

export default function Hire({ now }: { now: Date }) {
  const [id, setId] = useState<RoomId>('hall')
  const [day, setDay] = useState(iso(plus(now, 13)))
  const [from, setFrom] = useState(14 * 60)
  const [hours, setHours] = useState(3)
  const [local, setLocal] = useState(false)
  const [kitchen, setKitchen] = useState(false)
  const room = FOR_HIRE.find((r) => r.id === id)!
  const date = /^\d{4}-\d\d-\d\d$/.test(day) ? new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8)) : now
  const to = from + hours * 60
  // Leave a quarter of an hour on each side for putting the chairs back.
  const clash = onDay(date).find((e) => (e.room === id || e.also === id || (kitchen && id === 'hall' && e.also === 'kitchen')) && toMin(e.start) - 15 < to && toMin(e.end) + 15 > from)
  const late = to > 23 * 60
  const past = day < iso(now)
  const price = Math.round(room.rate * hours * (local ? 0.5 : 1) + (kitchen && id === 'hall' ? KITCHEN : 0))
  const ok = !clash && !late && !past
  const answer = !day
    ? 'Pick a date to see if the room is free.'
    : past
    ? 'That day has gone. Pick a later one.'
    : late
      ? `We close at 11pm, so start by ${said(clock(23 * 60 - hours * 60))} for ${hours} hours.`
      : clash
        ? `${ROOMS[id].name} has ${clash.title.toLowerCase()} from ${said(clash.start)} to ${said(clash.end)}. Try another time or room.`
        : `${ROOMS[id].name} is free ${longDate(date)}, ${said(clock(from))} to ${said(clock(to))}.`

  return (
    <>
      <Title lead="Four rooms, honest prices, and the groups that use them every week already marked as busy. See if your date is free.">Hire a room</Title>
      <section className="wl-sec wl-hire">
        <div className="wl-hire-set">
          <fieldset className="wl-rooms">
            <legend>Which room?</legend>
            {FOR_HIRE.map((r) => (
              <label key={r.id}>
                <input type="radio" name="wl-room" checked={r.id === id} onChange={() => setId(r.id)} />
                <span><strong>{ROOMS[r.id].name}</strong><b>£{r.rate} an hour</b><small>Up to {r.seats} people. {r.good}</small></span>
              </label>
            ))}
          </fieldset>
          <div className="wl-slots">
            <label>Date<input type="date" value={day} min={iso(now)} onChange={(e) => setDay(e.target.value)} /></label>
            <label>Start<select value={from} onChange={(e) => setFrom(+e.target.value)}>{Array.from({ length: 28 }, (_, i) => 8 * 60 + i * 30).map((m) => <option key={m} value={m}>{said(clock(m))}</option>)}</select></label>
            <label>How long<select value={hours} onChange={(e) => setHours(+e.target.value)}>{[1, 2, 3, 4, 5, 6, 8].map((h) => <option key={h} value={h}>{h === 1 ? '1 hour' : `${h} hours`}</option>)}</select></label>
          </div>
          <label className="wl-check"><input type="checkbox" checked={local} onChange={(e) => setLocal(e.target.checked)} /><span>We’re a local charity or community group (half price)</span></label>
          {id === 'hall' && <label className="wl-check"><input type="checkbox" checked={kitchen} onChange={(e) => setKitchen(e.target.checked)} /><span>We need the kitchen too (£{KITCHEN})</span></label>}
        </div>
        <div className="wl-quote" data-ok={ok}>
          <p role="status">{answer}</p>
          {ok && <p className="wl-price">£{price}<small>for {hours} {hours === 1 ? 'hour' : 'hours'}, heating included</small></p>}
          <div hidden={!ok}>
          <DemoForm
            name="hire"
            button="Ask for this booking"
            rows={[{ id: 'name', label: 'Your name', need: 'Add your name.' }, { id: 'email', label: 'Email', kind: 'email', need: 'Add an email address, like jo@example.com.' }, { id: 'what', label: 'What’s it for?', need: 'A few words is plenty.', min: 3 }]}
            done={(v) => <><h3>That would go to Tom now</h3><p>{ROOMS[id].name}, {longDate(date)}, {said(clock(from))} to {said(clock(to))}, £{price}. On the real site Tom Haskett would confirm it with {v.name.trim().split(' ')[0]} by email within two days.</p></>}
          />
          </div>
        </div>
      </section>
      <section className="wl-sec wl-tint">
        <h2>Good to know</h2>
        <div className="wl-four">
          <div><h3>Deposit</h3><p>£50 for parties, returned the next working day if the floor’s still there.</p></div>
          <div><h3>Music and drink</h3><p>Music until 10.30pm. You can bring your own drink, but not sell it without a licence.</p></div>
          <div><h3>Weddings and funerals</h3><p>These aren’t hires. Ring the office and talk to Miriam first.</p></div>
          <div><h3>When we say no</h3><p>We don’t take bookings for campaigning by political parties, or anything that would make our neighbours feel unsafe.</p></div>
        </div>
      </section>
    </>
  )
}
