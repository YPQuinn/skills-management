import type { translationsEn } from './locale-dictionary-en'
import { translationsChromeZhCN } from './locale-dictionary-chrome-zh'
import { translationsSetupZhCN } from './locale-dictionary-setup-zh'
import { translationsSkillsZhCN } from './locale-dictionary-skills-zh'
import { translationsSourcesZhCN } from './locale-dictionary-sources-zh'
import { translationsGroupsZhCN } from './locale-dictionary-groups-zh'
import { translationsTargetsZhCN } from './locale-dictionary-targets-zh'
import { translationsDistributionZhCN } from './locale-dictionary-distribution-zh'
import { translationsSyncZhCN } from './locale-dictionary-sync-zh'
import { translationsCleanupZhCN } from './locale-dictionary-cleanup-zh'
import { translationsErrorsZhCN } from './locale-dictionary-errors-zh'

export const translationsZhCN: Record<keyof typeof translationsEn, string> = {
  ...translationsChromeZhCN,
  ...translationsSetupZhCN,
  ...translationsSkillsZhCN,
  ...translationsSourcesZhCN,
  ...translationsGroupsZhCN,
  ...translationsTargetsZhCN,
  ...translationsDistributionZhCN,
  ...translationsSyncZhCN,
  ...translationsCleanupZhCN,
  ...translationsErrorsZhCN,
}
