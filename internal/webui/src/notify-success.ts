import { createContext, useContext, type ReactNode } from 'react'

// A toast that carries detail the reader may want to act on has to wait for
// them: pass `timeout: 0` to keep it up until dismissed.
export interface NotifyOptions {
  description?: ReactNode
  timeout?: number
}

type Notify = (title: string, options?: NotifyOptions) => void

export const NotifySuccessContext = createContext<Notify>(() => {})

export function useNotifySuccess(): Notify {
  return useContext(NotifySuccessContext)
}
