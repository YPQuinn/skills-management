import type { ReactNode } from 'react'
import { toneToast, type ToneToastItem } from '@/components/ui/toaster'
import { NotifySuccessContext, type NotifyTone } from './notify-success'

const TOAST_TONE: Record<NotifyTone, ToneToastItem['tone']> = {
  warning: 'warning',
  error: 'destructive',
}

// `timeout: 0` maps to `duration: 0`, which Base UI reads as "never auto-dismiss".
export function NotifySuccessBridge({ children }: { children: ReactNode }) {
  return (
    <NotifySuccessContext.Provider
      value={(title, { tone, timeout, description } = {}) => {
        toneToast({ title, description, duration: timeout, tone: tone ? TOAST_TONE[tone] : 'success' })
      }}
    >
      {children}
    </NotifySuccessContext.Provider>
  )
}
