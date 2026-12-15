import type { translationsErrorsEn } from './locale-dictionary-errors-en'

export const translationsErrorsZhCN: Record<keyof typeof translationsErrorsEn, string> = {
  errCodeLocked: '另一个 Skill Manager 进程正在操作，请稍后重试。',
  errCodeNotFound: '未找到',
  errCodeConflict: '冲突',
  errCodeSourceUnavailable: '来源不可用',
  errCodeTargetConflict: '目标冲突',
  errCodeTargetInvalid: '目标无效',
  errCodeTargetRedirected: '目标已重定向',
  errCodeNotInitialized: 'Skill Manager 尚未初始化。',
  errCodeAlreadyInitialized: 'Skill Manager 已初始化。',
  errCodeStateMissing: '状态数据库缺失。',
  errCodeInvalidConfig: '配置无效',
  errCodeInvalidArgument: '参数无效',
  errCodeBadRequest: '请求无效',
  errCodeForbidden: '请求被拒绝。',
  errCodeUnsupportedMedia: '不支持的内容类型，需要 JSON。',
  errCodeImportFailed: '导入失败',
  errCodeRecoveryFailed: '恢复失败',
  errCodeSyncFailed: '同步失败',
  errCodeCancelled: '已取消',
  errCodeInternal: '内部错误',
}
