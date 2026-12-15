// The merged Target Skills view is skill-level: each desired Skill is one
// row, carrying where it came from (a direct Assignment and/or Groups) and
// its current Managed Link state. Group Assignments are expanded into their
// member Skills here rather than shown as separate rows. Observed links that
// are no longer desired stay visible as orphan rows until they are removed.
import type { DesiredSkill } from './target-api'
import type { DistributionItemView, DistributionStatus } from './distribution-api'

export interface SkillRowGroup {
  id?: number
  name: string
}

export interface SkillRow {
  id: number
  name: string
  slug: string
  directAssignmentId?: number // the direct Assignment, if any; Group Assignments are removed from their chips
  groups: SkillRowGroup[] // distinct Groups that contribute this Skill
  orphan: boolean // observed at the Target but no longer desired
  linked: boolean
  observed: string // 'linked' | 'missing' | 'conflict' | 'broken_link' | ''
  adoptable: boolean
}

export type SkillFilter = 'all' | 'linked' | 'unlinked' | 'orphan'

export function matchesFilter(row: SkillRow, filter: SkillFilter): boolean {
  if (filter === 'all') return true
  if (filter === 'orphan') return row.orphan
  return !row.orphan && row.linked === (filter === 'linked')
}

export function countFilters(rows: SkillRow[]): Record<SkillFilter, number> {
  const counts = { all: rows.length, linked: 0, unlinked: 0, orphan: 0 }
  for (const row of rows) {
    if (row.orphan) counts.orphan++
    else if (row.linked) counts.linked++
    else counts.unlinked++
  }
  return counts
}

export const canLink = (r: SkillRow) => !r.orphan && !r.linked && r.observed !== 'conflict' && r.observed !== 'broken_link'
export const canUnlink = (r: SkillRow) => r.linked || r.orphan

function linkState(item: DistributionItemView | undefined) {
  return {
    linked: item?.observed === 'linked',
    observed: item?.observed ?? '',
    adoptable: item?.adoptable ?? false,
  }
}

export function buildSkillRows(desired: DesiredSkill[], status: DistributionStatus | null): SkillRow[] {
  const bySkill = new Map(status?.items?.map((it) => [it.skill_id, it]) ?? [])
  const rows: SkillRow[] = desired.map((d) => {
    const groups: SkillRowGroup[] = []
    let directAssignmentId: number | undefined
    for (const r of d.reasons) {
      if (r.kind === 'skill') directAssignmentId = r.assignment_id
      else if (r.group_name && !groups.some((g) => g.name === r.group_name)) {
        groups.push({ id: r.group_id, name: r.group_name })
      }
    }
    return { id: d.id, name: d.name, slug: d.slug, directAssignmentId, groups, orphan: false, ...linkState(bySkill.get(d.id)) }
  })
  // A status item outside the desired set is an orphan when the server marked
  // it absent, or when something still sits on disk after its Assignment was
  // removed (the status then predates the removal and still says present).
  const desiredIds = new Set(desired.map((d) => d.id))
  for (const item of status?.items ?? []) {
    if (desiredIds.has(item.skill_id)) continue
    if (item.desired !== 'absent' && item.observed === 'missing') continue
    rows.push({ id: item.skill_id, name: item.slug, slug: item.slug, groups: [], orphan: true, ...linkState(item) })
  }
  return rows.sort((a, b) => a.name.localeCompare(b.name))
}
