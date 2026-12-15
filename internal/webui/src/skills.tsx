import { useCallback } from 'react'
import { Routes, Route, useParams } from 'react-router-dom'
import { SkillDetailPage } from './skill-detail'
import { SkillListPane } from './skill-list-pane'
import { SkillsIndex } from './skills-index'
import { fetchSkills, type Skill } from './skill-api'
import { useResource } from './use-resource'

export { SkillsIndex }
export { SkillDetailPage } from './skill-detail'
export { SkillListPane } from './skill-list-pane'
export type { Skill, SkillBinding } from './skill-api'

// The explorer reads the Skills list once and shares it: the side pane
// renders it and the detail page writes its own updates back into it, so
// a sync or rebind shows in the pane without a second list request.
export function SkillExplorer() {
  const { slug } = useParams()
  const { data: skills, setData: setSkills, error } = useResource(fetchSkills)

  const handleSkillChange = useCallback(
    (next: Skill) => setSkills((list) => list?.map((s) => (s.id === next.id ? next : s)) ?? list),
    [setSkills],
  )

  return (
    <div className="grid gap-[var(--tone-space-6)] lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)] lg:items-start">
      <div className="hidden lg:block">
        <SkillListPane skills={skills} error={error} />
      </div>
      <SkillDetailPage key={slug} onSkillChange={handleSkillChange} />
    </div>
  )
}

export default function Skills() {
  return (
    <Routes>
      <Route path="/" element={<SkillsIndex />} />
      <Route path="/:slug" element={<SkillExplorer />} />
    </Routes>
  )
}
