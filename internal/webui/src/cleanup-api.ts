import { requestJSON } from './api'
import type { Skill } from './skill-api'
import type { Assignment } from './target-api'
import type { SkillRef, TargetRef } from './group-api'
import type { GroupRef } from './target-api'

export interface CleanupLink {
  target_id: number
  target_name: string
  skill_id: number
  slug: string
  result?: string
  warning?: string
}

export interface TargetImpact {
  id: number
  name: string
  direct: boolean
  groups?: GroupRef[]
}

export interface SourceDeletePreview {
  source_id: number
  name: string
  bound_skills: SkillRef[]
  requires_detach: boolean
}

export interface SkillDeletePreview {
  skill: SkillRef
  groups: GroupRef[]
  targets: TargetImpact[]
  links: CleanupLink[]
  referenced: boolean
}

export interface TargetDeletePreview {
  target: TargetRef
  assignments: Assignment[]
  links: CleanupLink[]
}

export interface GroupDeletePreview {
  group: GroupRef
  targets: TargetRef[]
  assigned: boolean
}

export interface SourceDeleteResult {
  source_id: number
  name: string
  detached: SkillRef[]
}

export interface SkillDeleteResult {
  skill: SkillRef
  removed_assignments: number
  removed_memberships: number
  links: CleanupLink[]
}

export interface TargetDeleteResult {
  target: TargetRef
  links: CleanupLink[]
}

export interface GroupDeleteResult {
  group: GroupRef
  unassigned: TargetRef[]
}

export interface RebindResult {
  skill: Skill
  identical: boolean
}

function mutate<T>(url: string, method: string, body: unknown, signal?: AbortSignal): Promise<T> {
  return requestJSON(url, { method, body, signal }, 'errCleanupFailed')
}

function preview<T>(url: string, signal?: AbortSignal): Promise<T> {
  return requestJSON(url, { signal }, 'errCleanupFailed')
}

export function fetchSourceDeletion(id: number, signal?: AbortSignal): Promise<SourceDeletePreview> {
  return preview(`/api/v1/sources/${id}/deletion`, signal)
}

export function deleteSource(id: number, detachSkills: boolean, signal?: AbortSignal): Promise<SourceDeleteResult> {
  return mutate(`/api/v1/sources/${id}`, 'DELETE', { detach_skills: detachSkills }, signal)
}

export function fetchSkillDeletion(id: number, signal?: AbortSignal): Promise<SkillDeletePreview> {
  return preview(`/api/v1/skills/${id}/deletion`, signal)
}

export function deleteSkill(id: number, cleanup: boolean, signal?: AbortSignal): Promise<SkillDeleteResult> {
  return mutate(`/api/v1/skills/${id}`, 'DELETE', { cleanup }, signal)
}

export function detachSkill(id: number, signal?: AbortSignal): Promise<Skill> {
  return mutate(`/api/v1/skills/${id}/detach`, 'POST', {}, signal)
}

export function rebindSkill(id: number, sourceId: number, relativeDir: string, signal?: AbortSignal): Promise<RebindResult> {
  return mutate(`/api/v1/skills/${id}/rebind`, 'POST', { source_id: sourceId, relative_dir: relativeDir }, signal)
}

export function fetchTargetDeletion(id: number, signal?: AbortSignal): Promise<TargetDeletePreview> {
  return preview(`/api/v1/targets/${id}/deletion`, signal)
}

export function deleteTarget(id: number, signal?: AbortSignal): Promise<TargetDeleteResult> {
  return mutate(`/api/v1/targets/${id}`, 'DELETE', {}, signal)
}

export function fetchGroupDeletion(id: number, signal?: AbortSignal): Promise<GroupDeletePreview> {
  return preview(`/api/v1/groups/${id}/deletion`, signal)
}

export function deleteGroup(id: number, unassign: boolean, signal?: AbortSignal): Promise<GroupDeleteResult> {
  return mutate(`/api/v1/groups/${id}`, 'DELETE', { unassign }, signal)
}

export function namesList(items: { name?: string; slug?: string }[]): string {
  return items
    .map((i) => i.name || i.slug || '')
    .filter(Boolean)
    .join(', ')
}
