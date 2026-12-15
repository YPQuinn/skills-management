import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { GroupsIndex, GroupExplorer } from './groups'
import { LocaleProvider } from './locale-provider'
import { forgetTargetAdapters } from './target-api'

import { setupMatchMedia } from './source-fixtures'

setupMatchMedia()

function mockResponse(data: any, ok = true, status = 200) {
  return new Response(JSON.stringify(data), {
    status: ok ? status : 400,
    headers: { 'Content-Type': 'application/json' },
  })
}

const mockGroupSummary = {
  id: 1,
  name: 'backend-tools',
  member_count: 2,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-02T00:00:00Z',
}

const mockGroupView = {
  id: 1,
  name: 'backend-tools',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-02T00:00:00Z',
  members: [
    { id: 10, slug: 'go-lint', name: 'Go Linter' },
    { id: 11, slug: 'sql-check', name: 'SQL Checker' },
  ],
  targets: [{
    id: 100,
    name: 'Dev Server',
    path: '/tmp/dev/skills',
    adapter: 'claude',
    scope: 'user',
    last_result: 'succeeded',
  }],
}

const mockAdapters = {
  items: [
    {
      key: 'claude',
      name: 'Claude Code',
      detection: { status: 'detected', evidence: [], detected_at: '2026-01-01T00:00:00Z' },
    },
  ],
  total: 1,
}

const mockSkills = {
  items: [
    { id: 10, slug: 'go-lint', name: 'Go Linter', binding: { source_name: 'local-one' } },
    { id: 11, slug: 'sql-check', name: 'SQL Checker', binding: { source_name: 'local-one' } },
    { id: 12, slug: 'docker-fmt', name: 'Docker Formatter' },
    { id: 13, slug: 'k8s-apply', name: 'K8s Apply' },
    { id: 14, slug: 'handoff', name: 'handoff' },
  ],
  total: 5,
}

function renderGroups(initialEntry = '/groups') {
  return render(
    <LocaleProvider>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/groups" element={<GroupsIndex />} />
          <Route path="/groups/:name" element={<GroupExplorer />} />
        </Routes>
      </MemoryRouter>
    </LocaleProvider>,
  )
}

