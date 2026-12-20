import { useMemo, useState } from 'react'
import { PLY_DENSITY, plinthWeight, stoneById, type StoneId } from './data'

const W = 900
const H = 150

/**
 * The same push on two masses: x = (A / m) · e^(−t) · sin(ωt), with ω falling as mass rises.
 * Simplified, but the ratio between the traces is the real ratio of the weights.
 */
function trace(mass: number, refMass: number) {
  const amp = 64 * (refMass / mass)
  const w = 46 * Math.sqrt(refMass / mass)
  let d = `M0 ${H / 2}`
  for (let x = 0; x <= W; x += 2) {
    const t = (x - 70) / (W - 70)
    const y = t < 0 ? 0 : amp * Math.exp(-t * 4.4) * Math.sin(w * t * 2)
    d += `L${x} ${(H / 2 - y).toFixed(2)}`
  }
  return d
}

export default function Knock({ stone, label }: { stone: StoneId; label: string }) {
  const [hits, setHits] = useState(0)
  const s = stoneById(stone)
  const ply = plinthWeight(PLY_DENSITY)
  const rock = plinthWeight(s.density)
  const rows = useMemo(
    () => [
      { name: 'Plywood', kg: ply, d: trace(ply, ply) },
      { name: s.name, kg: rock, d: trace(rock, ply) },
    ],
    [s, ply, rock],
  )
  return (
    <div className="ta-knock">
      <div className="ta-knock-plots">
        {rows.map((r, i) => (
          <figure key={r.name} className={i ? 'is-stone' : undefined}>
            <figcaption>
              <strong>{r.name}</strong> {r.kg.toFixed(1)} kg
            </figcaption>
            <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`${r.name} plinth after a knock`}>
              <path className="ta-zero" d={`M0 ${H / 2}H${W}`} />
              <path key={`${hits}-${stone}`} className={`ta-trace ${hits ? 'is-hit' : ''}`} d={r.d} pathLength={1} />
            </svg>
          </figure>
        ))}
      </div>
      <div className="ta-knock-foot">
        <button type="button" className="ta-btn" onClick={() => setHits((n) => n + 1)}>
          {label}
        </button>
        <p aria-live="polite">
          {hits > 0 && (
            <>
              {s.name} moved <strong>{(rock / ply).toFixed(1)} times</strong> less than plywood the same size.
            </>
          )}
        </p>
      </div>
      <p className="ta-small">A simplified model: one knock, the same feet, only the weight changes.</p>
    </div>
  )
}
