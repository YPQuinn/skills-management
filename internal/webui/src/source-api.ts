// Source REST/JSON boundary: the resource shapes returned by /api/v1/sources
// and the request helpers every Source view shares. The REST adapter owns
// the same snake_case field names, so these types mirror the Go DTOs rather
// than inventing a camelCase view layer.
import { requestJSON } from './api'

export interface SourceEntry {
  relative_dir: string
  name: string
  description: string
  digest?: string
}

export interface SourceIssue {
  relative_dir: string
  reason: string
}

export interface SourceSummary {
  id: number
  name: string
  kind: 'local' | 'git'
  location: string
  ref?: string
  subpath?: string
  available: boolean
  stale: boolean
  last_error?: string
  last_checked_at?: string
  last_successful_check_at?: string
  last_commit?: string
  entry_count: number
}

export interface SourceDetail extends SourceSummary {
  created_at: string
  updated_at: string
  inventory: SourceEntry[]
  issues: SourceIssue[]
}

export function fetchSources(signal?: AbortSignal): Promise<SourceSummary[]> {
  return requestJSON<{ items: SourceSummary[] }>('/api/v1/sources', { signal }).then((data) => data.items)
}

// The route resolves either the numeric id or the URL-encoded name.
export function fetchSource(nameOrId: string | number, signal?: AbortSignal): Promise<SourceDetail> {
  return requestJSON(`/api/v1/sources/${encodeURIComponent(String(nameOrId))}`, { signal }, 'errSourceNotFound')
}

export function checkSource(id: number, signal?: AbortSignal): Promise<SourceDetail> {
  return requestJSON(`/api/v1/sources/${id}/check`, { method: 'POST', body: {}, signal }, 'errRescanningSourceFailed')
}

export function createSource(body: Record<string, string>, signal?: AbortSignal): Promise<SourceDetail> {
  return requestJSON('/api/v1/sources', { method: 'POST', body, signal }, 'errRegisteringSourceFailed')
}

export function renameSource(id: number, name: string, signal?: AbortSignal): Promise<SourceDetail> {
  return requestJSON(`/api/v1/sources/${id}/rename`, { method: 'POST', body: { name }, signal }, 'errRenamingSourceFailed')
}
