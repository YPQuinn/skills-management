// One read of a REST resource: the latest response wins, a superseded or
// unmounted request is aborted, and reload() repeats the read on demand.
// Pass a stable loader (module function or useCallback) — a new loader
// identity starts a new read.
import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { isAbortError } from './api'

export interface Resource<T> {
  data: T | null
  setData: Dispatch<SetStateAction<T | null>>
  error: unknown | null
  loading: boolean
  reload: () => void
}

export function useResource<T>(loader: (signal: AbortSignal) => Promise<T>): Resource<T> {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<unknown | null>(null)
  const [loading, setLoading] = useState(true)
  const inflight = useRef<AbortController | null>(null)

  const reload = useCallback(() => {
    inflight.current?.abort()
    const controller = new AbortController()
    inflight.current = controller
    setLoading(true)
    setError(null)
    loader(controller.signal)
      .then((value) => {
        if (inflight.current === controller) setData(value)
      })
      .catch((err: unknown) => {
        if (!isAbortError(err) && inflight.current === controller) setError(err)
      })
      .finally(() => {
        if (inflight.current === controller) setLoading(false)
      })
  }, [loader])

  useEffect(() => {
    reload()
    return () => {
      inflight.current?.abort()
      inflight.current = null
    }
  }, [reload])

  return { data, setData, error, loading, reload }
}
