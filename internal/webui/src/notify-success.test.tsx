import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { ToneToaster } from '@/components/ui/toaster'
import { NotifySuccessBridge } from './notify-success-bridge'
import { useNotifySuccess, type NotifyOptions } from './notify-success'
import { setupMatchMedia } from './source-fixtures'

setupMatchMedia()

function Fire({ title, options }: { title: string; options?: NotifyOptions }) {
  const notify = useNotifySuccess()
  return <button onClick={() => notify(title, options)}>fire</button>
}

function renderToast(title: string, options?: NotifyOptions) {
  render(
    <>
      <NotifySuccessBridge>
        <Fire title={title} options={options} />
      </NotifySuccessBridge>
      <ToneToaster />
    </>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'fire' }))
}

const WARNING_ICON = '.text-\\[var\\(--tone-warning\\)\\]'
const DANGER_ICON = '.text-\\[var\\(--tone-danger\\)\\]'

describe('NotifySuccessBridge', () => {
  afterEach(() => cleanup())

  it('shows a plain success toast without a warning or error state icon', async () => {
    renderToast('Saved')
    const toast = (await screen.findByText('Saved')).closest('[role="status"]')
    expect(toast).toBeTruthy()
    expect(toast?.querySelector(WARNING_ICON)).toBeNull()
    expect(toast?.querySelector(DANGER_ICON)).toBeNull()
  })

  it('marks a warning toast with the warning icon', async () => {
    renderToast('Distribution finished', { tone: 'warning', description: 'Blocked' })
    const toast = (await screen.findByText('Distribution finished')).closest('[role="status"]')
    expect(toast?.querySelector(`${WARNING_ICON} svg`)).toBeTruthy()
    expect(screen.getByText('Blocked')).toBeTruthy()
  })

  it('raises an error toast as an alert with the danger icon', async () => {
    renderToast('Distribution failed', { tone: 'error' })
    const toast = (await screen.findByText('Distribution failed')).closest('[role="alert"]')
    expect(toast?.querySelector(`${DANGER_ICON} svg`)).toBeTruthy()
  })

  it('keeps rich description content such as links', async () => {
    renderToast('Synchronization finished', { description: <a href="/skills/alpha">alpha</a> })
    expect((await screen.findByRole('link', { name: 'alpha' })).getAttribute('href')).toBe('/skills/alpha')
  })
})
