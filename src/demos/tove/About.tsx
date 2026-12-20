import { useState, type FormEvent } from 'react'
import { checkForm, isEmail } from '../../lib/form'
import { photo, SERIES, WALK } from './data'
import Pic from './Pic'

const KINDS = ['A print', 'A commission', 'An exhibition or book', 'Something else']

export default function About() {
  const [form, setForm] = useState({ kind: KINDS[0], print: WALK[0].ph.id, name: '', email: '', message: '' })
  const [errors, setErrors] = useState<Partial<Record<'name' | 'email' | 'message', string>>>({})
  const [sent, setSent] = useState(false)
  const picked = photo(form.print)
  const isPrint = form.kind === KINDS[0]

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const errs = checkForm(
      {
        name: !form.name.trim() && 'Enter your name',
        email: !isEmail(form.email) && 'Enter an email address like name@example.com',
        message: !isPrint && form.message.trim().length < 20 && 'Say a little more, at least 20 characters',
      },
      (k) => `tm-${k}`,
    )
    setErrors(errs)
    if (!Object.keys(errs).length) setSent(true)
  }
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value })
  const bind = (k: 'name' | 'email' | 'message') => ({
    id: `tm-${k}`,
    value: form[k],
    onChange: set(k),
    'aria-invalid': errors[k] ? true : undefined,
    'aria-describedby': errors[k] ? `tm-${k}-err` : undefined,
  })
  const err = (k: 'name' | 'email' | 'message') => errors[k] && <p className="tm-err" id={`tm-${k}-err`}>{errors[k]}</p>

  return (
    <main className="tm-about">
      <div className="tm-about-me">
        <h1>I photograph one thing.</h1>
        <p>
          It’s the place where whatever you’re standing on seems to stop. I grew up where you could see it from the kitchen, and
          didn’t think of it as a subject until I moved somewhere you couldn’t.
        </p>
        <p>
          I work alone, on foot, mostly in the first two hours of the day. I level the camera before I do anything else. Then I wait
          for something to happen on one side of the line or the other.
        </p>
        <p>I make books and walls, and I take two commissions a year, one in spring and one in autumn. Buildings are welcome if they have a view.</p>
      </div>

      <section className="tm-write" aria-labelledby="tm-write-h">
        <h2 id="tm-write-h">Write to Tove</h2>
        {sent ? (
          <div className="tm-sent" role="status">
            <p>
              Thank you, {form.name.trim().split(' ')[0]}. {isPrint ? `Your note about “${picked.caption}” is ready to go.` : 'Your note is ready to go.'}
            </p>
            <p>This is a demo, so it stayed in your browser. Nothing was sent.</p>
            <button type="button" onClick={() => setSent(false)}>Change the note</button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <fieldset>
              <legend>It’s about</legend>
              {KINDS.map((k) => (
                <label key={k}>
                  <input type="radio" name="tm-kind" value={k} checked={form.kind === k} onChange={set('kind')} />
                  <span>{k}</span>
                </label>
              ))}
            </fieldset>
            {isPrint && (
              <div className="tm-print">
                <div className="tm-field">
                  <label htmlFor="tm-print">Which photograph</label>
                  <select id="tm-print" value={form.print} onChange={set('print')}>
                    {SERIES.map((s) => (
                      <optgroup key={s.slug} label={s.title}>
                        {s.photos.map((p) => <option key={p.id} value={p.id}>{p.caption}</option>)}
                      </optgroup>
                    ))}
                  </select>
                </div>
                <Pic ph={picked} sizes="360px" />
              </div>
            )}
            <div className="tm-two">
              <div className="tm-field"><label htmlFor="tm-name">Your name</label><input autoComplete="name" {...bind('name')} />{err('name')}</div>
              <div className="tm-field"><label htmlFor="tm-email">Your email</label><input type="email" autoComplete="email" {...bind('email')} />{err('email')}</div>
            </div>
            <div className="tm-field">
              <label htmlFor="tm-message">{isPrint ? 'Size, wall, anything useful' : 'What do you have in mind?'}</label>
              <textarea rows={4} {...bind('message')} />
              {err('message')}
            </div>
            <div className="tm-send">
              <button type="submit">Send the note</button>
              <p>Demo form. It checks your entries here and sends nothing.</p>
            </div>
          </form>
        )}
      </section>
    </main>
  )
}
