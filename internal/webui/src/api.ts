// The one REST/JSON request path every resource module shares. Server
// errors arrive as { error: { message, code } }; the message wins when
// present, otherwise the caller's dictionary key explains the failure.
import { ApiError, type DictionaryKey } from './locale-dictionary'

interface ErrorEnvelope {
  error?: { message?: string; code?: string }
}

export interface RequestOptions {
  method?: string
  body?: unknown
  signal?: AbortSignal
}

export async function responseError(
  res: Response,
  fallbackKey: DictionaryKey,
  params: Record<string, string | number> = { status: res.status },
): Promise<ApiError> {
  const data = (await res.json().catch(() => null)) as ErrorEnvelope | null
  return new ApiError(data?.error?.message, fallbackKey, params, data?.error?.code)
}

// Reads send only the signal; every write declares a JSON body, even an
// empty DELETE, so the server sees one content type for all mutations.
export async function requestJSON<T>(
  path: string,
  { method, body, signal }: RequestOptions = {},
  fallbackKey: DictionaryKey = 'errServerResponded',
): Promise<T> {
  const res = await fetch(
    path,
    method === undefined
      ? { signal }
      : {
          method,
          headers: { 'Content-Type': 'application/json' },
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
          signal,
        },
  )
  if (!res.ok) throw await responseError(res, fallbackKey)
  return (await res.json()) as T
}

export function isAbortError(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { name?: unknown }).name === 'AbortError'
}

// A missing resource, as opposed to a request that failed for another reason.
export function isNotFound(err: unknown): boolean {
  return err instanceof ApiError && (err.code === 'not_found' || err.params?.status === 404)
}

// Backend route resolution parses numeric arguments as IDs first, so a
// purely numeric name or slug links by its numeric id to avoid collisions.
export function resourcePath(base: string, id: number | undefined, nameOrSlug: string): string {
  const segment = id !== undefined && /^[+-]?\d+$/.test(nameOrSlug) ? String(id) : encodeURIComponent(nameOrSlug)
  return `${base}/${segment}`
}
