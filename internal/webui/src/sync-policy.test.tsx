import { describe, it, expect, afterEach } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { SyncStatusBadge } from './sync-status'
import { SyncActions } from './sync-actions'
import type { SyncStatus } from './sync-api'
import { conflictSkill, setupMatchMedia } from './skill-sync-fixtures'

setupMatchMedia()

describe('Sync status badge policy', () => {
  afterEach(() => cleanup())

  it('maps every one of the ten sync states to a text label', () => {
    const states: Array<[SyncStatus, string]> = [
      ['unbound', 'Unbound'],
      ['unchecked', 'Unchecked'],
      ['in_sync', 'In sync'],
      ['source_changed', 'Source changed'],
      ['store_changed', 'Store changed'],
      ['conflict', 'Sync conflict'],
      ['source_missing', 'Source entry missing'],
      ['source_invalid', 'Source entry invalid'],
      ['store_missing', 'Store content missing'],
      ['store_invalid', 'Store content invalid'],
    ]
    const { rerender } = render(
      <div>
        {states.map(([status]) => (
          <SyncStatusBadge key={status} status={status} />
        ))}
      </div>,
    )
    for (const [, label] of states) {
      expect(screen.getByText(label)).toBeTruthy()
    }
    rerender(<SyncStatusBadge status="mystery" />)
    expect(screen.getByText('mystery')).toBeTruthy()
  })
})

describe('SyncActions', () => {
  afterEach(() => cleanup())

  it('renders only the actions sent by the server on skill.actions', () => {
    const noop = () => {}
    render(
      <SyncActions
        skill={{ ...conflictSkill, actions: ['check', 'accept_source'] }}
        dialog={null}
        busy={null}
        dialogError={null}
        onOpenDialog={noop}
        onCloseDialog={noop}
        onConfirm={noop}
      />,
    )
    expect(screen.getByRole('button', { name: 'Check' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Accept Source' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Sync' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Keep Store' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Rollback' })).toBeNull()
  })
})
