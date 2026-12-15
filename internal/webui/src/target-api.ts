import { requestJSON } from './api'
import type { SkillRef } from './group-api'
import type { DistributionStatus } from './distribution-api'

export interface AdapterDetection {
  status: 'detected' | 'not_detected' | 'unknown' | 'not_applicable' | string
  evidence: string[]
  detected_at: string
}

export interface TargetAdapter {
  key: string
  name: string
  detection: AdapterDetection
}

export interface TargetAdapterListResponse {
  items: TargetAdapter[]
  total: number
}

export interface TargetSummary {
  id: number
  name: string
  path: string
  adapter: string
  scope: string
  project_root?: string
  created_at: string
  updated_at: string
  last_result?: string
  stale?: boolean
}

export interface TargetListResponse {
  items: TargetSummary[]
  total: number
}

export interface GroupRef {
  id: number
  name: string
}

export interface Assignment {
  id: number
  kind: 'skill' | 'group'
  skill?: SkillRef
  group?: GroupRef
  created_at: string
}

export interface DesireReason {
  assignment_id: number
  kind: 'skill' | 'group'
  group_id?: number
  group_name?: string
}

export interface DesiredSkill {
  id: number
  slug: string
  name: string
  reasons: DesireReason[]
}

export interface TargetView extends TargetSummary {
  compatible_adapters?: string[]
  direct_skills: Assignment[]
  groups: Assignment[]
  desired_skills: DesiredSkill[]
  distribution?: DistributionStatus
}

export interface CreateTargetInput {
  name: string
  adapter?: string
  scope?: string
  project_root?: string
  path?: string
}

export interface CreateAssignmentsInput {
  kind: 'skill' | 'group'
  skill_ids?: number[]
  group_ids?: number[]
}

// Adapter detection changes only when an Agent is installed, so one
// successful read serves every page for the session. The read is shared,
// so it takes no caller signal; a failed read is retried next time.
let adaptersRequest: Promise<TargetAdapter[]> | null = null

export function fetchTargetAdapters(): Promise<TargetAdapter[]> {
  adaptersRequest ??= requestJSON<TargetAdapterListResponse>('/api/v1/targets/adapters')
    .then((data) => data.items || [])
    .catch((err: unknown) => {
      adaptersRequest = null
      throw err
    })
  return adaptersRequest
}

export function forgetTargetAdapters(): void {
  adaptersRequest = null
}

export function fetchTargets(signal?: AbortSignal): Promise<TargetSummary[]> {
  return requestJSON<TargetListResponse>('/api/v1/targets', { signal }).then((data) => data.items || [])
}

export function registerTarget(input: CreateTargetInput, signal?: AbortSignal): Promise<TargetView> {
  return requestJSON('/api/v1/targets', { method: 'POST', body: input, signal }, 'errAddingTargetFailed')
}

// The route resolves either the numeric id or the URL-encoded name.
export function fetchTarget(nameOrId: number | string, signal?: AbortSignal): Promise<TargetView> {
  return requestJSON(`/api/v1/targets/${encodeURIComponent(String(nameOrId))}`, { signal }, 'errTargetNotFound')
}

export function createAssignments(targetId: number, input: CreateAssignmentsInput, signal?: AbortSignal): Promise<TargetView> {
  return requestJSON(
    `/api/v1/targets/${targetId}/assignments/batch`,
    { method: 'POST', body: input, signal },
    'errAddingAssignmentFailed',
  )
}

export function deleteAssignments(targetId: number, assignmentIds: number[], signal?: AbortSignal): Promise<TargetView> {
  return requestJSON(
    `/api/v1/targets/${targetId}/assignments`,
    { method: 'DELETE', body: { assignment_ids: assignmentIds }, signal },
    'errDeletingAssignmentFailed',
  )
}
