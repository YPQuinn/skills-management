import type { translationsSetupEn } from './locale-dictionary-setup-en'

export const translationsSetupZhCN: Record<keyof typeof translationsSetupEn, string> = {
  // Setup Page
  welcomeTitle: '欢迎使用 Skill Manager',
  welcomeSubtitle: '初始化本地技能库以开始使用。',
  storePathLabel: '存储路径（可选）',
  storePathPlaceholder: '留空使用默认值',
  btnInitialize: '初始化',
  btnInitializing: '初始化中...',
  errAbsoluteMatch: '路径必须是绝对路径（例如以 "/" 开头）',
  alertSetupError: '初始化错误',
  alertStateError: '错误: {state}',
  defaultStateErrorMsg: '状态无效或缺失，无法继续初始化。',
  stateErrorHelpText: '请在重新启动应用程序前在外部解决此问题。',
  recoverStoreTitle: '恢复技能库',
  recoverStoreHelp: '状态数据库缺失。技能库顶层的有效技能目录可恢复为新识别的未绑定技能。不会改写技能库内容。',
  recoverStoreUnrecoverable: '来源、分组、分配、目标登记，以及托管链接的所有权，均无法恢复。现有目标链接保持未托管。无法确认归属的内部数据会原样保留。',
  recoverStoreActionHelp: '按已配置的技能库重建状态，不改动技能库文件。',
  btnRecoverStore: '恢复技能库',
  btnRecoveringStore: '正在恢复…',
  errRecoverFailed: '技能库恢复失败',

  // Setup errors
  errSetupFailed: '初始化失败',

  // Recovery result
  recoverResultTitle: '技能库已恢复',
  recoverResultCount: '已识别 {count} 个未绑定技能。',
  recoverResultRecovered: '已恢复 ({count})',
  recoverResultSkipped: '已跳过 ({count})',
  recoverResultPreserved: '保留的内部目录 ({count})',
  recoverResultUnrecoverable: '无法恢复 ({count})',
  btnGoToSkills: '进入技能库',
}
