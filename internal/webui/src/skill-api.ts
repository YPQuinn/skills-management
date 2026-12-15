// Skill REST/JSON boundary: resource shapes returned by /api/v1/skills
// and /api/v1/skills/import. The REST adapter owns snake_case field names.
import { requestJSON } from './api'
import type { LastSync } from './sync-api'
import type { SyncActionName } from './sync-action-policy'

export interface SkillBinding {
  source_id: number
  source_name: string
  relative_dir: string
  digest: string
  source_commit?: string
  imported_at: string
}

export interface Skill {
  id: number
  slug: string
  name: string
  description: string
  store_digest: string
  baseline_digest: string
  created_at: string
  updated_at: string
  binding?: SkillBinding
  sync_status: string
  sync_stale: boolean
  sync_checked_at?: string
  last_sync?: LastSync
  has_previous_snapshot: boolean
  actions?: SyncActionName[]
}

export interface SkillListResponse {
  items: Skill[]
  total: number
}

export interface SkillFrontmatterField {
  key: string
  value: string
}

export interface SkillContent {
  skill_id: number
  slug: string
  path: string
  frontmatter: SkillFrontmatterField[]
  body: string
}

export interface ImportSelector {
  relative_dir?: string
  name?: string
  slug?: string
  replace?: boolean
}

export interface ImportRequest {
  source_id: number
  selectors?: ImportSelector[]
  all?: boolean
  allow_large?: boolean
}

export interface ImportReplacesInfo {
  skill_id: number
  slug: string
  name: string
}

export interface ImportImpactGroup {
  id: number
  name: string
}

export interface ImportImpactTarget {
  id: number
  name: string
  direct: boolean
  groups?: ImportImpactGroup[]
}

export interface ImportImpact {
  groups?: ImportImpactGroup[]
  targets?: ImportImpactTarget[]
}

export type ImportStatus = 'imported' | 'already_imported' | 'skipped_conflict' | 'replaced' | 'failed'

export interface ImportItemResult {
  status: ImportStatus
  relative_dir: string
  requested_slug?: string
  slug?: string
  skill_id?: number
  replaces?: ImportReplacesInfo
  impact?: ImportImpact
  code?: string
  message?: string
}

export interface ImportSummary {
  total: number
  imported: number
  already_imported: number
  skipped_conflict: number
  replaced: number
  failed: number
}

export interface ImportResponse {
  items: ImportItemResult[]
  summary: ImportSummary
}

export function fetchSkills(signal?: AbortSignal): Promise<Skill[]> {
  return requestJSON<SkillListResponse>('/api/v1/skills', { signal }).then((data) => data.items || [])
}

// The route resolves either the numeric id or the URL-encoded slug.
export function fetchSkill(idOrSlug: string | number, signal?: AbortSignal): Promise<Skill> {
  return requestJSON(`/api/v1/skills/${encodeURIComponent(String(idOrSlug))}`, { signal }, 'errSkillNotFound')
}

export function fetchSkillContent(id: number, signal?: AbortSignal): Promise<SkillContent> {
  return requestJSON(`/api/v1/skills/${id}/content`, { signal }, 'errLoadingSkillContentFailed')
}

export function setSkillModelInvocationDisabled(
  id: number,
  disabled: boolean,
  signal?: AbortSignal,
): Promise<SkillContent> {
  return requestJSON(
    `/api/v1/skills/${id}/model-invocation`,
    { method: 'PUT', body: { disabled }, signal },
    'errUpdatingSkillFailed',
  )
}

export function importSkills(body: ImportRequest, signal?: AbortSignal): Promise<ImportResponse> {
  return requestJSON('/api/v1/skills/import', { method: 'POST', body, signal }, 'errImportingSkillsFailed')
}
