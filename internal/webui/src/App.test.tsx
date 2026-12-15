import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { ThemeProvider } from './theme-provider'

// Mock matchMedia for Appica
window.matchMedia = window.matchMedia || function() {
  return {
    matches: false,
    addListener: function() {},
    removeListener: function() {},
    addEventListener: function() {},
    removeEventListener: function() {},
    dispatchEvent: function() {}
  }
}

function renderApp() {
  return render(
    <BrowserRouter>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </BrowserRouter>
  )
}

function mockResponse(body: unknown, ok = true): Response {
  return new Response(JSON.stringify(body), {
    status: ok ? 200 : 400,
    headers: { 'Content-Type': 'application/json' }
  })
}

// Section chunks still load the Appica tree while the Tone migration is in
// flight; warm them once so the first lazy route resolves within findBy's window.
beforeAll(() => Promise.all([import('./skills'), import('./sources'), import('./groups'), import('./targets'), import('./setup')]), 30_000)

describe('App routing and state', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    window.history.pushState({}, '', '/')
    window.fetch = vi.fn().mockImplementation(async () => mockResponse({ state: 'ready' }))
  })

  afterEach(() => {
    cleanup()
  })

  it('renders setup form on uninitialized state', async () => {
    vi.mocked(window.fetch).mockImplementation(async () => mockResponse({ state: 'uninitialized' }))
    
    renderApp()
    
    expect(await screen.findByText('Welcome to Skill Manager')).toBeTruthy()
  })

  it('redirects to skills page on ready state', async () => {
    vi.mocked(window.fetch).mockImplementation(async () => mockResponse({ state: 'ready' }))
    
    renderApp()
    
    expect(await screen.findByRole('heading', { name: 'Skills' })).toBeTruthy()
    // Verify navigation links are present
    expect(screen.getByRole('link', { name: 'Sources' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Groups' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Targets' })).toBeTruthy()
  })
  
  it('renders recover action on state_missing state', async () => {
    vi.mocked(window.fetch).mockImplementation(async () => mockResponse({ state: 'state_missing', message: 'Missing state file' }))

    renderApp()

    expect(await screen.findByRole('heading', { name: 'State database is missing' })).toBeTruthy()
    expect(screen.getByText('Missing state file')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Initialize' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Recover Store' })).toBeTruthy()
  })

  it('renders clear error on invalid state', async () => {
    vi.mocked(window.fetch).mockImplementation(async () => mockResponse({ state: 'invalid', message: 'Invalid DB schema' }))
    
    renderApp()
    
    expect(await screen.findByRole('heading', { name: 'State database is invalid' })).toBeTruthy()
    expect(screen.queryByText('Error: invalid')).toBeNull()
    expect(screen.getByText('Invalid DB schema')).toBeTruthy()
  })

  it('renders a useful error surface on status-fetch failure', async () => {
    vi.mocked(window.fetch).mockRejectedValue(new Error('Network offline'))
    
    renderApp()
    
    expect(await screen.findByText('Server Error')).toBeTruthy()
    expect(screen.getByText(/Failed to fetch application status/)).toBeTruthy()
  })

  it('retries the status check from the error surface', async () => {
    vi.mocked(window.fetch).mockRejectedValueOnce(new Error('Network offline'))

    renderApp()
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Retry' }))

    expect(await screen.findByRole('heading', { name: 'Skills' })).toBeTruthy()
  })
})

describe('Deep links', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    window.fetch = vi.fn().mockImplementation(async () => mockResponse({ state: 'ready' }))
  })

  afterEach(() => {
    cleanup()
  })

  it('renders skills shell for nested skill routes', async () => {
    // Only the status check succeeds; a Skill body built from the status
    // payload would crash the detail view after the assertion.
    vi.mocked(window.fetch).mockImplementation(async (url: RequestInfo | URL) =>
      String(url) === '/api/v1/status' ? mockResponse({ state: 'ready' }) : mockResponse({ error: { message: 'Not found' } }, false),
    )
    window.history.pushState({}, '', '/skills/example-skill?tab=synchronization')
    renderApp()
    expect(await screen.findByRole('heading', { name: 'Skills' })).toBeTruthy()
  })
  
  it('renders targets shell for nested target routes', async () => {
    window.history.pushState({}, '', '/targets/pi-user')
    renderApp()
    expect(await screen.findByRole('link', { name: 'All Targets' })).toBeTruthy()
  })

  it('renders unknown routes inside the shell with a way back to Skills', async () => {
    window.history.pushState({}, '', '/nowhere')
    renderApp()
    expect(await screen.findByRole('heading', { name: 'Not Found' })).toBeTruthy()
    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'All Skills' }).getAttribute('href')).toBe('/skills')
  })

  it('keeps the shell mounted while switching sections', async () => {
    vi.mocked(window.fetch).mockImplementation(async (url: RequestInfo | URL) =>
      mockResponse(String(url) === '/api/v1/status' ? { state: 'ready' } : { items: [], total: 0 }),
    )
    window.history.pushState({}, '', '/skills')
    renderApp()
    await screen.findByRole('heading', { name: 'Skills' })
    const nav = screen.getByRole('navigation', { name: 'Main navigation' })

    await userEvent.setup().click(screen.getByRole('link', { name: 'Sources' }))

    expect(await screen.findByRole('heading', { name: 'Sources' })).toBeTruthy()
    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBe(nav)
  })
})

