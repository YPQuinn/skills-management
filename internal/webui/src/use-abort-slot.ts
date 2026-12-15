// One cancellable request slot for a dialog or action: start() aborts the
// previous request and returns a fresh signal, abort() cancels it (e.g. on
// close), and unmounting the owner aborts whatever is still in flight.
import { useCallback, useEffect, useMemo, useRef } from 'react'

export interface AbortSlot {
  start: () => AbortSignal
  abort: () => void
}

export function useAbortSlot(): AbortSlot {
  const current = useRef<AbortController | null>(null)
  const abort = useCallback(() => {
    current.current?.abort()
    current.current = null
  }, [])
  const start = useCallback(() => {
    current.current?.abort()
    current.current = new AbortController()
    return current.current.signal
  }, [])
  useEffect(() => abort, [abort])
  return useMemo(() => ({ start, abort }), [start, abort])
}
