import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { ROOMS, said, type Booking, type RoomId } from './almanac'

/** A crowd, from far enough away that they’re only heads and shoulders. */
function People({ x, y, n, gap = 17, rows = 1 }: { x: number; y: number; n: number; gap?: number; rows?: number }) {
  const per = Math.ceil(n / rows)
  return (
    <g className="wl-people">
      {Array.from({ length: n }, (_, i) => {
        const h = 25 + ((i * 7) % 5) * 2
        return <path key={i} transform={`translate(${x + (i % per) * gap + (Math.floor(i / per) % 2) * gap * 0.5} ${y - Math.floor(i / per) * 9})`} d={`M-6 0V${-h + 13}Q-6 ${-h + 7} 0 ${-h + 7}T6 ${-h + 13}V0ZM0 ${-h + 5}a5 5 0 1 1 .1 0Z`} />
      })}
    </g>
  )
}

const bricks = (x: number, y: number, w: number, h: number) => {
  let d = ''
  for (let r = 0; r * 14 < h - 6; r++) for (let c = 0; c * 46 < w - 18; c++) if ((r * 5 + c * 3) % 4 === 0) d += `M${x + 6 + c * 46 + (r % 2) * 14} ${y + 8 + r * 14}h14`
  return d
}

type Props = { events: Booking[]; room: RoomId | null; onRoom: (r: RoomId) => void }
function Room({ events, room, onRoom, id, d, children, crowd }: Props & { id: RoomId; d: string; children?: ReactNode; crowd?: (n: number) => ReactNode }) {
  const list = events.filter((e) => e.room === id || e.also === id)
  const n = Math.max(0, ...list.map((e) => (e.room === id ? e.heads : Math.ceil(e.heads / 2))))
  return (
    <g
      data-room={id}
      className={`wl-room ${list.length ? 'is-lit' : ''} ${room === id ? 'is-on' : ''}`}
      role="button"
      tabIndex={0}
      aria-pressed={room === id}
      aria-label={`${ROOMS[id].name}: ${list.length ? list.map((e) => `${e.title}, ${said(e.start)}`).join('; ') : 'nothing booked'}`}
      onClick={() => onRoom(id)}
      onKeyDown={(e: KeyboardEvent) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onRoom(id))}
    >
      <path className="wl-air" d={d} />
      {children}
      {n > 0 && crowd?.(n)}
      <path className="wl-ring" d={d} />
    </g>
  )
}

