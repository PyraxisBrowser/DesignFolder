import { coming, near, said } from './almanac'
import { DemoForm, Tel, Title } from './parts'

export default function Help({ now }: { now: Date }) {
  const nextOf = (id: string) => {
    const e = coming(now, 28).find((x) => x.id === id && (x.date > now || near(x.date, now) === 'today'))
    return e ? `Next one is ${near(e.date, now)} at ${said(e.start)}.` : ''
  }
  return (
    <>
      <Title lead="You don’t have to come to church, believe anything or explain yourself. Pick up the phone, or just turn up.">Getting help</Title>
      <section className="wl-sec wl-urgent">
        <h2>If it can’t wait</h2>
        <ul>
          <li><strong>Someone is in danger</strong><a href="tel:999" className="wl-tel">999</a></li>
          <li><strong>You need to talk, day or night</strong><span><a href="tel:116123" className="wl-tel">116 123</a> Samaritans, free</span></li>
          <li><strong>Not urgent, but today</strong><span><Tel /> Church office, 9am to 4pm</span></li>
        </ul>
      </section>
      <section className="wl-sec wl-helps">
        <article><h2>Food</h2><p>The pantry is open on Fridays from 10am to 1pm. Come to the garden door, choose what you’ll actually eat, and take about a week’s worth. No letter or referral the first time. After that Ade will help you find something longer term as well.</p><p className="wl-nexts">{nextOf('pantry')}</p></article>
        <article><h2>A hot meal with people</h2><p>Community lunch is on Thursdays at noon. Two courses, pay what you like. Nobody sees who pays.</p><p className="wl-nexts">{nextOf('lunch')}</p></article>
        <article><h2>Money, debt and letters you’re scared to open</h2><p>A trained adviser from the town’s advice centre sits in the upper room during pantry hours. Bring the letters. Bring them unopened if you like.</p></article>
        <article><h2>Someone to talk to</h2><p>Miriam is the vicar and a good listener. So are four others who’ve had training for it. They’ll meet you here, at home or on a walk by the river.</p></article>
        <article><h2>When someone has died</h2><p>We take funerals for anyone in the town. Ring us or ask your funeral director to. There’s no charge if there’s no money, and we’ll stay in touch afterwards.</p></article>
        <article><h2>Giving up drinking or using</h2><p>An independent recovery group meets on Thursdays at 7.30pm in the upper room. The garden door takes you straight there, so you won’t pass anyone else.</p></article>
      </section>
      <section className="wl-sec wl-tint wl-two">
        <div>
          <h2>Ask someone to ring you</h2>
          <p>You don’t need to say what it’s about. One of four people reads these, and they’ll only use the number once unless you ask them to ring again.</p>
        </div>
        <DemoForm
          name="call"
          button="Ask for a call"
          rows={[{ id: 'name', label: 'What should we call you?', need: 'Any name will do.' }, { id: 'phone', label: 'Phone number', need: 'Add a number we can ring.', min: 6 }, { id: 'when', label: 'When’s a good time?', hint: 'And is it safe to leave a message?', need: 'Tell us when to ring, even if it’s “any time”.' }]}
          done={(v) => <><h3>Thank you, {v.name.trim()}</h3><p>On the real site somebody would ring {v.phone} {/any/i.test(v.when) ? 'as soon as they could' : 'at the time you gave'}.</p></>}
        />
      </section>
      <section className="wl-sec wl-two" id="safeguarding">
        <div>
          <h2>Keeping people safe</h2>
          <p>Everyone who works with children or vulnerable adults here is checked, trained and never alone with them. If something doesn’t feel right, here or anywhere else, tell Glenys. You won’t be in trouble and you won’t be told you’re imagining it.</p>
        </div>
        <dl className="wl-who"><dt>Glenys Pugh, safeguarding officer</dt><dd><Tel n="01632 960 127" /></dd><dt>If a child is in danger now</dt><dd><a href="tel:999" className="wl-tel">999</a></dd></dl>
      </section>
    </>
  )
}