describe('Groups UI', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    forgetTargetAdapters()
    window.fetch = vi.fn().mockImplementation(async (url: RequestInfo | URL) => {
      const u = String(url)
      if (u === '/api/v1/groups') {
        return mockResponse({ items: [mockGroupSummary], total: 1 })
      }
      if (u === '/api/v1/groups/backend-tools') {
        return mockResponse(mockGroupView)
      }
      if (u === '/api/v1/skills') {
        return mockResponse(mockSkills)
      }
      if (u === '/api/v1/targets/adapters') {
        return mockResponse(mockAdapters)
      }
      return mockResponse({ error: { message: 'not found' } }, false, 404)
    })
  })

  afterEach(() => cleanup())

  it('renders groups list with skill count and links', async () => {
    renderGroups()
    expect(await screen.findByRole('list', { name: 'Managed Groups' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'backend-tools' })).toBeTruthy()
    expect(screen.getByText('2')).toBeTruthy()
    expect(screen.getByText('Skills')).toBeTruthy()
    expect(screen.queryByRole('table')).toBeNull()
  })

  it('creates a Group and opens its detail page', async () => {
    const user = userEvent.setup()
    renderGroups()
    await screen.findByRole('link', { name: 'backend-tools' })

    const postCall = vi.fn().mockResolvedValue(
      mockResponse({
        id: 2,
        name: 'frontend-tools',
        created_at: '2026-01-03T00:00:00Z',
        updated_at: '2026-01-03T00:00:00Z',
      }, true, 201),
    )

    vi.mocked(window.fetch).mockImplementation(async (url: RequestInfo | URL, init?: RequestInit) => {
      if (init?.method === 'POST' && String(url) === '/api/v1/groups') {
        return postCall(url, init)
      }
      if (String(url) === '/api/v1/groups') {
        return mockResponse({
          items: [
            mockGroupSummary,
            { id: 2, name: 'frontend-tools', member_count: 0, created_at: '2026-01-03T00:00:00Z', updated_at: '2026-01-03T00:00:00Z' },
          ],
          total: 2,
        })
      }
      if (String(url) === '/api/v1/groups/frontend-tools') {
        return mockResponse({ ...mockGroupView, id: 2, name: 'frontend-tools', members: [], targets: [] })
      }
      if (String(url) === '/api/v1/targets/adapters') return mockResponse(mockAdapters)
      return mockResponse({ items: [], total: 0 })
    })

    await user.click(screen.getByRole('button', { name: 'Create Group' }))
    const input = screen.getByPlaceholderText('e.g. backend-dev-tools')
    await user.type(input, 'frontend-tools')
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Create Group' }))

    await waitFor(() => expect(postCall).toHaveBeenCalled())
    const [, init] = postCall.mock.calls[0]
    expect(JSON.parse(init.body)).toEqual({ name: 'frontend-tools' })
    expect(await screen.findByRole('heading', { name: 'frontend-tools' })).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('renders group detail page with members and targets by stable name route', async () => {
    renderGroups('/groups/backend-tools')
    expect(await screen.findByRole('heading', { name: 'backend-tools' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Go Linter' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'SQL Checker' })).toBeTruthy()
    expect(screen.getAllByRole('link', { name: 'local-one' })).toHaveLength(2)
    expect(screen.getByRole('heading', { name: 'Assigned Targets (1)' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Dev Server' }).getAttribute('href')).toBe('/targets/Dev%20Server')
    expect(screen.getByText('Claude Code')).toBeTruthy()
    expect(screen.getByText('User (global)')).toBeTruthy()
    expect(screen.getByText('/tmp/dev/skills')).toBeTruthy()
    expect(screen.getByText('Succeeded')).toBeTruthy()
    expect(screen.queryByText(/ID #/)).toBeNull()
  })

  it('points an unassigned Group at the Targets page', async () => {
    vi.mocked(window.fetch).mockImplementation(async (url: RequestInfo | URL) => {
      const u = String(url)
      if (u === '/api/v1/groups') return mockResponse({ items: [mockGroupSummary], total: 1 })
      if (u === '/api/v1/groups/backend-tools') return mockResponse({ ...mockGroupView, targets: [] })
      if (u === '/api/v1/skills') return mockResponse(mockSkills)
      if (u === '/api/v1/targets/adapters') return mockResponse(mockAdapters)
      return mockResponse({ error: { message: 'not found' } }, false, 404)
    })
    renderGroups('/groups/backend-tools')
    expect(await screen.findByRole('heading', { name: 'Assigned Targets (0)' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Go to Targets' }).getAttribute('href')).toBe('/targets')
    expect(screen.queryByText(/ID #/)).toBeNull()
  })

  it('shows the Skill name in the add-member trigger after selection', async () => {
    const user = userEvent.setup()
    renderGroups('/groups/backend-tools')
    expect(await screen.findByRole('heading', { name: 'backend-tools' })).toBeTruthy()

    const skillSelect = screen.getByRole('combobox', { name: 'Select a Skill to add' })
    await user.click(skillSelect)
    expect(await screen.findByRole('option', { name: /^handoff$/ })).toBeTruthy()
    expect(screen.queryByRole('option', { name: 'handoff (handoff)' })).toBeNull()
    await user.click(await screen.findByRole('option', { name: 'Docker Formatter (docker-fmt)' }))

    // A multi-select shows each picked Skill as a removable tag beside its trigger.
    const field = skillSelect.parentElement as HTMLElement
    expect(within(field).getByText('Docker Formatter (docker-fmt)')).toBeTruthy()
    expect(within(field).getByRole('button', { name: 'Remove Docker Formatter (docker-fmt)' })).toBeTruthy()
    expect(field.textContent).not.toMatch(/^\s*12\s*$/)
  })

  it('adds multiple selected Skills in one POST', async () => {
    const user = userEvent.setup()
    renderGroups('/groups/backend-tools')
    expect(await screen.findByRole('heading', { name: 'backend-tools' })).toBeTruthy()

    const postCall = vi.fn().mockResolvedValue(
      mockResponse({
        ...mockGroupView,
        members: [
          ...mockGroupView.members,
          { id: 12, slug: 'docker-fmt', name: 'Docker Formatter' },
          { id: 13, slug: 'k8s-apply', name: 'K8s Apply' },
        ],
      }),
    )

    vi.mocked(window.fetch).mockImplementation(async (url: RequestInfo | URL, init?: RequestInit) => {
      if (init?.method === 'POST' && String(url) === '/api/v1/groups/1/members') {
        return postCall(url, init)
      }
      if (String(url) === '/api/v1/groups') return mockResponse({ items: [mockGroupSummary], total: 1 })
      if (String(url) === '/api/v1/groups/backend-tools') return mockResponse(mockGroupView)
      if (String(url) === '/api/v1/skills') return mockResponse(mockSkills)
      return mockResponse({ error: { message: 'not found' } }, false, 404)
    })

    const skillSelect = screen.getByRole('combobox', { name: 'Select a Skill to add' })
    await user.click(skillSelect)
    await user.click(await screen.findByRole('option', { name: 'Docker Formatter (docker-fmt)' }))
    await user.click(await screen.findByRole('option', { name: 'K8s Apply (k8s-apply)' }))
    const field = skillSelect.parentElement as HTMLElement
    expect(within(field).getAllByRole('button', { name: /^Remove / })).toHaveLength(2)
    await user.click(screen.getByRole('button', { name: 'Add Skill' }))

    await waitFor(() => expect(postCall).toHaveBeenCalled())
    const [, init] = postCall.mock.calls[0]
    expect(JSON.parse(init.body)).toEqual({ skill_ids: [12, 13] })
    // A submitted selection clears, so the next add starts empty.
    await waitFor(() => {
      const cleared = screen.getByRole('combobox', { name: 'Select a Skill to add' }).parentElement as HTMLElement
      expect(within(cleared).queryAllByRole('button', { name: /^Remove / })).toHaveLength(0)
    })
  })

  it('removes member when remove button is clicked and sends Content-Type application/json', async () => {
    const user = userEvent.setup()
    renderGroups('/groups/backend-tools')
    await screen.findByRole('heading', { name: 'backend-tools' })

    const updatedGroupView = {
      ...mockGroupView,
      members: [{ id: 11, slug: 'sql-check', name: 'SQL Checker' }],
    }

    const deleteCall = vi.fn().mockResolvedValue(mockResponse(updatedGroupView))

    vi.mocked(window.fetch).mockImplementation(async (url: RequestInfo | URL, init?: RequestInit) => {
      if (init?.method === 'DELETE' && String(url) === '/api/v1/groups/1/members/10') {
        return deleteCall(url, init)
      }
      if (String(url) === '/api/v1/groups') return mockResponse({ items: [mockGroupSummary], total: 1 })
      if (String(url) === '/api/v1/groups/backend-tools') return mockResponse(mockGroupView)
      if (String(url) === '/api/v1/skills') return mockResponse(mockSkills)
      return mockResponse({ error: { message: 'not found' } }, false, 404)
    })

    const removeBtn = screen.getByRole('button', { name: 'Remove Go Linter from group' })
    await user.click(removeBtn)

    await waitFor(() => expect(deleteCall).toHaveBeenCalled())
    const deleteInit = deleteCall.mock.calls[0][1] as RequestInit
    expect(deleteInit.headers).toEqual({ 'Content-Type': 'application/json' })
    expect(screen.queryByRole('link', { name: 'Go Linter' })).toBeNull()
  })

  it('tells a missing Group apart from a failed load', async () => {
    vi.mocked(window.fetch).mockImplementation(async (url: RequestInfo | URL) => {
      if (String(url) === '/api/v1/groups/nonexistent') {
        return new Response(JSON.stringify({ error: { code: 'not_found', message: 'group "nonexistent" not found' } }), { status: 404 })
      }
      if (String(url) === '/api/v1/groups/broken') return mockResponse({ error: { message: 'database is locked' } }, false, 500)
      return mockResponse({ items: [], total: 0 })
    })
    renderGroups('/groups/nonexistent')
    expect(await screen.findByText('Group not found')).toBeTruthy()
    expect(screen.queryByText('Could not load Group')).toBeNull()
    cleanup()

    renderGroups('/groups/broken')
    expect(await screen.findByText('Could not load Group')).toBeTruthy()
    expect(screen.getByText('database is locked')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'All Groups' }).getAttribute('href')).toBe('/groups')
  })

  it('handles group names with % characters without double decoding or URIError', async () => {
    const specialGroupSummary = {
      id: 5,
      name: 'ops%20team',
      member_count: 1,
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    }
    const specialGroupView = {
      ...mockGroupView,
      id: 5,
      name: 'ops%20team',
    }

    vi.mocked(window.fetch).mockImplementation(async (url: RequestInfo | URL) => {
      const u = String(url)
      if (u === '/api/v1/groups') return mockResponse({ items: [specialGroupSummary], total: 1 })
      if (u === '/api/v1/groups/ops%2520team') return mockResponse(specialGroupView)
      if (u === '/api/v1/skills') return mockResponse(mockSkills)
      return mockResponse({ error: { message: 'not found' } }, false, 404)
    })

    renderGroups('/groups/ops%2520team')
    expect(await screen.findByRole('heading', { name: 'ops%20team' })).toBeTruthy()
  })

  it('titles a failed member change by the change, not as a load failure', async () => {
    const user = userEvent.setup()
    renderGroups('/groups/backend-tools')
    await screen.findByRole('heading', { name: 'backend-tools' })
    vi.mocked(window.fetch).mockImplementation(async (_url: RequestInfo | URL, init?: RequestInit) => {
      if (init?.method === 'DELETE') return mockResponse({ error: { message: 'store is locked' } }, false, 409)
      return mockResponse(mockGroupView)
    })

    await user.click(screen.getByRole('button', { name: 'Remove Go Linter from group' }))

    expect(await screen.findByText('Removing Group member failed')).toBeTruthy()
    expect(screen.getByText('store is locked')).toBeTruthy()
    expect(screen.queryByText('Could not load Group')).toBeNull()
    expect(screen.getByRole('heading', { name: 'backend-tools' })).toBeTruthy()
  })

  it('searches Groups by name and keeps the search in the URL for the way back', async () => {
    const user = userEvent.setup()
    vi.mocked(window.fetch).mockImplementation(async (url: RequestInfo | URL) => {
      const u = String(url)
      if (u === '/api/v1/groups') {
        return mockResponse({ items: [mockGroupSummary, { ...mockGroupSummary, id: 2, name: 'frontend-tools' }], total: 2 })
      }
      if (u === '/api/v1/groups/frontend-tools') return mockResponse({ ...mockGroupView, id: 2, name: 'frontend-tools' })
      if (u === '/api/v1/skills') return mockResponse(mockSkills)
      if (u === '/api/v1/targets/adapters') return mockResponse(mockAdapters)
      return mockResponse({ error: { message: 'not found' } }, false, 404)
    })
    renderGroups()
    await screen.findByRole('link', { name: 'backend-tools' })

    await user.type(screen.getByLabelText('Search Groups'), 'front')
    expect(screen.queryByRole('link', { name: 'backend-tools' })).toBeNull()
    await user.click(screen.getByRole('link', { name: 'frontend-tools' }))

    expect(await screen.findByRole('heading', { name: 'frontend-tools' })).toBeTruthy()
    await user.click(screen.getByRole('link', { name: 'All Groups' }))
    expect(await screen.findByRole('link', { name: 'frontend-tools' })).toBeTruthy()
    expect((screen.getByLabelText('Search Groups') as HTMLInputElement).value).toBe('front')
    expect(screen.queryByRole('link', { name: 'backend-tools' })).toBeNull()

    await user.clear(screen.getByLabelText('Search Groups'))
    await user.type(screen.getByLabelText('Search Groups'), 'zzz')
    expect(screen.getByText('No Groups match your search.')).toBeTruthy()
  })
})
