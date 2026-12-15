import { createContext, useContext, type ReactNode } from 'react'

// A toast that carries detail the reader may want to act on has to wait for
// them: pass `timeout: 0` to keep it up until dismissed. A `tone` marks a
// result that is not a plain success with a state icon and a high priority.
export type NotifyTone = 'warning' | 'error'

export interface NotifyOptions {
  description?: ReactNode
  timeout?: number
  tone?: NotifyTone
}

type Notify = (title: string, options?: NotifyOptions) => void

export const NotifySuccessContext = createContext<Notify>(() => {})

export function useNotifySuccess(): Notify {
  return useContext(NotifySuccessContext)
}
