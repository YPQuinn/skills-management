import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { GitHubStarsButton } from './github-stars-button'

describe('GitHubStarsButton', () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('links to the repository without calling the GitHub API', () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    render(
      <GitHubStarsButton
        repo="YPQuinn/skills-management"
        accessibleLabel="View and star skills-management on GitHub"
      />,
    )

    const link = screen.getByRole('link', { name: 'View and star skills-management on GitHub' })
    expect(link.getAttribute('href')).toBe('https://github.com/YPQuinn/skills-management')
    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.getAttribute('rel')).toBe('noopener noreferrer')
    expect(link.textContent).toBe('GitHub')
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
