import { requestJSON } from './api'

export interface SkillRef {
  id: number
  slug: string
  name: string
}

export interface TargetRef {
  id: number
  name: string
}

export interface GroupTarget {
  id: number
  name: string
  path: string
  adapter: string
  scope: string
  project_root?: string
  last_result?: string
  stale?: boolean
}

export interface GroupSummary {
  id: number
  name: string
  member_count: number
  created_at: string
  updated_at: string
}

export interface GroupView {
  id: number
  name: string
  created_at: string
  updated_at: string
  members: SkillRef[]
  targets: GroupTarget[]
}

export interface GroupListResponse {
  items: GroupSummary[]
  total: number
}

export function fetchGroups(signal?: AbortSignal): Promise<GroupSummary[]> {
  return requestJSON<GroupListResponse>('/api/v1/groups', { signal }).then((data) => data.items || [])
}

export function createGroup(name: string, signal?: AbortSignal): Promise<GroupSummary> {
  return requestJSON('/api/v1/groups', { method: 'POST', body: { name }, signal }, 'errCreatingGroupFailed')
}

// The route resolves either the numeric id or the URL-encoded name.
export function fetchGroup(nameOrId: number | string, signal?: AbortSignal): Promise<GroupView> {
  return requestJSON(`/api/v1/groups/${encodeURIComponent(String(nameOrId))}`, { signal }, 'errGroupNotFound')
}

export function addGroupMembers(groupId: number, skillIds: number[], signal?: AbortSignal): Promise<GroupView> {
  return requestJSON(
    `/api/v1/groups/${groupId}/members`,
    { method: 'POST', body: { skill_ids: skillIds }, signal },
    'errAddingMemberFailed',
  )
}

export function removeGroupMember(groupId: number, skillId: number, signal?: AbortSignal): Promise<GroupView> {
  return requestJSON(`/api/v1/groups/${groupId}/members/${skillId}`, { method: 'DELETE', signal }, 'errRemovingMemberFailed')
}
