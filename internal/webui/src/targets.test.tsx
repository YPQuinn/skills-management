import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { TargetsIndex, TargetExplorer } from './targets'
import { LocaleProvider } from './locale-provider'
import { forgetTargetAdapters } from './target-api'
import { NotifySuccessContext } from './notify-success'

import { setupMatchMedia } from './source-fixtures'

setupMatchMedia()

function mockResponse(data: any, ok = true, status = 200) {
  return new Response(JSON.stringify(data), {
    status: ok ? status : 400,
    headers: { 'Content-Type': 'application/json' },
  })
}

const mockAdapters = [
  {
    key: 'claude-code',
    name: 'Claude Code',
    detection: {
      status: 'detected',
      evidence: ['found /usr/local/bin/claude'],
      detected_at: '2026-01-01T00:00:00Z',
    },
  },
]

const mockTargetSummary = {
  id: 1,
  name: 'Claude User Config',
  path: '/Users/test/.claude/skills',
  adapter: 'claude-code',
  scope: 'user',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
}

const mockTargetView = {
  ...mockTargetSummary,
  compatible_adapters: ['claude-code'],
  direct_skills: [
    {
      id: 101,
      kind: 'skill',
      skill: { id: 10, slug: 'go-lint', name: 'Go Linter' },
      created_at: '2026-01-01T00:00:00Z',
    },
  ],
  groups: [
    {
      id: 102,
      kind: 'group',
      group: { id: 1, name: 'backend-tools' },
      created_at: '2026-01-01T00:00:00Z',
    },
  ],
  desired_skills: [
    {
      id: 10,
      slug: 'go-lint',
      name: 'Go Linter',
      reasons: [
        { assignment_id: 101, kind: 'skill' },
        { assignment_id: 102, kind: 'group', group_id: 1, group_name: 'backend-tools' },
      ],
    },
    {
      id: 11,
      slug: 'sql-check',
      name: 'SQL Checker',
      reasons: [{ assignment_id: 102, kind: 'group', group_id: 1, group_name: 'backend-tools' }],
    },
  ],
}

const mockStatus = {
  target_id: 1,
  name: 'Claude User Config',
  path: '/Users/test/.claude/skills',
  state: 'missing',
  stale: false,
  items: [],
}

function statusItem(item: { skill_id: number; slug: string; observed: string; desired?: string; managed?: boolean }) {
  return { desired: 'present', managed: false, adoptable: false, stale: false, ...item }
}

function renderTargets(initialEntry = '/targets', notify = vi.fn()) {
  return render(
    <LocaleProvider>
      <NotifySuccessContext.Provider value={notify}>
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            <Route path="/targets" element={<TargetsIndex />} />
            <Route path="/targets/:name" element={<TargetExplorer />} />
          </Routes>
        </MemoryRouter>
      </NotifySuccessContext.Provider>
    </LocaleProvider>,
  )
}

