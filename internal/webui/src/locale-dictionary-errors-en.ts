// Summaries for the stable backend `error.code` values. Shown instead of the
// server message in zh-CN, and in en only when the server sent no message.
export const translationsErrorsEn = {
  errCodeLocked: 'Another Skill Manager process is busy. Try again shortly.',
  errCodeNotFound: 'Not found',
  errCodeConflict: 'Conflict',
  errCodeSourceUnavailable: 'Source unavailable',
  errCodeTargetConflict: 'Target conflict',
  errCodeTargetInvalid: 'Target invalid',
  errCodeTargetRedirected: 'Target redirected',
  errCodeNotInitialized: 'Skill Manager is not initialized.',
  errCodeAlreadyInitialized: 'Skill Manager is already initialized.',
  errCodeStateMissing: 'The state database is missing.',
  errCodeInvalidConfig: 'Invalid configuration',
  errCodeInvalidArgument: 'Invalid argument',
  errCodeBadRequest: 'Invalid request',
  errCodeForbidden: 'Request rejected.',
  errCodeUnsupportedMedia: 'Unsupported content type; JSON is required.',
  errCodeImportFailed: 'Import failed',
  errCodeRecoveryFailed: 'Recovery failed',
  errCodeSyncFailed: 'Synchronization failed',
  errCodeCancelled: 'Cancelled',
  errCodeInternal: 'Internal error',
} as const
