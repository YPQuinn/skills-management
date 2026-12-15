import { translationsChromeEn } from './locale-dictionary-chrome-en'
import { translationsSetupEn } from './locale-dictionary-setup-en'
import { translationsSkillsEn } from './locale-dictionary-skills-en'
import { translationsSourcesEn } from './locale-dictionary-sources-en'
import { translationsGroupsEn } from './locale-dictionary-groups-en'
import { translationsTargetsEn } from './locale-dictionary-targets-en'
import { translationsDistributionEn } from './locale-dictionary-distribution-en'
import { translationsSyncEn } from './locale-dictionary-sync-en'
import { translationsCleanupEn } from './locale-dictionary-cleanup-en'
import { translationsErrorsEn } from './locale-dictionary-errors-en'

export const translationsEn = {
  ...translationsChromeEn,
  ...translationsSetupEn,
  ...translationsSkillsEn,
  ...translationsSourcesEn,
  ...translationsGroupsEn,
  ...translationsTargetsEn,
  ...translationsDistributionEn,
  ...translationsSyncEn,
  ...translationsCleanupEn,
  ...translationsErrorsEn,
} as const
