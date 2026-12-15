import { useState } from 'react'
import { ToneButton } from '@/components/ui/button'
import { ToneDialog } from '@/components/ui/dialog'
import { ToneField } from '@/components/ui/field'
import { ToneInput } from '@/components/ui/input'
import { useLocale } from './locale-context'

interface SlugOverrideDialogProps {
  name: string
  relativeDir: string
  value: string
  disabled: boolean
  onSave: (value: string) => void
}

export function SlugOverrideDialog({ name, relativeDir, value, disabled, onSave }: SlugOverrideDialogProps) {
  const { t } = useLocale()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(value)

  // Reset the draft to the saved value whenever the dialog opens, so an
  // edit abandoned via Cancel or Escape is never carried into the next open.
  const openDialog = () => {
    setDraft(value)
    setOpen(true)
  }

  const save = () => {
    onSave(draft)
    setOpen(false)
  }

  return (
    <>
      <ToneButton
        variant="ghost"
        size="sm"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={t('ariaSlugOverrideFor', { name, dir: relativeDir })}
        className="font-mono text-[var(--tone-ink)]"
        onClick={openDialog}
      >
        {value || t('phSlugDefault')}
      </ToneButton>
      <ToneDialog
        open={open}
        onOpenChange={setOpen}
        title={t('slugOverrideDialogTitle')}
        description={t('slugOverrideDialogDesc', { name, dir: relativeDir })}
        footer={
          <>
            <ToneButton variant="secondary" size="sm" onClick={() => setOpen(false)}>
              {t('btnCancel')}
            </ToneButton>
            <ToneButton size="sm" onClick={save}>
              {t('btnSave')}
            </ToneButton>
          </>
        }
      >
        <ToneField label={t('labelSlug')}>
          <ToneInput
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={t('phSlugDefault')}
            className="font-mono"
          />
        </ToneField>
      </ToneDialog>
    </>
  )
}
