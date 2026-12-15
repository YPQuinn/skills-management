import type { translationsChromeEn } from './locale-dictionary-chrome-en'

export const translationsChromeZhCN: Record<keyof typeof translationsChromeEn, string> = {
  // Navigation & Header
  navSkills: '技能',
  navSources: '来源',
  navGroups: '分组',
  navTargets: '目标',
  appTitle: 'Skill Manager',
  ariaTheme: '主题',
  ariaLanguage: '语言',
  ariaSettings: '设置',
  ariaGitHubStar: '在 GitHub 上查看 skills-management 并加星',
  ariaMainNavigation: '主导航',
  themeSystem: '系统',
  themeLight: '浅色',
  themeDark: '深色',
  langEn: 'English',
  langZhCN: '简体中文',

  // App status
  ariaCheckingStatus: '正在加载应用状态',
  alertServerError: '服务器错误',
  failedFetchStatus: '获取应用状态失败：{error}',
  notFound: '未找到页面',

  // Shared controls and fallbacks
  ariaPagination: '分页',
  ariaPreviousPage: '上一页',
  ariaNextPage: '下一页',
  ariaGoToPage: '前往第 {page} 页',
  btnSave: '保存',
  btnCancel: '取消',
  timeNever: '未进行',
  unknownError: '发生未知错误',
  errServerResponded: '服务器响应状态码 {status}',
  btnCopy: '复制',
  btnClose: '关闭',
  btnRetry: '重试',
}