describe('Targets UI', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    forgetTargetAdapters()
    window.fetch = vi.fn().mockImplementation(async (url: RequestInfo | URL) => {
      const u = String(url)
      if (u === '/api/v1/targets/adapters') {
        return mockResponse({ items: mockAdapters, total: 1 })
      }
      if (u === '/api/v1/targets') {
        return mockResponse({ items: [mockTargetSummary], total: 1 })
      }
      if (u === '/api/v1/targets/1' || u === '/api/v1/targets/Claude%20User%20Config') {
        return mockResponse(mockTargetView)
      }
      if (u === '/api/v1/targets/1/inspect') {
        return mockResponse(mockStatus)
      }
      if (u === '/api/v1/skills') {
        return mockResponse({ items: [{ id: 10, slug: 'go-lint', name: 'Go Linter' }], total: 1 })
      }
      if (u === '/api/v1/groups') {
        return mockResponse({ items: [{ id: 1, name: 'backend-tools', member_count: 2 }], total: 1 })
      }
      return mockResponse({ error: { message: 'not found' } }, false, 404)
    })
  })

  afterEach(() => cleanup())

  it('registers targets from the form alone, without exposing detection evidence', async () => {
    const user = userEvent.setup()
    renderTargets()
    expect(await screen.findByRole('link', { name: 'Claude User Config' })).toBeTruthy()
    expect(screen.getByText('Never distributed')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Add Target' }))
    expect(await screen.findByRole('combobox', { name: 'Agent Type' })).toBeTruthy()
    expect(screen.queryByText('found /usr/local/bin/claude')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Register as Target' })).toBeNull()
  })

  it('shows the matching logo for every built-in Agent type', async () => {
    const user = userEvent.setup()
    const adapters = [
      ['universal', 'Universal'],
      ['claude-code', 'Claude Code'],
      ['codex', 'Codex'],
      ['cursor', 'Cursor'],
      ['gemini-cli', 'Gemini CLI'],
      ['opencode', 'OpenCode'],
      ['pi', 'Pi'],
      ['github-copilot', 'GitHub Copilot'],
    ].map(([key, name]) => ({
      key,
      name,
      detection: { status: 'not_detected', evidence: [], detected_at: '2026-01-01T00:00:00Z' },
    }))

    window.fetch = vi.fn().mockImplementation(async (url: RequestInfo | URL) => {
      const u = String(url)
      if (u === '/api/v1/targets/adapters') return mockResponse({ items: adapters, total: adapters.length })
      if (u === '/api/v1/targets') return mockResponse({ items: [mockTargetSummary], total: 1 })
      return mockResponse({ error: { message: 'not found' } }, false, 404)
    })

    renderTargets()
    expect(await screen.findByRole('link', { name: 'Claude User Config' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Add Target' }))

    const trigger = screen.getByRole('combobox', { name: 'Agent Type' })
    expect(trigger.querySelector('[data-agent-logo="universal"]')).toBeTruthy()
    await user.click(trigger)

    const listbox = await screen.findByRole('listbox')
    for (const { key } of adapters) {
      expect(listbox.querySelector(`[data-agent-logo="${key}"]`)).toBeTruthy()
    }
  })

  it('shows last Distribution outcome and stale on registered Targets', async () => {
    window.fetch = vi.fn().mockImplementation(async (url: RequestInfo | URL) => {
      const u = String(url)
      if (u === '/api/v1/targets/adapters') {
        return mockResponse({ items: mockAdapters, total: 1 })
      }
      if (u === '/api/v1/targets') {
        return mockResponse({
          items: [{ ...mockTargetSummary, last_result: 'blocked', stale: true }],
          total: 1,
        })
      }
      return mockResponse({ error: { message: 'not found' } }, false, 404)
    })
    renderTargets()
    expect(await screen.findByText('Blocked')).toBeTruthy()
    expect(screen.getByText('Stale')).toBeTruthy()
  })

  it('lists Agent Type and Scope as labels instead of the stored keys', async () => {
    window.fetch = vi.fn().mockImplementation(async (url: RequestInfo | URL) => {
      const u = String(url)
      if (u === '/api/v1/targets/adapters') {
        return mockResponse({ items: mockAdapters, total: 1 })
      }
      if (u === '/api/v1/targets') {
        return mockResponse({
          items: [
            mockTargetSummary,
            { ...mockTargetSummary, id: 2, name: 'Scratch Dir', adapter: 'custom', scope: 'custom' },
          ],
          total: 2,
        })
      }
      return mockResponse({ error: { message: 'not found' } }, false, 404)
    })
    renderTargets()

    const table = await screen.findByRole('table', { name: 'Registered Targets' })
    const rows = within(table).getAllByRole('row')

    const builtin = within(rows[1]).getAllByRole('cell')
    expect(builtin[1].textContent).toBe('Claude Code')
    expect(builtin[1].querySelector('[data-agent-logo="claude-code"]')).toBeTruthy()
    expect(builtin[2].textContent).toBe('User (global)')

    const custom = within(rows[2]).getAllByRole('cell')
    expect(custom[1].textContent).toBe('Custom Directory')
    expect(custom[2].textContent).toBe('Custom')
  })

  it('registers a custom target via POST /api/v1/targets without adapter/scope/project_root', async () => {
    const user = userEvent.setup()
    renderTargets()
    await screen.findByRole('link', { name: 'Claude User Config' })
    await user.click(screen.getByRole('button', { name: 'Add Target' }))

    const modeSelect = screen.getByRole('combobox', { name: 'Target Type' })
    expect(modeSelect.textContent).toContain('Popular Agent')
    expect(modeSelect.textContent).not.toMatch(/^\s*builtin\s*$/)
    const adapterSelect = screen.getByRole('combobox', { name: 'Agent Type' })
    expect(adapterSelect.textContent).toContain('Claude Code')
    expect(adapterSelect.textContent).not.toMatch(/^\s*claude\s*$/)
    expect(screen.getByRole('combobox', { name: 'Scope' }).textContent).toContain('User (global)')

    const postCall = vi.fn().mockResolvedValue(
      mockResponse({
        id: 2,
        name: 'Custom Agent Skills',
        path: '/tmp/agent-skills',
        adapter: 'custom',
        scope: 'custom',
        created_at: '2026-01-02T00:00:00Z',
        updated_at: '2026-01-02T00:00:00Z',
        direct_skills: [],
        groups: [],
        desired_skills: [],
      }, true, 201),
    )

    vi.mocked(window.fetch).mockImplementation(async (url: RequestInfo | URL, init?: RequestInit) => {
      if (init?.method === 'POST' && String(url) === '/api/v1/targets') {
        return postCall(url, init)
      }
      if (String(url) === '/api/v1/targets/adapters') return mockResponse({ items: mockAdapters, total: 1 })
      if (String(url) === '/api/v1/targets') return mockResponse({ items: [mockTargetSummary], total: 1 })
      if (String(url) === '/api/v1/targets/Custom%20Agent%20Skills') {
        return mockResponse({ ...mockTargetView, id: 2, name: 'Custom Agent Skills', adapter: 'custom' })
      }
      return mockResponse({ error: { message: 'not found' } }, false, 404)
    })

    await user.click(modeSelect)
    const customOption = await screen.findByRole('option', { name: 'Custom Directory' })
    await user.click(customOption)
    expect(modeSelect.textContent).toContain('Custom Directory')
    expect(modeSelect.textContent).not.toMatch(/^\s*custom\s*$/)

    const nameInput = screen.getByPlaceholderText('e.g. Claude User Config')
    await user.type(nameInput, 'Custom Agent Skills')

    const pathInput = screen.getByPlaceholderText('/path/to/target/skills')
    await user.type(pathInput, '/tmp/agent-skills')

    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add' }))

    await waitFor(() => expect(postCall).toHaveBeenCalled())
    const [, init] = postCall.mock.calls[0]
    expect(JSON.parse(init.body)).toEqual({
      name: 'Custom Agent Skills',
      path: '/tmp/agent-skills',
    })
    // A new Target opens its own page, like a new Source or Group.
    expect(await screen.findByRole('heading', { name: 'Custom Agent Skills' })).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('says so and opens the existing Target when its location is already registered', async () => {
    const user = userEvent.setup()
    const notify = vi.fn()
    renderTargets('/targets', notify)
    await screen.findByRole('link', { name: 'Claude User Config' })
    await user.click(screen.getByRole('button', { name: 'Add Target' }))
    vi.mocked(window.fetch).mockImplementation(async (url: RequestInfo | URL, init?: RequestInit) => {
      if (init?.method === 'POST') return mockResponse(mockTargetView)
      if (String(url) === '/api/v1/targets/Claude%20User%20Config') return mockResponse(mockTargetView)
      return mockResponse({ items: [], total: 0 })
    })

    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add' }))

    expect(await screen.findByRole('heading', { name: 'Claude User Config' })).toBeTruthy()
    expect(notify).toHaveBeenCalledWith('Target already registered', {
      description: 'This location is already registered as Claude User Config.',
    })
  })

  it('surfaces the server message under an Adding Target failed alert when the POST fails', async () => {
    const user = userEvent.setup()
    renderTargets()
    await screen.findByRole('link', { name: 'Claude User Config' })
    await user.click(screen.getByRole('button', { name: 'Add Target' }))

    vi.mocked(window.fetch).mockImplementation(async (url: RequestInfo | URL, init?: RequestInit) => {
      if (init?.method === 'POST' && String(url) === '/api/v1/targets') {
        return mockResponse({ error: { message: 'target name already taken' } }, false, 409)
      }
      if (String(url) === '/api/v1/targets/adapters') return mockResponse({ items: mockAdapters, total: 1 })
      if (String(url) === '/api/v1/targets') return mockResponse({ items: [mockTargetSummary], total: 1 })
      return mockResponse({ error: { message: 'not found' } }, false, 404)
    })

    await user.type(screen.getByPlaceholderText('e.g. Claude User Config'), 'Claude User Config')
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add' }))

    expect(await screen.findByText('Adding Target failed')).toBeTruthy()
    expect(screen.getByText('target name already taken')).toBeTruthy()
  })

  it('renders the merged Skill Assignments section with skill-level rows expanded from Groups', async () => {
    renderTargets('/targets/Claude%20User%20Config')
    expect(await screen.findByRole('heading', { name: 'Claude User Config' })).toBeTruthy()

    // Agent Type, Scope and compatible Agent Types read as labels, not the keys the Target stores
    expect((await screen.findAllByText('Claude Code')).length).toBe(2)
    expect(screen.getByText(/Compatible Agent Types/)).toBeTruthy()
    expect(screen.getByText('User (global)')).toBeTruthy()
    expect(screen.queryByText('claude')).toBeNull()

    // One merged section, headed by the direct-assignments count of desired Skills.
    expect(screen.getByRole('heading', { name: /Skill Assignments \(2\)/ })).toBeTruthy()
    // The old dual-block layout is gone.
    expect(screen.queryByRole('heading', { name: 'All Skills List' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Preview desired Skills' })).toBeNull()

    // Each desired Skill is a single row; the Group Assignment expands into its members.
    expect(screen.getAllByRole('link', { name: 'Go Linter' }).length).toBe(1)
    expect(screen.getByRole('link', { name: 'SQL Checker' })).toBeTruthy()
    // Both member Skills carry the originating Group chip as a link.
    expect(screen.getAllByRole('link', { name: 'backend-tools' }).length).toBe(2)
    // Unlinked-row link is icon-only, matching unlink/remove.
    const link = screen.getByRole('button', { name: 'Link Go Linter' })
    expect(link.textContent).toBe('')
    expect(screen.queryByRole('button', { name: 'Link' })).toBeNull()
    // Only a direct Assignment is removable from its row; a Group-only Skill is not.
    expect(screen.getByRole('button', { name: 'Remove Go Linter' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Remove SQL Checker' })).toBeNull()
  })

  it('renders linked-row unlink as an icon-only control from the stored Distribution Status', async () => {
    const linkedView = {
      ...mockTargetView,
      distribution: { ...mockStatus, items: [statusItem({ skill_id: 10, slug: 'go-lint', observed: 'linked', managed: true })] },
    }
    vi.mocked(window.fetch).mockImplementation(async (url: RequestInfo | URL) => {
      const u = String(url)
      if (u === '/api/v1/targets/1' || u === '/api/v1/targets/Claude%20User%20Config') return mockResponse(linkedView)
      if (u === '/api/v1/skills') return mockResponse({ items: [], total: 0 })
      if (u === '/api/v1/groups') return mockResponse({ items: [], total: 0 })
      return mockResponse({ error: { message: 'not found' } }, false, 404)
    })

    renderTargets('/targets/Claude%20User%20Config')
    const unlink = await screen.findByRole('button', { name: 'Unlink Go Linter' })
    expect(unlink.textContent).toBe('')
    expect(screen.queryByRole('button', { name: 'Unlink' })).toBeNull()
  })

  it('assigns a Group through the searchable picker', async () => {
    const user = userEvent.setup()
    const postCall = vi.fn().mockResolvedValue(mockResponse(mockTargetView))
    vi.mocked(window.fetch).mockImplementation(async (url: RequestInfo | URL, init?: RequestInit) => {
      if (init?.method === 'POST' && String(url) === '/api/v1/targets/1/assignments/batch') {
        return postCall(url, init)
      }
      if (String(url) === '/api/v1/targets') return mockResponse({ items: [mockTargetSummary], total: 1 })
      if (String(url) === '/api/v1/targets/1' || String(url) === '/api/v1/targets/Claude%20User%20Config') return mockResponse(mockTargetView)
      if (String(url) === '/api/v1/targets/1/inspect') return mockResponse(mockStatus)
      if (String(url) === '/api/v1/skills') {
        return mockResponse({ items: [{ id: 10, slug: 'go-lint', name: 'Go Linter' }], total: 1 })
      }
      if (String(url) === '/api/v1/groups') {
        return mockResponse({
          items: [
            { id: 1, name: 'backend-tools', member_count: 2 },
            { id: 2, name: 'crew', member_count: 1 },
          ],
          total: 2,
        })
      }
      return mockResponse({ error: { message: 'not found' } }, false, 404)
    })

    renderTargets('/targets/Claude%20User%20Config')
    await screen.findByRole('heading', { name: 'Claude User Config' })
    await user.click(screen.getByRole('combobox', { name: 'Assignment Type' }))
    await user.click(await screen.findByRole('option', { name: 'Skill Group' }))
    expect(screen.getByRole('combobox', { name: 'Assignment Type' }).textContent).toContain('Skill Group')
    expect(screen.getByRole('combobox', { name: 'Assignment Type' }).textContent).not.toMatch(/^\s*group\s*$/)
    const picker = screen.getByRole('combobox', { name: 'Skill Group' })
    await user.click(picker)
    await user.click(await screen.findByRole('option', { name: 'crew' }))
    // A multi-select shows each picked Group as a removable tag beside its trigger.
    expect(within(picker.parentElement as HTMLElement).getByRole('button', { name: 'Remove crew' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Assign' }))
    await waitFor(() => expect(postCall).toHaveBeenCalled())
    expect(JSON.parse((postCall.mock.calls[0][1] as RequestInit).body as string)).toEqual({
      kind: 'group',
      group_ids: [2],
    })
  })

  it('shows an empty Group picker instead of an empty popup when none remain', async () => {
    const user = userEvent.setup()
    renderTargets('/targets/Claude%20User%20Config')
    await screen.findByRole('heading', { name: 'Claude User Config' })
    await user.click(screen.getByRole('combobox', { name: 'Assignment Type' }))
    await user.click(await screen.findByRole('option', { name: 'Skill Group' }))
    const picker = screen.getByRole('combobox', { name: 'Skill Group' })
    expect((picker as HTMLButtonElement).disabled).toBe(true)
    expect(picker.textContent).toContain('No Groups left to assign')
    await user.click(picker)
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('assigns multiple Skills in one submit', async () => {
    const user = userEvent.setup()
    const postCall = vi.fn().mockResolvedValue(mockResponse(mockTargetView))
    vi.mocked(window.fetch).mockImplementation(async (url: RequestInfo | URL, init?: RequestInit) => {
      if (init?.method === 'POST' && String(url) === '/api/v1/targets/1/assignments/batch') {
        return postCall(url, init)
      }
      if (String(url) === '/api/v1/targets') return mockResponse({ items: [mockTargetSummary], total: 1 })
      if (String(url) === '/api/v1/targets/1' || String(url) === '/api/v1/targets/Claude%20User%20Config') return mockResponse(mockTargetView)
      if (String(url) === '/api/v1/targets/1/inspect') return mockResponse(mockStatus)
      if (String(url) === '/api/v1/skills') {
        return mockResponse({
          items: [
            { id: 10, slug: 'go-lint', name: 'Go Linter' },
            { id: 20, slug: 'fmt', name: 'Formatter' },
            { id: 21, slug: 'lint', name: 'Linter' },
          ],
          total: 3,
        })
      }
      if (String(url) === '/api/v1/groups') {
        return mockResponse({ items: [{ id: 1, name: 'backend-tools', member_count: 2 }], total: 1 })
      }
      return mockResponse({ error: { message: 'not found' } }, false, 404)
    })

    renderTargets('/targets/Claude%20User%20Config')
    await screen.findByRole('heading', { name: 'Claude User Config' })
    const picker = screen.getByRole('combobox', { name: 'Single Skill' })
    await user.click(picker)
    await user.click(await screen.findByRole('option', { name: /Formatter/ }))
    await user.click(await screen.findByRole('option', { name: /Linter/ }))
    const tags = within(picker.parentElement as HTMLElement)
    expect(tags.getAllByRole('button', { name: /^Remove / })).toHaveLength(2)
    expect(tags.getByRole('button', { name: 'Remove Formatter (fmt)' })).toBeTruthy()
    expect(tags.getByRole('button', { name: 'Remove Linter (lint)' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Assign' }))
    await waitFor(() => expect(postCall).toHaveBeenCalledTimes(1))
    expect(JSON.parse((postCall.mock.calls[0][1] as RequestInit).body as string)).toEqual({
      kind: 'skill',
      skill_ids: [20, 21],
    })
  })

  it('removes only the direct Assignment from a row, and a Group Assignment from its chip after confirming', async () => {
    const user = userEvent.setup()
    const deleteCall = vi.fn().mockImplementation(async () => mockResponse(mockTargetView))
    vi.mocked(window.fetch).mockImplementation(async (url: RequestInfo | URL, init?: RequestInit) => {
      if (init?.method === 'DELETE' && String(url) === '/api/v1/targets/1/assignments') return deleteCall(url, init)
      if (String(url) === '/api/v1/targets/1' || String(url) === '/api/v1/targets/Claude%20User%20Config') return mockResponse(mockTargetView)
      if (String(url) === '/api/v1/skills') return mockResponse({ items: [], total: 0 })
      if (String(url) === '/api/v1/groups') return mockResponse({ items: [], total: 0 })
      return mockResponse({ error: { message: 'not found' } }, false, 404)
    })
    renderTargets('/targets/Claude%20User%20Config')
    await screen.findByRole('heading', { name: 'Claude User Config' })
    const deletedIds = (call: number) => JSON.parse((deleteCall.mock.calls[call][1] as RequestInit).body as string)

    // Go Linter is backed by a direct Assignment (101) and a Group one (102); the row drops only 101.
    await user.click(screen.getByRole('button', { name: 'Remove Go Linter' }))
    await waitFor(() => expect(deleteCall).toHaveBeenCalledTimes(1))
    expect(deletedIds(0)).toEqual({ assignment_ids: [101] })
    expect((deleteCall.mock.calls[0][1] as RequestInit).headers).toEqual({ 'Content-Type': 'application/json' })

    // The Group chip asks first, then drops only the Group Assignment.
    await user.click(screen.getByRole('button', { name: /Remove Group backend-tools/ }))
    expect(await screen.findByRole('heading', { name: 'Remove Group backend-tools?' })).toBeTruthy()
    expect(deleteCall).toHaveBeenCalledTimes(1)
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Remove' }))
    await waitFor(() => expect(deleteCall).toHaveBeenCalledTimes(2))
    expect(deletedIds(1)).toEqual({ assignment_ids: [102] })
  })

  it('shows error state for a Target that fails to load', async () => {
    renderTargets('/targets/nonexistent')
    expect(await screen.findByText('Could not load Target')).toBeTruthy()
  })

  it('says Target not found for a 404, not a load failure', async () => {
    vi.mocked(window.fetch).mockImplementation(async () =>
      new Response(JSON.stringify({ error: { code: 'not_found', message: 'target "ghost" not found' } }), { status: 404 }),
    )
    renderTargets('/targets/ghost')
    expect(await screen.findByText('Target not found')).toBeTruthy()
    expect(screen.queryByText('Could not load Target')).toBeNull()
    expect(screen.getByRole('link', { name: 'All Targets' }).getAttribute('href')).toBe('/targets')
  })

  it('marks only detected adapters as Detected in the adapter picker', async () => {
    const user = userEvent.setup()
    const multiStatusAdapters = [
      { key: 'a1', name: 'Adapter 1', detection: { status: 'detected', evidence: ['e1'], detected_at: '2026-01-01T00:00:00Z' } },
      { key: 'a2', name: 'Adapter 2', detection: { status: 'not_detected', evidence: [], detected_at: '2026-01-01T00:00:00Z' } },
      { key: 'a3', name: 'Adapter 3', detection: { status: 'unknown', evidence: [], detected_at: '2026-01-01T00:00:00Z' } },
      { key: 'a4', name: 'Adapter 4', detection: { status: 'not_applicable', evidence: [], detected_at: '2026-01-01T00:00:00Z' } },
    ]

    vi.mocked(window.fetch).mockImplementation(async (url: RequestInfo | URL) => {
      const u = String(url)
      if (u === '/api/v1/targets/adapters') return mockResponse({ items: multiStatusAdapters, total: 4 })
      if (u === '/api/v1/targets') return mockResponse({ items: [], total: 0 })
      return mockResponse({ error: { message: 'not found' } }, false, 404)
    })

    renderTargets('/targets')
    await user.click(await screen.findByRole('button', { name: 'Add Target' }))
    await user.click(screen.getByRole('combobox', { name: 'Agent Type' }))

    const options = await screen.findAllByRole('option')
    expect(options.map((o) => o.textContent)).toEqual([
      'Adapter 1Detected',
      'Adapter 2',
      'Adapter 3',
      'Adapter 4',
    ])
  })

  it('handles target names with % characters without double decoding or URIError', async () => {
    const specialTargetSummary = {
      id: 99,
      name: '100% coverage',
      path: '/tmp/coverage',
      adapter: 'custom',
      scope: 'custom',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    }
    const specialTargetView = {
      ...mockTargetView,
      id: 99,
      name: '100% coverage',
    }

    vi.mocked(window.fetch).mockImplementation(async (url: RequestInfo | URL) => {
      const u = String(url)
      if (u === '/api/v1/targets') return mockResponse({ items: [specialTargetSummary], total: 1 })
      if (u === '/api/v1/targets/100%25%20coverage') return mockResponse(specialTargetView)
      if (u === '/api/v1/targets/99/inspect') return mockResponse({ ...mockStatus, target_id: 99, name: '100% coverage' })
      if (u === '/api/v1/skills') return mockResponse({ items: [], total: 0 })
      if (u === '/api/v1/groups') return mockResponse({ items: [], total: 0 })
      return mockResponse({ error: { message: 'not found' } }, false, 404)
    })

    renderTargets('/targets/100%25%20coverage')
    expect(await screen.findByRole('heading', { name: '100% coverage' })).toBeTruthy()
  })
  it('shows the stored Distribution Status without inspecting until Inspect is clicked', async () => {
    const user = userEvent.setup()
    const inspectedAt = new Date(Date.now() - 5 * 60_000).toISOString()
    const view = { ...mockTargetView, distribution: { ...mockStatus, inspected_at: inspectedAt } }
    const inspectCall = vi.fn().mockImplementation(async () =>
      mockResponse({ ...mockStatus, items: [statusItem({ skill_id: 11, slug: 'sql-check', observed: 'linked', managed: true })] }),
    )
    vi.mocked(window.fetch).mockImplementation(async (url: RequestInfo | URL, init?: RequestInit) => {
      const u = String(url)
      if (u === '/api/v1/targets/1/inspect' && init?.method === 'POST') return inspectCall()
      if (u === '/api/v1/targets/Claude%20User%20Config') return mockResponse(view)
      if (u === '/api/v1/skills' || u === '/api/v1/groups') return mockResponse({ items: [], total: 0 })
      return mockResponse({ error: { message: 'not found' } }, false, 404)
    })

    renderTargets('/targets/Claude%20User%20Config')
    await screen.findByRole('heading', { name: 'Claude User Config' })
    expect(screen.getByText('5 minutes ago')).toBeTruthy()
    expect(inspectCall).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Inspect' }))
    await waitFor(() => expect(inspectCall).toHaveBeenCalledTimes(1))
    expect(await screen.findByRole('button', { name: 'Unlink SQL Checker' })).toBeTruthy()
  })

  it('keeps no-longer-desired links as Pending removal rows that can be unlinked', async () => {
    const user = userEvent.setup()
    const view = {
      ...mockTargetView,
      distribution: {
        ...mockStatus,
        items: [
          statusItem({ skill_id: 10, slug: 'go-lint', observed: 'linked', managed: true }),
          statusItem({ skill_id: 30, slug: 'old-skill', observed: 'linked', managed: true, desired: 'absent' }),
          statusItem({ skill_id: 31, slug: 'gone-skill', observed: 'missing' }),
        ],
      },
    }
    const unlinkCall = vi.fn().mockImplementation(async () =>
      mockResponse({ ...view.distribution, items: [view.distribution.items[0]] }),
    )
    vi.mocked(window.fetch).mockImplementation(async (url: RequestInfo | URL, init?: RequestInit) => {
      const u = String(url)
      if (u === '/api/v1/targets/1/unlink' && init?.method === 'POST') return unlinkCall(url, init)
      if (u === '/api/v1/targets/Claude%20User%20Config') return mockResponse(view)
      if (u === '/api/v1/skills' || u === '/api/v1/groups') return mockResponse({ items: [], total: 0 })
      return mockResponse({ error: { message: 'not found' } }, false, 404)
    })

    renderTargets('/targets/Claude%20User%20Config')
    await screen.findByRole('heading', { name: 'Claude User Config' })
    // A desired Skill that is missing on disk is not an orphan; the absent Managed Link is.
    expect(screen.getByRole('button', { name: 'All (3)' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Linked (1)' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Unlinked (1)' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Pending removal (1)' }))
    expect(screen.getByText('Pending removal')).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Go Linter' })).toBeNull()
    expect(screen.queryByText('gone-skill')).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Unlink old-skill' }))
    await waitFor(() => expect(unlinkCall).toHaveBeenCalledTimes(1))
    expect(JSON.parse((unlinkCall.mock.calls[0][1] as RequestInit).body as string)).toEqual({ skill_ids: [30] })
    await waitFor(() => expect(screen.queryByRole('button', { name: /Pending removal/ })).toBeNull())
  })

  it('counts link states across every page, not just the visible one', async () => {
    const skills = Array.from({ length: 12 }, (_, n) => ({
      id: 100 + n,
      slug: `skill-${String(n).padStart(2, '0')}`,
      name: `Skill ${String(n).padStart(2, '0')}`,
      reasons: [{ assignment_id: 500 + n, kind: 'skill' }],
    }))
    const view = {
      ...mockTargetView,
      groups: [],
      desired_skills: skills,
      // Only the last two (on page 2) are linked.
      distribution: {
        ...mockStatus,
        items: skills.slice(10).map((d) => statusItem({ skill_id: d.id, slug: d.slug, observed: 'linked', managed: true })),
      },
    }
    vi.mocked(window.fetch).mockImplementation(async (url: RequestInfo | URL) => {
      const u = String(url)
      if (u === '/api/v1/targets/Claude%20User%20Config') return mockResponse(view)
      if (u === '/api/v1/skills' || u === '/api/v1/groups') return mockResponse({ items: [], total: 0 })
      return mockResponse({ error: { message: 'not found' } }, false, 404)
    })

    const user = userEvent.setup()
    renderTargets('/targets/Claude%20User%20Config')
    await screen.findByRole('heading', { name: 'Claude User Config' })
    expect(screen.getByRole('button', { name: 'Linked (2)' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Unlinked (10)' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Linked (2)' }))
    expect(screen.getByRole('link', { name: 'Skill 10' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Skill 11' })).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Skill 00' })).toBeNull()
  })

  it('previews a dry-run Distribution plan and distributes only after confirming', async () => {
    const user = userEvent.setup()
    const plan = (dryRun: boolean) => ({
      target_id: 1,
      dry_run: dryRun,
      outcome: 'blocked',
      stale: false,
      items: [
        { skill_id: 10, slug: 'go-lint', desired: 'present', observed: 'missing', action: 'create', result: 'created' },
        { skill_id: 30, slug: 'old-skill', desired: 'absent', observed: 'linked', action: 'remove', result: 'removed' },
        { skill_id: 11, slug: 'sql-check', desired: 'present', observed: 'conflict', action: 'none', result: 'blocked_conflict' },
      ],
      summary: { total: 3, no_op: 0, created: 1, removed: 1, adopted: 0, blocked_conflict: 1, blocked_broken: 0, ownership_lost: 0, failed: 0 },
    })
    const distributeCall = vi.fn().mockImplementation(async (_url: unknown, init: RequestInit) =>
      mockResponse(plan(JSON.parse(init.body as string).dry_run)),
    )
    const targetReads = vi.fn()
    vi.mocked(window.fetch).mockImplementation(async (url: RequestInfo | URL, init?: RequestInit) => {
      const u = String(url)
      if (u === '/api/v1/targets/1/distribute') return distributeCall(url, init)
      if (u === '/api/v1/targets/1' || u === '/api/v1/targets/Claude%20User%20Config') {
        targetReads()
        return mockResponse(mockTargetView)
      }
      if (u === '/api/v1/skills' || u === '/api/v1/groups') return mockResponse({ items: [], total: 0 })
      return mockResponse({ error: { message: 'not found' } }, false, 404)
    })

    const notify = vi.fn()
    renderTargets('/targets/Claude%20User%20Config', notify)
    await screen.findByRole('heading', { name: 'Claude User Config' })
    await user.click(screen.getByRole('button', { name: 'Distribute' }))

    const dialog = await screen.findByRole('alertdialog')
    expect(await within(dialog).findByRole('heading', { name: 'Will create (1)' })).toBeTruthy()
    expect(within(dialog).getByText('go-lint')).toBeTruthy()
    expect(within(dialog).getByRole('heading', { name: 'Will remove (1)' })).toBeTruthy()
    expect(within(dialog).getByText('old-skill')).toBeTruthy()
    expect(within(dialog).getByText('sql-check · Blocked by conflict')).toBeTruthy()
    expect(distributeCall).toHaveBeenCalledTimes(1)
    expect(JSON.parse((distributeCall.mock.calls[0][1] as RequestInit).body as string)).toEqual({ dry_run: true })

    await user.click(within(dialog).getByRole('button', { name: 'Distribute' }))
    await waitFor(() => expect(distributeCall).toHaveBeenCalledTimes(2))
    expect(JSON.parse((distributeCall.mock.calls[1][1] as RequestInit).body as string)).toEqual({ dry_run: false })
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    // The stored status is re-read with a GET, not a new inspection.
    await waitFor(() => expect(targetReads).toHaveBeenCalledTimes(2))
    // A blocked run is reported as a warning that stays until dismissed.
    expect(notify).toHaveBeenCalledWith('Distribution finished', {
      description: 'Blocked · 1 created · 1 removed · 1 blocked',
      tone: 'warning',
      timeout: 0,
    })
  })

  it('shows plan.error when dry-run distribution fails at the Target gate', async () => {
    const user = userEvent.setup()
    const failedPlan = {
      target_id: 1,
      dry_run: true,
      outcome: 'failed',
      error: 'Target directory is redirected through a symlink',
      stale: false,
      items: [],
      summary: { total: 0, no_op: 0, created: 0, removed: 0, adopted: 0, blocked_conflict: 0, blocked_broken: 0, ownership_lost: 0, failed: 0 },
    }
    vi.mocked(window.fetch).mockImplementation(async (url: RequestInfo | URL) => {
      const u = String(url)
      if (u === '/api/v1/targets/1/distribute') return mockResponse(failedPlan)
      if (u === '/api/v1/targets/Claude%20User%20Config') return mockResponse(mockTargetView)
      if (u === '/api/v1/skills' || u === '/api/v1/groups') return mockResponse({ items: [], total: 0 })
      return mockResponse({ error: { message: 'not found' } }, false, 404)
    })

    renderTargets('/targets/Claude%20User%20Config')
    await screen.findByRole('heading', { name: 'Claude User Config' })
    await user.click(screen.getByRole('button', { name: 'Distribute' }))

    const dialog = await screen.findByRole('alertdialog')
    expect(await within(dialog).findByText('Target directory is redirected through a symlink')).toBeTruthy()
    expect(within(dialog).queryByText('No Skills assigned to this Target yet.')).toBeNull()
    expect((within(dialog).getByRole('button', { name: 'Distribute' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('links purely numeric Target names by numeric id to avoid route id collisions', async () => {
    const numericTarget = {
      ...mockTargetSummary,
      id: 7,
      name: '2024',
      path: '/tmp/2024/.claude/skills',
      scope: 'project',
      project_root: '/tmp/2024',
    }
    vi.mocked(window.fetch).mockImplementation(async (url: RequestInfo | URL) => {
      const u = String(url)
      if (u === '/api/v1/targets') return mockResponse({ items: [numericTarget], total: 1 })
      if (u === '/api/v1/targets/adapters') return mockResponse({ items: mockAdapters, total: mockAdapters.length })
      return mockResponse({ error: { message: 'not found' } }, false, 404)
    })

    renderTargets('/targets')
    const link = await screen.findByRole('link', { name: '2024' })
    expect(link.getAttribute('href')).toBe('/targets/7')
  })
})