/** The building with its front taken off. Rooms in use that day are lit. */
export default function Building({ events, room, onRoom }: Props) {
  const box = useRef<HTMLDivElement>(null)

  // On a phone the building is wider than the screen, so bring the chosen room into view.
  useEffect(() => {
    const el = box.current
    const g = room && el?.querySelector<SVGGElement>(`[data-room="${room}"]`)
    if (!el || !g || el.scrollWidth <= el.clientWidth) return
    const r = g.getBoundingClientRect()
    const b = el.getBoundingClientRect()
    el.scrollTo({ left: el.scrollLeft + r.left + r.width / 2 - b.left - b.width / 2, behavior: 'smooth' })
  }, [room])

  const r = { events, room, onRoom }

  return (
    <div className="wl-scene" ref={box} tabIndex={-1}>
      <svg viewBox="0 0 1240 590" role="group" aria-label="The building, with its front wall taken away">
        {/* Behind */}
        <g className="wl-tree"><path d="M62 452V340M62 392l-20-24M62 376l18-22" /><path d="M62 250c34 0 48 26 42 50 18 22 6 58-26 60H40c-34-6-38-40-20-58-8-28 12-52 42-52Z" /></g>
        <path className="wl-earth" d="M0 452H1240V590H0Z" />

        {/* Tower */}
        <path className="wl-slate" d="M120 136L196 8L272 136Z" />
        <path className="wl-gold" d="M194 12V-14h4V12ZM186 -6h20v4h-20Z" />
        <path className="wl-stone" d="M126 136H266V452H126Z" />
        <path className="wl-edge" d={bricks(126, 270, 140, 90)} />
        <Room {...r} id="tower" d="M142 150H250V256H142Z" crowd={(n) => <People x={160} y={256} n={Math.min(5, n)} gap={18} />}>
          <path className="wl-thing" d="M150 160H242V166H150Z" />
          {[164, 196, 228].map((x, i) => <path key={x} className="wl-gold wl-bell" style={{ animationDelay: `${i * -0.7}s` }} d={`M${x} 166c8 0 9 10 10 18l5 8H${x - 15}l5-8c1-8 2-18 10-18ZM${x - 3} 194h6v5h-6Z`} />)}
          <path className="wl-line" d="M164 200V234M196 200V234M228 200V234" />
        </Room>
        <circle className="wl-face" cx="196" cy="304" r="27" />
        <Clock />
        <path className="wl-door" d="M166 452V398a30 34 0 0 1 60 0V452Z" />
        <path className="wl-line" d="M196 366V452" />

        {/* Church */}
        <path className="wl-slate" d="M254 268L462 96L670 268L650 278L462 124L274 278Z" />
        <path className="wl-stone" d="M266 262H278V452H266ZM646 262H658V452H646Z" />
        <Room {...r} id="church" d="M278 452V272L462 121L646 272V452Z" crowd={(n) => <People x={296} y={444} n={n} gap={16} rows={n > 12 ? 2 : 1} />}>
          <path className="wl-beam" d="M278 272L462 121L646 272M330 228H594M462 121V228M278 300L330 228L372 300M646 300L594 228L552 300" />
          <g className="wl-glass">
            <path d="M436 372V276a26 30 0 0 1 52 0V372Z" />
            <path className="g1" d="M440 368V322H460V368Z" /><path className="g2" d="M464 368V322H484V368Z" /><path className="g3" d="M440 318V278a22 26 0 0 1 20-26V318Z" /><path className="g4" d="M464 318V252a22 26 0 0 1 20 26V318Z" />
          </g>
          <path className="wl-thing" d="M566 452V440H646V452ZM586 440V412H632V440Z" />
          <path className="wl-gold" d="M607 408V376h4V408ZM598 384h22v4h-22Z" />
          <path className="wl-pew" d="M290 452V434H302M322 452V434H334M354 452V434H366M386 452V434H398M418 452V434H430M450 452V434H462M482 452V434H494M514 452V434H526" />
        </Room>

        {/* Chapel */}
        <path className="wl-slate" d="M652 318L776 352V364H652Z" />
        <path className="wl-stone" d="M764 360H776V452H764Z" />
        <Room {...r} id="chapel" d="M658 452V340L764 368V452Z" crowd={(n) => <People x={674} y={452} n={Math.min(4, n)} gap={18} />}>
          <path className="wl-thing" d="M738 452V424H760V452Z" /><path className="wl-gold" d="M742 424v-9h3v9ZM753 424v-9h3v9Z" />
        </Room>

        {/* The way through */}
        <path className="wl-link" d="M776 372H826V452H776Z" /><path className="wl-line" d="M801 372V452M776 400H826" />

        {/* Hall block */}
        <path className="wl-brick" d="M826 214H1136V452H826Z" />
        <path className="wl-slate" d="M818 204H1144V218H818Z" />
        <path className="wl-panel" d="M850 202L866 184H912L896 202ZM918 202L934 184H980L964 202ZM986 202L1002 184H1048L1032 202Z" />
        <Room {...r} id="upper" d="M838 230H1124V324H838Z" crowd={(n) => <People x={866} y={324} n={n} gap={25} />}>
          <path className="wl-window" d="M858 244H904V280H858ZM926 244H972V280H926ZM1040 244H1086V280H1040Z" />
          <path className="wl-thing" d="M1100 324V268H1104V324ZM990 306H1030V310H990ZM994 310H998V324H994ZM1022 310H1026V324H1022Z" />
        </Room>
        <Room {...r} id="hall" d="M838 338H1014V452H838Z" crowd={(n) => <People x={852} y={452} n={Math.min(10, n)} gap={16.5} />}>
          <path className="wl-window" d="M856 352H902V392H856ZM922 352H968V392H922Z" />
          <path className="wl-bunting" d="M838 340Q926 362 1014 340M858 344l5 11 6-9M884 348l5 11 6-10M912 350l5 11 6-11M940 349l5 11 6-11M968 347l5 10 5-11" />
        </Room>
        <Room {...r} id="kitchen" d="M1024 338H1124V452H1024Z" crowd={(n) => <People x={1046} y={420} n={Math.min(3, n)} gap={26} />}>
          <path className="wl-thing" d="M1024 420H1124V426H1024ZM1030 426H1070V452H1030ZM1076 426H1118V452H1076Z" />
          <path className="wl-line" d="M1032 358H1116" /><path className="wl-gold" d="M1040 358v10h12v-10ZM1060 358v13h14v-13ZM1084 358v8h10v-8Z" />
        </Room>
        <Room {...r} id="cellar" d="M838 468H1060V560H838Z" crowd={(n) => <People x={880} y={560} n={Math.min(5, n)} gap={30} />}>
          <path className="wl-shelf" d="M850 492H1046M850 518H1046" />
          <path className="wl-tin" d="M856 480h9v12h-9ZM868 476h11v16h-11ZM884 482h14v10h-14ZM912 478h8v14h-8ZM923 478h8v14h-8ZM944 481h16v11h-16ZM970 476h10v16h-10ZM984 480h9v12h-9ZM1010 478h20v14h-20ZM860 504h18v14h-18ZM892 506h9v12h-9ZM904 502h10v16h-10ZM930 504h16v14h-16ZM962 506h9v12h-9ZM974 506h9v12h-9ZM1000 502h12v16h-12ZM1018 506h22v12h-22Z" />
        </Room>

        {/* Garden */}
        <Room {...r} id="garden" d="M1146 452V396H1234V452Z" crowd={(n) => <People x={1158} y={452} n={Math.min(4, n)} gap={20} />}>
          <path className="wl-plant" d="M1152 452c0-18 4-26 8-30 4 5 8 12 8 30ZM1174 452c-2-26 4-40 10-46 6 8 10 20 8 46ZM1200 452c0-16 3-24 8-28 5 5 8 12 8 28ZM1220 452c0-20 2-30 6-34 5 6 7 14 6 34Z" />
        </Room>
        <path className="wl-ground" d="M0 448H838V456H0ZM1060 448H1240V456H1060ZM838 452H1060V468H838Z" />
      </svg>
    </div>
  )
}

/** The tower clock tells the right time. */
function Clock() {
  const now = new Date()
  const m = now.getMinutes()
  const h = now.getHours() + m / 60
  return (
    <g className="wl-hands" transform="translate(196 304)">
      <path d="M0 4V-21" transform={`rotate(${m * 6})`} />
      <path d="M0 4V-14" transform={`rotate(${h * 30})`} />
    </g>
  )
}
