// The Target's Distribution Status and the link actions that change it. The
// status starts from the stored observation; only an explicit inspect() runs
// a fresh (lock-taking) inspection, and every action updates it in place.
import { useState } from 'react'
import {
  inspectTarget,
  linkTargetSkills,
  unlinkTargetSkills,
  adoptTargetLink,
  type DistributionStatus,
} from './distribution-api'
import { fetchTarget } from './target-api'
import { isAbortError } from './api'
import { useAbortSlot } from './use-abort-slot'
import type { RowAction } from './target-skill-row'

export function useTargetLinks(targetId: number, initialStatus: DistributionStatus | null) {
  const inspection = useAbortSlot()
  const [status, setStatus] = useState(initialStatus)
  const [inspecting, setInspecting] = useState(false)
  const [rowBusy, setRowBusy] = useState<{ id: number; action: RowAction } | null>(null)
  const [bulkBusy, setBulkBusy] = useState(false)
  const [actionError, setActionError] = useState<unknown | null>(null)

  // Resolves true when the operation succeeded; a failure is kept for display.
  const run = async (op: () => Promise<void>): Promise<boolean> => {
    setActionError(null)
    try {
      await op()
      return true
    } catch (err: unknown) {
      if (!isAbortError(err)) setActionError(err)
      return false
    }
  }

  const inspect = () => {
    setInspecting(true)
    void run(async () => setStatus(await inspectTarget(targetId, inspection.start()))).finally(() => setInspecting(false))
  }

  const refresh = () => void run(async () => setStatus((await fetchTarget(targetId)).distribution ?? null))

  // An adopted link is now a Managed Link at the same path, so the stored
  // observation is patched instead of re-inspecting the whole Target.
  const markAdopted = (skillId: number) =>
    setStatus((prev) =>
      prev && {
        ...prev,
        items: prev.items.map((it) => (it.skill_id === skillId ? { ...it, observed: 'linked', managed: true, adoptable: false } : it)),
      },
    )

  const rowAction = (skillId: number, action: RowAction, remove: () => Promise<void>) => {
    setRowBusy({ id: skillId, action })
    void run(async () => {
      if (action === 'link') setStatus(await linkTargetSkills(targetId, [skillId]))
      else if (action === 'unlink') setStatus(await unlinkTargetSkills(targetId, [skillId]))
      else if (action === 'remove') await remove()
      else {
        await adoptTargetLink(targetId, skillId)
        markAdopted(skillId)
      }
    }).finally(() => setRowBusy(null))
  }

  const bulk = (action: 'link' | 'unlink', skillIds: number[]) => {
    setBulkBusy(true)
    return run(async () => {
      setStatus(await (action === 'link' ? linkTargetSkills : unlinkTargetSkills)(targetId, skillIds))
    }).finally(() => setBulkBusy(false))
  }

  return { status, inspecting, rowBusy, bulkBusy, actionError, run, inspect, refresh, rowAction, bulk }
}
