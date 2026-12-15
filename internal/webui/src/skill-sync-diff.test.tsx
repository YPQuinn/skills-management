import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { mockResponse } from './source-fixtures'
import {
  conflictSkill,
  defaultHandler,
  diffResult,
  installFetch,
  renderDetail,
  setupMatchMedia,
} from './skill-sync-fixtures'

setupMatchMedia()

describe('Skill Synchronization Diff', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  afterEach(() => cleanup())

  it('renders the three comparisons with change badges, unified text, and binary metadata', async () => {
    installFetch(defaultHandler)
    renderDetail('/skills/conflict-skill?tab=synchronization')

    expect(await screen.findByText('Three-Way Diff')).toBeTruthy()
    expect(await screen.findByText('notes.md')).toBeTruthy()
    expect(screen.getByText('logo.png')).toBeTruthy()
    expect(screen.getByText('run.sh')).toBeTruthy()
    expect(screen.getByText('old.md')).toBeTruthy()
    expect(screen.getByText('kind-change')).toBeTruthy()
    expect(screen.queryByRole('heading', { name: /Baseline.*Source/i })).toBeNull()

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /notes\.md/ }))
    expect(screen.getByText('added')).toBeTruthy()
    expect(screen.getByText('+upstream', { exact: false })).toBeTruthy()
    expect(screen.queryByText('deleted')).toBeNull()

    await user.click(screen.getByRole('button', { name: /logo\.png/ }))
    expect(screen.getByText('content changed')).toBeTruthy()
    expect(screen.getByText('300000 bytes', { exact: false })).toBeTruthy()
    expect(screen.getByText('301000 bytes', { exact: false })).toBeTruthy()
    expect(screen.getByText('bb22')).toBeTruthy()
    expect(screen.getByText('cc33')).toBeTruthy()

    await user.click(screen.getByRole('button', { name: /run\.sh/ }))
    expect(screen.getByText('executable bit')).toBeTruthy()

    await user.click(screen.getByRole('button', { name: /kind-change/ }))
    expect(screen.getByText('Source vs Store')).toBeTruthy()
    expect(screen.getByText('node type')).toBeTruthy()

    await user.click(screen.getByRole('button', { name: /old\.md/ }))
    expect(screen.getByText('deleted')).toBeTruthy()
  })

  it('filters the loaded diff by path without another request', async () => {
    const fetchMock = installFetch(defaultHandler)
    const user = userEvent.setup()
    renderDetail('/skills/conflict-skill?tab=synchronization')

    const filter = await screen.findByLabelText('Filter diff by path')
    await user.type(filter, 'NOTES')

    expect(screen.getByText('notes.md')).toBeTruthy()
    expect(screen.queryByText('logo.png')).toBeNull()
    const diffCalls = fetchMock.mock.calls.filter(([u]) => String(u).includes('/diff'))
    expect(diffCalls).toHaveLength(1)

    await user.clear(filter)
    await user.type(filter, 'missing')
    expect(screen.getByText('No changed paths match this filter.')).toBeTruthy()
  })

  it('waits for an explicit request before loading the diff of an in-sync Skill', async () => {
    const inSync = { ...conflictSkill, sync_status: 'in_sync' }
    const fetchMock = installFetch((url, init) => {
      if (String(url) === '/api/v1/skills/conflict-skill') return mockResponse(inSync)
      return defaultHandler(url, init)
    })
    const user = userEvent.setup()
    renderDetail('/skills/conflict-skill?tab=synchronization')

    await user.click(await screen.findByRole('button', { name: 'Show diff' }))

    expect(await screen.findByText('notes.md')).toBeTruthy()
    expect(fetchMock.mock.calls.filter(([u]) => String(u).includes('/diff'))).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Refresh diff' })).toBeTruthy()
  })

  it('shows a single empty state when every comparison has no differences', async () => {
    installFetch((url, init) => {
      if (String(url) === '/api/v1/skills/103/diff') {
        return mockResponse({
          ...diffResult,
          comparisons: diffResult.comparisons.map((c) => ({ ...c, entries: [] })),
        })
      }
      return defaultHandler(url, init)
    })
    renderDetail('/skills/conflict-skill?tab=synchronization')

    await screen.findByText('Three-Way Diff')
    expect(await screen.findByText('No differences.')).toBeTruthy()
    expect(screen.queryByText('No differences between these two sides.')).toBeNull()
  })

  it('surfaces diff failures with the server message', async () => {
    installFetch((url) => {
      if (String(url) === '/api/v1/skills/103/diff') {
        return new Response(JSON.stringify({ error: { message: 'the Source is not reachable' } }), {
          status: 409,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      return defaultHandler(url)
    })
    renderDetail('/skills/conflict-skill?tab=synchronization')

    expect(await screen.findByText('Could not load the diff')).toBeTruthy()
    expect(screen.getByText('the Source is not reachable')).toBeTruthy()
  })
})
