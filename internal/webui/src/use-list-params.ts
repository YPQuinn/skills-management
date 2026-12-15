// A list page's search, filters, and page number live in the URL, so a
// reload, a shared link, or the way back from a detail page restores them.
// Edits replace the history entry: typing must not add one per keystroke.
import { useCallback } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'

export function useListParams() {
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const page = Math.max(1, Number.parseInt(params.get('page') ?? '', 10) || 1)

  // An empty value drops its key; every change except a page turn starts
  // over at page 1.
  const update = useCallback(
    (changes: Record<string, string>) =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          if (!('page' in changes)) next.delete('page')
          for (const [key, value] of Object.entries(changes)) {
            if (value === '' || (key === 'page' && value === '1')) next.delete(key)
            else next.set(key, value)
          }
          return next
        },
        { replace: true },
      ),
    [setParams],
  )

  return {
    params,
    query,
    page,
    update,
    setQuery: (value: string) => update({ q: value }),
    setPage: (value: number) => update({ page: String(value) }),
  }
}

// A list page hands its query string to the detail pages it links to, so the
// detail page's back link returns to the same search, filter, and page.
export interface ListLinkState {
  back?: string
}

export function useListLinkState(): ListLinkState | undefined {
  const { search } = useLocation()
  return search ? { back: search } : undefined
}
