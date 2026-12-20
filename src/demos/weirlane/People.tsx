import { DemoForm, Tel, Title } from './parts'

const TEAM = [
  { name: 'Miriam Oduya', role: 'Vicar', ask: 'Weddings, baptisms, funerals, big questions, small ones', tel: '01632 960 119' },
  { name: 'Tom Haskett', role: 'Building and bookings', ask: 'Hiring a room, keys, anything that drips', tel: '01632 960 118' },
  { name: 'Priya Nair', role: 'Children and young people', ask: 'Toddlers, junior church, homework club, Friday nights', tel: '01632 960 122' },
  { name: 'Ade Cole', role: 'Pantry and lunch', ask: 'Food, referrals, volunteering in the kitchen', tel: '01632 960 124' },
  { name: 'Ruth Amsel', role: 'Music', ask: 'Choir, concerts, bells, playing at a service', tel: '01632 960 125' },
  { name: 'Glenys Pugh', role: 'Safeguarding', ask: 'Any worry about a child or an adult, however small', tel: '01632 960 127' },
]

export default function People() {
  return (
    <>
      <Title lead="Ring the person you need. If you’re not sure who that is, ring Tom, who knows everything.">Who to talk to</Title>
      <section className="wl-sec">
        <ul className="wl-team">
          {TEAM.map((t) => <li key={t.name}><h2>{t.name}</h2><p><strong>{t.role}</strong></p><p>{t.ask}</p><Tel n={t.tel} /></li>)}
        </ul>
      </section>
      <section className="wl-sec wl-tint wl-two">
        <div>
          <h2>Write to us</h2>
          <p>The office reads these every weekday morning. If you need somebody sooner, please ring.</p>
          <p>Weir Lane Church<br />Weir Lane, Aldermere, AM4 2QW</p>
        </div>
        <DemoForm name="write" button="Send" rows={[{ id: 'name', label: 'Your name', need: 'Add your name.' }, { id: 'email', label: 'Email', kind: 'email', need: 'Add an email address, like jo@example.com.' }, { id: 'msg', label: 'Your message', kind: 'area', need: 'Write a line or two first.', min: 5 }]} done={(v) => <><h3>Thank you, {v.name.trim().split(' ')[0]}</h3><p>On the real site the office would reply to {v.email} within two working days.</p></>} />
      </section>
      <section className="wl-sec wl-two">
        <h2>What sort of church is this?</h2>
        <div>
          <p>We’re an ordinary town parish church. We marry, bury and baptise people who live here, whatever they believe, and we try to be useful in between.</p>
          <p>Women and men lead here. Everyone is welcome to take part fully, and that has been written down since 2016 so nobody has to wonder.</p>
          <p>There’s been a church on this bend of the river for a very long time. The tower is the oldest part, the hall is the newest, and the cellar flooded often enough that we finally built it properly.</p>
        </div>
      </section>
    </>
  )
}
