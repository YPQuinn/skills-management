import type { ReactNode } from 'react'
import { Plus } from 'lucide-react'
import { ToneButton } from '@/components/ui/button'
import { ToneDialog } from '@/components/ui/dialog'

export function ResourceCreateDialog({
  open,
  onOpenChange,
  title,
  description,
  triggerLabel,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  triggerLabel: string
  children: ReactNode
}) {
  return (
    <>
      <ToneButton onClick={() => onOpenChange(true)}>
        <Plus strokeWidth={1.5} aria-hidden />
        {triggerLabel}
      </ToneButton>
      <ToneDialog open={open} onOpenChange={onOpenChange} title={title} description={description} maxWidth="2xl">
        {/* Unmount the form when closed so the next open starts empty. */}
        {open ? children : null}
      </ToneDialog>
    </>
  )
}
