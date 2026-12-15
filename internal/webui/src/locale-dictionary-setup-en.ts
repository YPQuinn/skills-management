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
  defaultStateErrorMsg: 'Cannot proceed with setup due to invalid or missing state.',
  stateInvalidTitle: 'State database is invalid',
  stateMissingTitle: 'State database is missing',
  stateErrorHelpText: 'Please resolve the issue externally before restarting the application.',
  recoverStoreHelp: 'Recovery identifies the valid Skill directories in the Skill Store as unbound Skills. Store files are not changed.',
  recoverStoreUnrecoverable: 'Sources, Groups, Assignments, Target registrations, and Managed Link ownership cannot be recovered. Existing Target links stay unmanaged.',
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
