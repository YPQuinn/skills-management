export const translationsSetupEn = {
  // Setup Page
  welcomeTitle: 'Welcome to Skill Manager',
  welcomeSubtitle: 'Initialize your local Skill Store to get started.',
  storePathLabel: 'Store Path (Optional)',
  storePathPlaceholder: 'Leave blank for default',
  btnInitialize: 'Initialize',
  btnInitializing: 'Initializing...',
  errAbsoluteMatch: 'Path must be absolute (e.g. starting with "/")',
  alertSetupError: 'Setup Error',
  alertStateError: 'Error: {state}',
  defaultStateErrorMsg: 'Cannot proceed with setup due to invalid or missing state.',
  stateErrorHelpText: 'Please resolve the issue externally before restarting the application.',
  recoverStoreTitle: 'Recover the Skill Store',
  recoverStoreHelp: 'The state database is missing. Valid top-level Skill directories in the Store can be recovered as newly identified unbound Skills. Store content is not rewritten.',
  recoverStoreUnrecoverable: 'Sources, Groups, Assignments, Target registrations, and Managed Link ownership cannot be recovered. Existing Target links stay unmanaged. Unprovable internal Baseline and snapshot trees are kept as-is.',
  recoverStoreActionHelp: 'Rebuild state from the configured Skill Store without changing Store files.',
  btnRecoverStore: 'Recover Store',
  btnRecoveringStore: 'Recovering…',
  errRecoverFailed: 'Store recovery failed',

  // Setup errors
  errSetupFailed: 'Setup failed',

  // Recovery result
  recoverResultTitle: 'Skill Store recovered',
  recoverResultCount: '{count} Skill(s) identified as unbound Skills.',
  recoverResultRecovered: 'Recovered ({count})',
  recoverResultSkipped: 'Skipped ({count})',
  recoverResultPreserved: 'Internal directories kept ({count})',
  recoverResultUnrecoverable: 'Not recoverable ({count})',
  btnGoToSkills: 'Go to Skills',
} as const
