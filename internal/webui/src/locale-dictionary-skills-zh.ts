import type { translationsSkillsEn } from './locale-dictionary-skills-en'

export const translationsSkillsZhCN: Record<keyof typeof translationsSkillsEn, string> = {
  // Skills Index & List
  skillsTitle: '技能',
  skillsSubtitle: '受控 Agent 技能的本地权威集合。',
  alertCouldNotLoadSkills: '无法加载技能',
  ariaLoadingSkills: '正在加载技能',
  emptySkillsIndexTitle: '本地技能库中尚无技能。',
  emptySkillsIndexSubtitle: '注册来源并导入技能以开始使用。',
  linkGoToSources: '前往来源',
  phSearchSkills: '按名称搜索技能…',
  ariaSearchSkills: '按名称搜索技能',
  emptySkillsSearch: '没有与搜索条件匹配的技能。',
  captionSkillStore: '技能库',
  colName: '名称',
  colDescription: '描述',
  colSourceBinding: '来源绑定',
  colUpdated: '更新时间',
  badgeUnbound: '未绑定',
  badgeBound: '已绑定',
  ariaSkillList: '技能列表',
  emptySkillsListPane: '本地技能库中没有技能。',
  linkImportFromSource: '从来源导入',

  // Skill Detail Page
  linkAllSkills: '所有技能',
  ariaLoadingSkill: '正在加载技能',
  alertCouldNotLoadSkill: '无法加载技能',
  tabOverview: '概览',
  tabSynchronization: '同步',
  labelSlug: '标识 (Slug)',
  labelCreated: '创建时间',
  labelUpdated: '更新时间',
  labelStoreDigest: '技能库摘要',
  labelBaselineDigest: '基线摘要',
  titleFrontmatter: '技能属性',
  titleSkillBody: '技能正文',
  labelDisableModelInvocation: '禁止模型主动调用',
  tipDisableModelInvocation: '打开时 agent 无法主动调用该技能，必须由用户触发该技能调用',
  errUpdatingSkillFailed: '更新技能失败',
  alertCouldNotLoadContent: '无法加载技能内容',
  ariaLoadingSkillContent: '正在加载技能内容',
  emptySkillBody: 'SKILL.md 正文为空。',

  // Fallback errors
  errSkillNotFound: '未找到技能',
  errLoadingSkillContentFailed: '加载技能内容失败',
}
