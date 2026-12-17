import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { priceFor, seedBySlug, type Seed, type SizeId } from './data'

export type Line = { slug: string; size: SizeId; qty: number }
export type DetailedLine = Line & { seed: Seed; unit: number; total: number }

type Cart = {
  lines: DetailedLine[]
  count: number
  subtotal: number
  add: (slug: string, size: SizeId, qty?: number) => void
  setQty: (slug: string, size: SizeId, qty: number) => void
  remove: (slug: string, size: SizeId) => void
  clear: () => void
  drawerOpen: boolean
  setDrawerOpen: (v: boolean) => void
  lastAdded: string | null
}

const KEY = 'furrow-basket'
const Ctx = createContext<Cart | null>(null)

const read = (): Line[] => {
  try {
    const raw = sessionStorage.getItem(KEY)
    const parsed = raw ? (JSON.parse(raw) as Line[]) : []
    return parsed.filter((l) => seedBySlug(l.slug) && l.qty > 0)
  } catch {
    return []
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<Line[]>(read)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [lastAdded, setLastAdded] = useState<string | null>(null)

  useEffect(() => {
    sessionStorage.setItem(KEY, JSON.stringify(lines))
  }, [lines])

  const value = useMemo<Cart>(() => {
    const detailed = lines.map((l) => {
      const seed = seedBySlug(l.slug)!
      const unit = priceFor(seed, l.size)
      return { ...l, seed, unit, total: unit * l.qty }
    })
    const same = (l: Line, slug: string, size: SizeId) => l.slug === slug && l.size === size
    return {
      lines: detailed,
      count: lines.reduce((n, l) => n + l.qty, 0),
      subtotal: detailed.reduce((n, l) => n + l.total, 0),
      add: (slug, size, qty = 1) => {
        setLines((ls) =>
          ls.some((l) => same(l, slug, size))
            ? ls.map((l) => (same(l, slug, size) ? { ...l, qty: Math.min(99, l.qty + qty) } : l))
            : [...ls, { slug, size, qty }],
        )
        setLastAdded(`${slug}:${size}`)
        setDrawerOpen(true)
      },
      setQty: (slug, size, qty) =>
        setLines((ls) =>
          qty <= 0 ? ls.filter((l) => !same(l, slug, size)) : ls.map((l) => (same(l, slug, size) ? { ...l, qty: Math.min(99, qty) } : l)),
        ),
      remove: (slug, size) => setLines((ls) => ls.filter((l) => !same(l, slug, size))),
      clear: () => setLines([]),
      drawerOpen,
      setDrawerOpen,
      lastAdded,
    }
  }, [lines, drawerOpen, lastAdded])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useCart = () => {
  const c = useContext(Ctx)
  if (!c) throw new Error('useCart outside CartProvider')
  return c
}
