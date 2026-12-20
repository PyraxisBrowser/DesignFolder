import { useEffect, useState } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'

/** Live value of the visitor's reduced-motion preference. */
export function useReducedMotion() {
  const [reduced, setReduced] = useState(() => matchMedia(QUERY).matches)
  useEffect(() => {
    const mq = matchMedia(QUERY)
    const on = () => setReduced(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return reduced
}

/** useState that survives a refresh. Values that fail `valid` fall back to the default. */
export function useStored<T>(key: string, initial: T, valid: (v: unknown) => boolean, store: () => Storage = () => localStorage) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = store().getItem(key)
      if (raw == null) return initial
      const v = JSON.parse(raw)
      return valid(v) ? (v as T) : initial
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try {
      store().setItem(key, JSON.stringify(value))
    } catch {
      /* private mode: keep working without persistence */
    }
  }, [key, value])
  return [value, setValue] as const
}
