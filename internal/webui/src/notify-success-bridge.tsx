import type { ReactNode } from 'react'
import { useToastManager } from '@appica/ui-react/toast'
import { AlertTriangleFilled, CircleXFilled } from '@appica/icons-react'
import { NotifySuccessContext, type NotifyTone } from './notify-success'

const TONE_ICON: Record<NotifyTone, ReactNode> = {
  warning: <AlertTriangleFilled className="text-warning-emphasis" />,
  error: <CircleXFilled className="text-error-emphasis" />,
}

export function NotifySuccessBridge({ children }: { children: ReactNode }) {
  const toast = useToastManager<{ icon?: ReactNode }>()
  return (
    <NotifySuccessContext.Provider
      value={(title, { tone, ...options } = {}) =>
        toast.add({
          title,
          ...options,
          ...(tone ? { type: tone, priority: 'high', data: { icon: TONE_ICON[tone] } } : {}),
        })
      }
    >
      {children}
    </NotifySuccessContext.Provider>
  )
}
