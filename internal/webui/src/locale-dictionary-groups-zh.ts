import type { translationsGroupsEn } from './locale-dictionary-groups-en'

export const translationsGroupsZhCN: Record<keyof typeof translationsGroupsEn, string> = {
  // Groups Index & Detail
  groupsTitle: '分组',
  createGroupTitle: '创建分组',
  labelGroupName: '分组名称',
  phGroupName: '例如 backend-dev-tools',
  btnCreateGroup: '创建分组',
  alertCouldNotLoadGroups: '无法加载分组',
  alertCreateGroupFailed: '无法创建分组',
  ariaLoadingGroups: '正在加载分组',
  emptyGroupsIndex: '尚未创建任何分组。',
  phSearchGroups: '按名称搜索分组…',
  ariaSearchGroups: '搜索分组',
  emptyGroupsSearch: '没有与搜索条件匹配的分组。',
  captionGroupsIndex: '已管理的分组',
  colSkillCount: '技能数',
  linkAllGroups: '所有分组',
  ariaLoadingGroup: '正在加载分组',
  alertCouldNotLoadGroup: '无法加载分组',
  groupMembersHeading: '成员技能 ({count})',
  emptyGroupMembers: '该分组尚无技能成员。',
  btnAddMember: '添加技能',
  selectSkillToAdd: '选择要添加的技能',
  phSelectSkill: '选择技能…',
  selectedCount: '已选 {count} 项',
  ariaRemoveMemberFor: '从分组中移除 {name}',
  groupAssignedTargetsHeading: '已分配的目标 ({count})',
  emptyGroupAssignedTargets: '尚未分配到任何目标。',
  linkGoToTargets: '前往目标',

  // Fallback errors
  errGroupNotFound: '未找到分组',
  errCreatingGroupFailed: '创建分组失败',
  errAddingMemberFailed: '添加分组成员失败',
  errRemovingMemberFailed: '移除分组成员失败',
}
