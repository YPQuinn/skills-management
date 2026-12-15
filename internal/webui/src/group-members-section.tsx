import { useMemo, useState } from 'react'
import { Layers, Trash2 } from 'lucide-react'
import { ToneButton } from '@/components/ui/button'
import { ToneCombobox } from '@/components/ui/combobox'
import type { SkillRef } from './group-api'
import type { Skill } from './skill-api'
import { SkillCardIdentity } from './skill-identity'
import { skillLabel } from './skill-label'
import { useLocale } from './locale-context'
import { EmptyState } from './page-parts'
import { resourcePath } from './api'

interface GroupMembersSectionProps {
  members: SkillRef[]
  skills: Skill[]
  submitting: boolean
  onAddMember: (skillIds: number[]) => void
  onRemoveMember: (skillId: number) => void
}

export function GroupMembersSection({
  members,
  skills,
  submitting,
  onAddMember,
  onRemoveMember,
}: GroupMembersSectionProps) {
  const { t } = useLocale()
  const [selectedSkillIds, setSelectedSkillIds] = useState<string[]>([])
  const availableSkills = useMemo(() => {
    const memberIds = new Set(members.map((member) => member.id))
    return skills.filter((skill) => !memberIds.has(skill.id))
  }, [members, skills])
  const sourceById = useMemo(
    () =>
      new Map(
        skills.flatMap((skill) =>
          skill.binding?.source_name
            ? [[skill.id, { id: skill.binding.source_id, name: skill.binding.source_name }] as const]
            : [],
        ),
      ),
    [skills],
  )
  const skillOptions = useMemo(
    () => availableSkills.map((skill) => ({ value: String(skill.id), label: skillLabel(skill.name, skill.slug) })),
    [availableSkills],
  )

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const ids = selectedSkillIds.map(Number).filter((id) => !Number.isNaN(id))
    if (ids.length === 0) return
    onAddMember(ids)
    setSelectedSkillIds([])
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <h2 className="flex items-center gap-2 text-[length:var(--tone-text-base)] font-semibold text-[var(--tone-ink)]">
          <Layers size={16} strokeWidth={1.5} className="text-[var(--tone-ink-muted)]" aria-hidden />
          {t('groupMembersHeading', { count: members.length })}
        </h2>

        {availableSkills.length > 0 && (
          <form onSubmit={handleAddSubmit} className="flex items-start gap-2">
            <ToneCombobox
              multiple
              size="sm"
              className="w-72"
              label={t('selectSkillToAdd')}
              placeholder={t('phSelectSkill')}
              options={skillOptions}
              value={selectedSkillIds}
              onChange={(val) => setSelectedSkillIds(Array.isArray(val) ? val : [val])}
            />
            <ToneButton type="submit" size="sm" disabled={selectedSkillIds.length === 0} loading={submitting}>
              {submitting ? t('btnAddingMember') : t('btnAddMember')}
            </ToneButton>
          </form>
        )}
      </div>

      {members.length === 0 ? (
        <EmptyState title={t('emptyGroupMembers')} />
      ) : (
        <ul className="grid gap-2 md:grid-cols-2">
          {members.map((member) => {
            const source = sourceById.get(member.id)
            return (
              <li
                key={member.id}
                className="flex items-center gap-2.5 rounded-[var(--tone-radius-md)] bg-[var(--tone-bg-subtle)] px-3 py-2.5"
              >
                <SkillCardIdentity
                  skillId={member.id}
                  name={member.name}
                  slug={member.slug}
                  sources={
                    source
                      ? [{ label: source.name, href: resourcePath('/sources', source.id, source.name) }]
                      : undefined
                  }
                />
                <ToneButton
                  variant="ghost"
                  size="icon-sm"
                  disabled={submitting}
                  aria-label={t('ariaRemoveMemberFor', { name: member.name })}
                  onClick={() => onRemoveMember(member.id)}
                  className="text-[var(--tone-danger-ink)]"
                >
                  <Trash2 strokeWidth={1.5} aria-hidden />
                </ToneButton>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