describe('Setup validation', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    window.history.pushState({}, '', '/')
    window.fetch = vi.fn().mockImplementation(async () => mockResponse({ state: 'uninitialized' }))
  })

  afterEach(() => {
    cleanup()
  })

  it('validates absolute paths client-side', async () => {
    vi.mocked(window.fetch).mockImplementation(async () => mockResponse({ state: 'uninitialized' }))
    
    renderApp()
    
    await screen.findByText('Welcome to Skill Manager')
    
    const input = screen.getByPlaceholderText('Leave blank for default')
    const button = screen.getByRole('button', { name: 'Initialize' })
    const user = userEvent.setup()
    
    await user.type(input, 'relative/path')
    await user.click(button)
    
    const calls = vi.mocked(window.fetch).mock.calls
    const setupCalls = calls.filter((call: Parameters<typeof window.fetch>) => call[0] === '/api/v1/setup')
    expect(setupCalls.length).toBe(0)
    expect(await screen.findByText('Path must be absolute (e.g. starting with "/")')).toBeTruthy()
  })

  it('submits exact JSON on success and redirects, asserting loading state', async () => {
    let resolveSetup: (value: Response) => void
    const setupPromise = new Promise<Response>((resolve) => {
      resolveSetup = resolve
    })

    vi.mocked(window.fetch).mockImplementation(async (url: RequestInfo | URL) => {
      if (url === '/api/v1/setup') {
        return setupPromise
      }
      return mockResponse({ state: 'uninitialized' })
    })
    
    renderApp()
    
    await screen.findByText('Welcome to Skill Manager')
    
    const input = screen.getByPlaceholderText('Leave blank for default')
    const button = screen.getByRole('button', { name: 'Initialize' })
    const user = userEvent.setup()
    
    await user.type(input, '/absolute/path')
    
    // Fire the click but don't await immediately to check loading state
    const clickPromise = user.click(button)
    
    // Assert loading state (button text changes and aria-disabled or disabled attribute is present)
    expect(await screen.findByText('Initializing...')).toBeTruthy()
    const loadingBtn = screen.getByRole('button', { name: /Initializing/ })
    expect(loadingBtn.hasAttribute('aria-disabled') || loadingBtn.hasAttribute('disabled')).toBe(true)

    // Resolve the setup request
    resolveSetup!(mockResponse({ state: 'ready' }))
    await clickPromise
    
    // Verify exact JSON body sent
    expect(window.fetch).toHaveBeenCalledWith('/api/v1/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ store_path: '/absolute/path' })
    })
    
    // Verify redirection to /skills
    expect(await screen.findByRole('heading', { name: 'Skills' })).toBeTruthy()
  })

  it('recovers a missing state database through setup', async () => {
    vi.mocked(window.fetch).mockImplementation(async (url: RequestInfo | URL) => {
      if (url === '/api/v1/setup') {
        return mockResponse({
          state: 'ready',
          recovered: [{ id: 1, slug: 'alpha', name: 'Alpha' }],
          skipped: [{ name: 'notes', reason: 'missing SKILL.md' }],
          preserved_internal: ['.skillctl'],
          unrecoverable: ['Sources', 'Groups'],
        })
      }
      return mockResponse({ state: 'state_missing', message: 'Missing state file' })
    })

    renderApp()
    const user = userEvent.setup()
    const recover = await screen.findByRole('button', { name: 'Recover Store' })
    // Language and theme are reachable before the Store exists.
    expect(screen.getByRole('button', { name: 'Settings' })).toBeTruthy()
    await user.click(recover)

    expect(window.fetch).toHaveBeenCalledWith('/api/v1/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ recover_store: true }),
    })
    // The recovery result stays up until the user moves on.
    expect(await screen.findByText('Skill Store recovered')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Recovered (1)' })).toBeTruthy()
    expect(screen.getByText('alpha')).toBeTruthy()
    expect(screen.getByText('notes · missing SKILL.md')).toBeTruthy()
    expect(screen.getByText('.skillctl')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Not recoverable (2)' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Go to Skills' }))
    expect(await screen.findByRole('heading', { name: 'Skills' })).toBeTruthy()
  })
})
