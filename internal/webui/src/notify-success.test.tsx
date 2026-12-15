import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { ToastProvider, Toaster } from '@appica/ui-react/toast'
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
    <ToastProvider>
      <NotifySuccessBridge>
        <Fire title={title} options={options} />
      </NotifySuccessBridge>
      <Toaster />
    </ToastProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'fire' }))
}

describe('NotifySuccessBridge', () => {
  afterEach(() => cleanup())

  it('shows a plain success toast without a state icon', async () => {
    renderToast('Saved')
    const title = await screen.findByText('Saved')
    expect(title.closest('[data-slot="toast"]')?.querySelector('[data-slot="toast-icon"]')).toBeNull()
  })

  it('marks a warning toast with the warning icon', async () => {
    renderToast('Distribution finished', { tone: 'warning', description: 'Blocked' })
    // A high-priority toast is also copied into a live region, so look up the toast itself.
    await screen.findAllByText('Distribution finished')
    const icon = document.querySelector('[data-slot="toast"] [data-slot="toast-icon"] svg')
    expect(icon?.getAttribute('class')).toContain('text-warning-emphasis')
  })
})
