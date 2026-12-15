import type { ReactNode } from 'react'
import { useToastManager } from '@appica/ui-react/toast'
import { NotifySuccessContext } from './notify-success'

export function NotifySuccessBridge({ children }: { children: ReactNode }) {
  const toast = useToastManager()
  return (
    <NotifySuccessContext.Provider value={(title, options) => toast.add({ title, ...options })}>
      {children}
    </NotifySuccessContext.Provider>
  )
}
