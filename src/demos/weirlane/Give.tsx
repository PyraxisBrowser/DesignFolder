import { useState } from 'react'
import { DemoForm, Title } from './parts'

const COSTS = [
  { name: 'People who work here', part: 41 },
  { name: 'Keeping the building up and warm', part: 27 },
  { name: 'Pantry, lunches and emergency help', part: 18 },
  { name: 'Children and young people', part: 9 },
  { name: 'Charities we support elsewhere', part: 5 },
]
const DOES: [number, string][] = [[5, 'puts pudding on the table for ten people at Thursday lunch'], [10, 'packs a pantry bag for one person for a week'], [25, 'runs toddler group for a morning, toast and all'], [60, 'heats the hall for a whole Friday'], [120, 'pays for a young person’s place on the summer week away']]

export default function Give() {
  const [amount, setAmount] = useState('10')
  const [often, setOften] = useState<'month' | 'once'>('month')
  const [tax, setTax] = useState(false)
  const n = Math.max(0, Math.round((parseFloat(amount) || 0) * 100) / 100)
  const worth = tax ? n * 1.25 : n
  const money = (v: number) => `£${v % 1 ? v.toFixed(2) : v}`
  const does = [...DOES].reverse().find(([v]) => worth >= v)

  return (
    <>
      <Title lead="We get no money from the government or the wider church for the day-to-day. It comes from people in this town, mostly in small amounts.">Give</Title>
      <section className="wl-sec wl-two wl-give">
        <div>
          <fieldset className="wl-pick"><legend>How often?</legend>
            {([['month', 'Every month'], ['once', 'Just once']] as const).map(([v, t]) => <label key={v}><input type="radio" name="wl-often" checked={often === v} onChange={() => setOften(v)} /><span>{t}</span></label>)}
          </fieldset>
          <fieldset className="wl-pick"><legend>How much?</legend>
            {['5', '10', '25', '60'].map((v) => <label key={v}><input type="radio" name="wl-amount" checked={amount === v} onChange={() => setAmount(v)} /><span>£{v}</span></label>)}
          </fieldset>
          <label className="wl-other">Another amount, in pounds<input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, '').slice(0, 7))} /></label>
          <label className="wl-check"><input type="checkbox" checked={tax} onChange={(e) => setTax(e.target.checked)} /><span>I pay UK tax, so add Gift Aid. It costs me nothing.</span></label>
        </div>
        <div className="wl-worth">
          <p className="wl-price" aria-live="polite">{money(worth)}<small>{often === 'month' ? 'a month' : 'once'}{tax && n > 0 ? `, including ${money(worth - n)} from Gift Aid` : ''}</small></p>
          <p>{does ? `${money(does[0])} ${does[1]}.` : n > 0 ? 'Every pound is counted, by hand, on a Monday.' : 'Pick an amount to see what it does.'}</p>
          <div hidden={!n}>
          <DemoForm name="give" button="Carry on" rows={[{ id: 'name', label: 'Your name', need: 'Add your name.' }, { id: 'email', label: 'Email, for the receipt', kind: 'email', need: 'Add an email address, like jo@example.com.' }]} done={(v) => <><h3>This is where payment would start</h3><p>Thank you, {v.name.trim().split(' ')[0]}. A real site would hand over to the church’s payment provider for {money(n)} {often === 'month' ? 'a month' : 'once'}. No card details were asked for and no money has moved.</p></>} />
          </div>
        </div>
      </section>
      <section className="wl-sec wl-tint">
        <h2>Where a pound goes</h2>
        <ul className="wl-costs">{COSTS.map((c) => <li key={c.name}><span>{c.name}</span><i style={{ width: `${c.part * 2}%` }} /><b>{c.part}p</b></li>)}</ul>
        <p className="wl-demo">Sample figures for a fictional church.</p>
      </section>
      <section className="wl-sec">
        <h2>Not money</h2>
        <div className="wl-four">
          <div><h3>Tins</h3><p>There’s a crate inside the main door. This month we’re short of tinned fruit, cooking oil and nappies in sizes 4 to 6.</p></div>
          <div><h3>An hour</h3><p>Drivers on Thursdays, washers-up on any day with a Y in it, and someone who understands boilers.</p></div>
          <div><h3>Things</h3><p>We can use children’s coats, kettles that work and jigsaws with all the pieces. We can’t take furniture.</p></div>
          <div><h3>A legacy</h3><p>The roof over the hall came from one person’s will. Tom can explain how it works, without any pressure.</p></div>
        </div>
      </section>
    </>
  )
}
