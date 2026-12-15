import { useCallback, useState } from 'react'

function readItem(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

// Persists a string value. `parse` maps the stored raw value (or null) to a valid value.
export function useLocalStorage<T extends string>(key: string, parse: (raw: string | null) => T) {
  const [value, setValue] = useState(() => parse(readItem(key)))
  const update = useCallback(
    (next: T) => {
      setValue(next)
      try {
        localStorage.setItem(key, next)
      } catch {}
    },
    [key],
  )
  return [value, update] as const
}
