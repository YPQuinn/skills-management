import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ThemeProvider } from './theme-provider'
import { Layout } from './layout'
import { LocaleProvider } from './locale-provider'

window.matchMedia =
  window.matchMedia ||
  function () {
    return {
      matches: false,
      addListener: function () {},
      removeListener: function () {},
      addEventListener: function () {},
      removeEventListener: function () {},
      dispatchEvent: function () {
        return false
      },
    }
  }

function renderLayout() {
  return render(
    <MemoryRouter initialEntries={['/skills']}>
      <ThemeProvider>
        <LocaleProvider>
          <Layout>
            <h1>Skills</h1>
          </Layout>
        </LocaleProvider>
      </ThemeProvider>
    </MemoryRouter>,
  )
}

describe('Layout background pattern', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('sets the page on the plain Tone canvas without a dotted pattern or framed panel', () => {
    const { container } = renderLayout()

    const shell = container.firstElementChild as HTMLElement
    expect(shell.className.split(/\s+/)).toContain('bg-[var(--tone-bg)]')
    expect(container.querySelector('[data-slot="background-pattern"]')).toBeNull()
    expect(screen.queryByTestId('sticky-frame')).toBeNull()

    const main = screen.getByRole('main')
    expect(main.textContent).toBe('Skills')
    expect(main.className).not.toMatch(/\bborder\b/)
  })

  it('renders the Skill Manager mark next to the product name', () => {
    renderLayout()

    const title = screen.getByText('Skill Manager')
    const mark = title.previousElementSibling
    expect(mark?.tagName).toBe('IMG')
    expect(mark?.getAttribute('src')).toBe('/favicon.svg?v=2')
  })

  it('keeps the main navigation accessible', () => {
    renderLayout()

    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeTruthy()
    for (const label of ['Skills', 'Sources', 'Groups', 'Targets']) {
      const link = screen.getByRole('link', { name: label })
      expect(link).toBeTruthy()
      expect(link.querySelector('svg[aria-hidden="true"]')).toBeTruthy()
    }
    // Only the current section is marked as the current page.
    expect(screen.getByRole('link', { name: 'Skills' }).getAttribute('aria-current')).toBe('page')
    expect(screen.getByRole('link', { name: 'Sources' }).hasAttribute('aria-current')).toBe(false)
  })

  it('links to this project through the GitHub Stars button', () => {
    renderLayout()

    const link = screen.getByRole('link', {
      name: 'View and star skills-management on GitHub',
    })
    expect(link.getAttribute('href')).toBe('https://github.com/YPQuinn/skills-management')
  })

  it('keeps the centered nav from becoming a vertical scroll container', () => {
    renderLayout()

    const nav = screen.getByRole('navigation', { name: 'Main navigation' })
    const list = nav.querySelector('ul')
    expect(list).toBeTruthy()
    const classes = (list?.className ?? '').split(/\s+/)
    expect(classes).toContain('max-md:overflow-x-auto')
    expect(classes).toContain('max-md:overflow-y-hidden')
    expect(classes).toContain('[&>li]:shrink-0')
    expect(classes).toContain('[&_a]:whitespace-nowrap')
    expect(classes).not.toContain('overflow-x-auto')
  })

  it('keeps the header as the only sticky glass bar', () => {
    renderLayout()

    const header = screen.getByRole('banner')
    const headerClasses = header.className.split(/\s+/)
    expect(headerClasses).toContain('sticky')
    expect(headerClasses).toContain('top-0')
    expect(headerClasses).toContain('z-20')
    expect(headerClasses).toContain('tone-glass-bar')
    expect(headerClasses).toContain('border-b')
    expect(header.contains(screen.getByRole('navigation', { name: 'Main navigation' }))).toBe(true)
    expect(screen.getByRole('main').closest('.tone-glass-bar')).toBeNull()
  })
})
