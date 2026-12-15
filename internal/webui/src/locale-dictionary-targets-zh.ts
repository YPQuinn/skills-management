import type { translationsTargetsEn } from './locale-dictionary-targets-en'

export const translationsTargetsZhCN: Record<keyof typeof translationsTargetsEn, string> = {
  // Targets Index & Explorer & Detail
  targetsTitle: '目标',
  alertCouldNotLoadTargets: '无法加载目标',
  ariaLoadingTargets: '正在加载目标',
  captionTargetsIndex: '已注册的目标',
  colAdapter: 'Agent 类型',
  colScope: '作用域',
  colPath: '路径',
  emptyTargetsIndex: '尚未注册任何目标。',
  phSearchTargets: '搜索名称、Agent 或路径…',
  ariaSearchTargets: '搜索目标',
  emptyTargetsSearch: '没有与搜索条件匹配的目标。',

  // Register Target Form
  registerTargetTitle: '添加目标',
  registerTargetSubtitle: '选择受支持的 Agent，或指定自定义路径。',
  alertAddTargetFailed: '添加目标失败',
  labelTargetKind: '目标类型',
  optBuiltinAdapter: '常用 Agent',
  optCustomTarget: '自定义目录',
  labelTargetName: '目标名称',
  phTargetName: '例如 Claude User Config',
  labelSelectAdapter: 'Agent 类型',
  statusDetected: '已检测',
  labelScope: '作用域',
  optScopeUser: '用户 (全局)',
  optScopeProject: '项目',
  optScopeCustom: '自定义',
  labelProjectRoot: '项目根目录',
  phProjectRoot: '/path/to/my-project',
  labelCustomPath: '目录路径',
  phCustomPath: '/path/to/target/skills',
  btnAddTarget: '添加目标',
  btnSubmitTarget: '添加',
  btnAddingTarget: '正在添加…',

  // Target Detail & Assignments
  linkAllTargets: '所有目标',
  ariaLoadingTarget: '正在加载目标',
  alertCouldNotLoadTarget: '无法加载目标',
  labelProjectRootFact: '项目根目录',
  directAssignmentsHeading: '技能分配 ({count})',
  labelAssignmentKind: '分配类型',
  optAssignSkill: '单个技能',
  optAssignGroup: '技能分组',
  phSelectGroup: '选择分组…',
  emptyAssignableSkills: '没有可分配的技能',
  emptyAssignableGroups: '没有可分配的分组',
  btnAssign: '分配',

  // Fallback errors
  errTargetNotFound: '未找到目标',
  errAddingTargetFailed: '添加目标失败',
  errAddingAssignmentFailed: '添加分配失败',
  errDeletingAssignmentFailed: '删除分配失败',
}
