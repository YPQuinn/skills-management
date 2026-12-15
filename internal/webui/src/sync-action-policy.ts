// Synchronization action names sent by the server on skill.actions
// (single source of truth in internal/app.SyncActionsFor).
export type SyncActionName = 'check' | 'sync' | 'keep_store' | 'accept_source' | 'rollback'

export type SyncDialogName = 'keep_store' | 'accept_source' | 'rollback'
