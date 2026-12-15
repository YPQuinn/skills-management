import { useMemo, useState } from 'react'
import { ToneButton } from '@/components/ui/button'
import { ToneCombobox } from '@/components/ui/combobox'
import { ToneSelect } from '@/components/ui/select'
import type { Skill } from './skill-api'
import type { GroupSummary } from './group-api'
import { useLocale } from './locale-context'
import { skillLabel } from './skill-label'

interface TargetSkillsAddProps {
  availableSkills: Skill[]
  availableGroups: GroupSummary[]
  submitting: boolean
  onAdd: (kind: 'skill' | 'group', subjectIds: number[]) => Promise<unknown>
}

export function TargetSkillsAdd({ availableSkills, availableGroups, submitting, onAdd }: TargetSkillsAddProps) {
  const { t } = useLocale()
  const [kind, setKind] = useState<'skill' | 'group'>('skill')
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  const options = useMemo(
    () =>
      kind === 'skill'
        ? availableSkills.map((s) => ({ value: String(s.id), label: skillLabel(s.name, s.slug) }))
        : availableGroups.map((g) => ({ value: String(g.id), label: g.name })),
    [kind, availableSkills, availableGroups],
  )
  // With nothing left to assign, the disabled picker says so in place of a prompt.
  const empty = options.length === 0
  const placeholder = empty
    ? t(kind === 'skill' ? 'emptyAssignableSkills' : 'emptyAssignableGroups')
    : t(kind === 'skill' ? 'phSelectSkill' : 'phSelectGroup')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const ids = selectedIds.map(Number).filter((n) => !Number.isNaN(n))
    if (ids.length === 0) return
    await onAdd(kind, ids)
    setSelectedIds([])
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap items-start gap-2">
      <ToneSelect
        size="sm"
        className="w-36"
        aria-label={t('labelAssignmentKind')}
        value={kind}
        onValueChange={(v) => {
          setKind(v as 'skill' | 'group')
          setSelectedIds([])
        }}
        options={[
          { value: 'skill', label: t('optAssignSkill') },
          { value: 'group', label: t('optAssignGroup') },
        ]}
      />
      <ToneCombobox
        multiple
        size="sm"
        className="w-64"
        label={t(kind === 'skill' ? 'optAssignSkill' : 'optAssignGroup')}
        placeholder={placeholder}
        disabled={empty}
        options={options}
        value={selectedIds}
        onChange={(v) => setSelectedIds(Array.isArray(v) ? v : [v])}
      />
      <ToneButton type="submit" size="sm" disabled={selectedIds.length === 0} loading={submitting}>
        {t('btnAssign')}
      </ToneButton>
    </form>
  )
}
