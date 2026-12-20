import { Link } from 'react-router-dom'
import './hub.css'

export default function NotFound() {
  return (
    <main className="hub hub-404">
      <h1>There’s no page at this address.</h1>
      <p>
        It may have been a link to an older version of a demo. <Link to="/">See all thirteen demos</Link>.
      </p>
    </main>
  )
}
