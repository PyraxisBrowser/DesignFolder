export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())

/** Keep only fields with a message, then move focus to the first of them. */
export function checkForm<K extends string>(checks: Record<K, string | false>, idFor: (k: K) => string) {
  const errors = {} as Partial<Record<K, string>>
  for (const k of Object.keys(checks) as K[]) if (checks[k]) errors[k] = checks[k] as string
  const first = Object.keys(errors)[0] as K | undefined
  if (first) document.getElementById(idFor(first))?.focus()
  return errors
}
