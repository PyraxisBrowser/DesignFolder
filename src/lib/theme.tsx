import { useEffect } from 'react'
import { useStored } from './hooks'

export type Theme = 'light' | 'dark'

/** Each demo remembers its own light or dark choice. The first visit follows the system setting. */
export function useTheme(id: string) {
  const [theme, setTheme] = useStored<Theme>(
    `${id}-theme`,
    matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
    (v) => v === 'light' || v === 'dark',
  )
  // Colours the area beyond the page, seen when a phone scrolls past the end.
  useEffect(() => {
    document.documentElement.style.colorScheme = theme
    return () => {
      document.documentElement.style.colorScheme = ''
    }
  }, [theme])
  return [theme, setTheme] as const
}

/** A labelled switch. Each demo styles it through `className`. */
export function ThemeSwitch({ theme, onTheme, className, label = 'Dark mode' }: { theme: Theme; onTheme: (t: Theme) => void; className: string; label?: string }) {
  return (
    <button type="button" role="switch" aria-checked={theme === 'dark'} aria-label={label} title={label} className={className} onClick={() => onTheme(theme === 'dark' ? 'light' : 'dark')}>
      <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
        <circle cx="10" cy="10" r="7.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d={theme === 'dark' ? 'M10 2.8a7.2 7.2 0 0 1 0 14.4Z' : 'M10 2.8a7.2 7.2 0 0 0 0 14.4Z'} fill="currentColor" />
      </svg>
    </button>
  )
}
