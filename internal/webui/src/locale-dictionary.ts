import { translationsEn } from './locale-dictionary-en'
import { translationsZhCN } from './locale-dictionary-zh'

export type Locale = 'en' | 'zh-CN'

export const translations = {
  en: translationsEn,
  'zh-CN': translationsZhCN,
} as const

export type DictionaryKey = keyof typeof translationsEn

export class ApiError extends Error {
  fallbackKey?: DictionaryKey
  params?: Record<string, string | number>
  code?: string

  constructor(
    message?: string,
    fallbackKey?: DictionaryKey,
    params?: Record<string, string | number>,
    code?: string,
  ) {
    super(message || '')
    this.name = 'ApiError'
    this.fallbackKey = fallbackKey
    this.params = params
    this.code = code
  }
}

export function translate(
  locale: Locale,
  key: DictionaryKey,
  params?: Record<string, string | number>,
): string {
  const template = translations[locale]?.[key] ?? translations.en[key] ?? String(key)
  if (!params) return template
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, paramKey) => {
    if (Object.prototype.hasOwnProperty.call(params, paramKey)) {
      return String(params[paramKey])
    }
    return match
  })
}

// Stable backend `error.code` values with a localized summary. Codes outside
// this table fall through to the server message, then the caller's fallback.
const ERROR_CODE_KEYS = new Map<string, DictionaryKey>([
  ['locked', 'errCodeLocked'],
  ['not_found', 'errCodeNotFound'],
  ['conflict', 'errCodeConflict'],
  ['source_unavailable', 'errCodeSourceUnavailable'],
  ['target_conflict', 'errCodeTargetConflict'],
  ['target_invalid', 'errCodeTargetInvalid'],
  ['target_redirected', 'errCodeTargetRedirected'],
  ['not_initialized', 'errCodeNotInitialized'],
  ['already_initialized', 'errCodeAlreadyInitialized'],
  ['state_missing', 'errCodeStateMissing'],
  ['invalid_config', 'errCodeInvalidConfig'],
  ['invalid_argument', 'errCodeInvalidArgument'],
  ['bad_request', 'errCodeBadRequest'],
  ['forbidden', 'errCodeForbidden'],
  ['unsupported_media_type', 'errCodeUnsupportedMedia'],
  ['import_failed', 'errCodeImportFailed'],
  ['recovery_failed', 'errCodeRecoveryFailed'],
  ['sync_failed', 'errCodeSyncFailed'],
  ['cancelled', 'errCodeCancelled'],
  ['internal', 'errCodeInternal'],
])

// Fixed states: the localized summary says everything. Every other known code
// keeps the English server message after the summary, because it names the
// Skill, Source, or Target involved.
const SUMMARY_ONLY_CODES = new Set([
  'locked',
  'not_initialized',
  'already_initialized',
  'state_missing',
  'forbidden',
  'unsupported_media_type',
  'cancelled',
])

// Server messages are English. In zh-CN a known code replaces that message
// with its Chinese summary; English keeps the specific message. Without a
// message, the caller's localized fallback explains the failure and the code
// summary is the last resort.
export function getErrorMessage(
  err: unknown,
  locale: Locale,
  fallbackKey: DictionaryKey = 'unknownError',
): string {
  const t = (key: DictionaryKey, params?: Record<string, string | number>) =>
    translate(locale, key, params)
  if (err instanceof ApiError) {
    const codeKey = err.code ? ERROR_CODE_KEYS.get(err.code) : undefined
    if (err.message) {
      if (!codeKey || locale !== 'zh-CN') return err.message
      const summary = t(codeKey)
      return SUMMARY_ONLY_CODES.has(err.code ?? '') ? summary : `${summary}：${err.message}`
    }
    if (err.fallbackKey) return t(err.fallbackKey, err.params)
    if (codeKey) return t(codeKey)
  }
  if (typeof err === 'object' && err !== null) {
    const custom = err as { fallbackKey?: DictionaryKey; params?: Record<string, string | number> }
    if (custom.fallbackKey) return t(custom.fallbackKey, custom.params)
  }
  return t(fallbackKey)
}

export function getInitialLocale(): Locale {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const stored = window.localStorage.getItem('locale')
      if (stored === 'en' || stored === 'zh-CN') return stored
    } catch {}
  }
  if (typeof navigator !== 'undefined' && navigator.language) {
    const lang = navigator.language.toLowerCase()
    if (lang.startsWith('zh')) {
      return 'zh-CN'
    }
  }
  return 'en'
}

export function formatLocaleTime(locale: Locale, value?: string): string {
  if (!value) return translate(locale, 'timeNever')
  const d = new Date(value)
  return Number.isNaN(d.getTime())
    ? value
    : d.toLocaleString(locale === 'zh-CN' ? 'zh-CN' : 'en-US')
}

const DAY_MS = 86_400_000

const relativeFormatters = new Map<Locale, Intl.RelativeTimeFormat>()

function relativeFormatter(locale: Locale): Intl.RelativeTimeFormat {
  let rtf = relativeFormatters.get(locale)
  if (!rtf) {
    rtf = new Intl.RelativeTimeFormat(locale === 'zh-CN' ? 'zh-CN' : 'en', { numeric: 'auto' })
    relativeFormatters.set(locale, rtf)
  }
  return rtf
}

export function formatRelativeTime(locale: Locale, value?: string, nowMs = Date.now()): string {
  if (!value) return translate(locale, 'timeNever')
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  const diffMs = d.getTime() - nowMs
  if (Math.abs(diffMs) >= 30 * DAY_MS) return formatLocaleTime(locale, value)
  const rtf = relativeFormatter(locale)
  const abs = Math.abs(diffMs)
  if (abs < 60_000) return rtf.format(Math.round(diffMs / 1000), 'second')
  if (abs < 3_600_000) return rtf.format(Math.round(diffMs / 60_000), 'minute')
  if (abs < DAY_MS) return rtf.format(Math.round(diffMs / 3_600_000), 'hour')
  return rtf.format(Math.round(diffMs / DAY_MS), 'day')
}
