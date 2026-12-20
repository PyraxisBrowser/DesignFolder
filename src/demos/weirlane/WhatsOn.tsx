import { useMemo, useState } from 'react'
import { coming, ics, longDate, over, plus, ROOMS, said, save, shortDate, TAGS, type Booking, type Tag } from './almanac'
import { Title } from './parts'

export default function WhatsOn({ now }: { now: Date }) {
  const [tag, setTag] = useState<Tag>('all')
  const [weeks, setWeeks] = useState(2)
  const [added, setAdded] = useState('')
  const list = useMemo(() => coming(now, weeks * 7).filter((e) => (tag === 'all' || e.tags.includes(tag)) && !over(e, now)), [now, weeks, tag])
  const byDay = useMemo(() => {
    const m = new Map<number, Booking[]>()
    for (const e of list) m.set(e.date.getTime(), [...(m.get(e.date.getTime()) ?? []), e])
    return [...m.values()]
  }, [list])
  const add = (b: Booking[], name: string, what: string) => {
    save(`${name}.ics`, ics(b))
    setAdded(`Downloaded a calendar file for ${what}. Open it to add it to your calendar.`)
  }

  return (
    <>
      <Title lead="Everything here is open to anyone, whether or not you come to church. Most of it is free.">What’s on</Title>
      <section className="wl-sec wl-cal">
        <div className="wl-cal-top">
          <fieldset className="wl-tags">
            <legend>Show me</legend>
            {TAGS.map((t) => <label key={t.id}><input type="radio" name="wl-tag" checked={tag === t.id} onChange={() => setTag(t.id)} /><span>{t.name}</span></label>)}
          </fieldset>
          <button type="button" className="wl-btn is-plain" disabled={!list.length} onClick={() => add(list, 'weir-lane', `all ${list.length} of these`)}>Add all {list.length} to my calendar</button>
        </div>
        <p className="wl-added" role="status">{added}</p>
        {byDay.map((day) => (
          <section key={day[0].date.getTime()} className="wl-cal-day">
            <h2>{longDate(day[0].date)}</h2>
            <ul>
              {day.map((e) => (
                <li key={e.id} className={e.special ? 'is-special' : ''}>
                  <p className="wl-when">{said(e.start)}<small>{e.end === '23:59' ? 'past midnight' : `to ${said(e.end)}`}</small></p>
                  <div><h3>{e.title}</h3><p>{e.text}</p><p className="wl-where">{ROOMS[e.room].name}</p></div>
                  <button type="button" className="wl-add" onClick={() => add([e], `weir-lane-${e.id}`, `${e.title}, ${shortDate(e.date)}`)} aria-label={`Add ${e.title} on ${longDate(e.date)} to my calendar`}>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16v14H4ZM4 10h16M8 3v5M16 3v5M12 12.5v5M9.5 15h5" /></svg>Add
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {!list.length && <p className="wl-none">Nothing like that in the next {weeks} weeks. Groups rest over Christmas, so try looking further ahead.</p>}
        {weeks < 8 && <button type="button" className="wl-btn" onClick={() => setWeeks(weeks + 2)}>Show two more weeks, up to {shortDate(plus(now, (weeks + 2) * 7 - 1))}</button>}
      </section>
    </>
  )
}
