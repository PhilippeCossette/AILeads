import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import type { LeadDraft } from 'backend/src/contracts/lead'
import { RotateCcw, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '#/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '#/components/ui/dialog'
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from '#/components/ui/drawer'
import { useAddLead } from '#/hooks/use-add-lead'
import { useIsMobile } from '#/hooks/use-mobile'
import { missingDetails } from '#/lib/add-lead'
import type { AddLeadMode } from '#/lib/add-lead'
import { createLead } from '#/lib/api'
import { toLeadInput } from '#/lib/forms/lead'
import type { LeadFormValues } from '#/lib/forms/lead'
import { t } from '#/lib/i18n'
import { leadKeys, leadQuery } from '#/lib/queries'
import { LeadForm } from './lead-form'
import { VoiceCapture } from './voice-capture'

// « Nouvelle demande », over the current page: a popup on computers, a drawer
// on phones.
export function AddLeadPanel({ mode }: { mode: AddLeadMode | undefined }) {
  const addLead = useAddLead()
  const isMobile = useIsMobile()
  // Once he typed or said something, a click beside the panel or a swipe must
  // not throw it away. The X and « Annuler » still close.
  const [started, setStarted] = useState(false)
  // Kept while the closing animation runs.
  const [shown, setShown] = useState(mode)
  const [lastMode, setLastMode] = useState(mode)
  if (mode !== lastMode) {
    setLastMode(mode)
    if (mode) {
      setShown(mode)
      setStarted(false)
    }
  }

  const open = mode !== undefined
  const onOpenChange = (next: boolean) => {
    if (!next && !started) addLead.close()
  }
  const content = shown && (
    <PanelContent
      key={shown}
      mode={shown}
      isMobile={isMobile}
      onStarted={() => setStarted(true)}
      onClose={addLead.close}
    />
  )

  return isMobile ? (
    <Drawer
      autoFocus
      open={open}
      onOpenChange={onOpenChange}
      dismissible={!started}
    >
      <DrawerContent className="bg-card data-[vaul-drawer-direction=bottom]:max-h-[92dvh] data-[vaul-drawer-direction=bottom]:rounded-t-2xl [&>div:first-child]:bg-input [&>div:first-child]:h-1.5">
        {content}
      </DrawerContent>
    </Drawer>
  ) : (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="bg-card flex max-h-[94vh] flex-col gap-0 overflow-hidden rounded-xl p-0 sm:max-w-2xl"
      >
        {content}
      </DialogContent>
    </Dialog>
  )
}

function PanelContent({
  mode,
  isMobile,
  onStarted,
  onClose,
}: {
  mode: AddLeadMode
  isMobile: boolean
  onStarted: () => void
  onClose: () => void
}) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  // By voice, the form only shows once this is filled.
  const [draft, setDraft] = useState<LeadDraft | null>(null)
  const talking = mode === 'voice' && draft === null

  async function save(values: LeadFormValues) {
    const created = await createLead(toLeadInput(values))
    queryClient.setQueryData(leadQuery(created.id).queryKey, created)
    toast.success(t.leadForm.created, {
      action: {
        label: t.leadForm.view,
        onClick: () =>
          void navigate({
            to: '/leads/$leadId',
            params: { leadId: created.id },
          }),
      },
    })
    onClose()
    await queryClient.invalidateQueries({ queryKey: leadKeys.all })
  }

  return (
    <>
      <PanelHeader
        isMobile={isMobile}
        title={draft ? t.leadForm.reviewTitle : t.leadForm.title}
        description={
          draft
            ? t.leadForm.reviewHint
            : talking
              ? t.leadForm.voiceHint
              : t.leadForm.manualHint
        }
        onClose={onClose}
      />
      <div className="min-h-0 flex-1 overflow-y-auto scroll-pb-24 overscroll-contain px-5 sm:px-6">
        {talking ? (
          <VoiceCapture onStarted={onStarted} onDraft={setDraft} />
        ) : (
          <>
            {draft && (
              <ReviewNote draft={draft} onRestart={() => setDraft(null)} />
            )}
            <LeadForm
              draft={draft ?? undefined}
              stickyActions
              // Not on phones: the keyboard would cover the panel.
              autoFocus={!isMobile && draft === null}
              onChange={onStarted}
              onSubmit={save}
              onCancel={onClose}
            />
          </>
        )}
      </div>
    </>
  )
}

function PanelHeader({
  isMobile,
  title,
  description,
  onClose,
}: {
  isMobile: boolean
  title: string
  description: string
  onClose: () => void
}) {
  // Each library reads the title from its own component.
  const Title = isMobile ? DrawerTitle : DialogTitle
  const Description = isMobile ? DrawerDescription : DialogDescription
  return (
    <header className="flex items-start gap-3 px-5 pt-4 pb-4 sm:px-6 sm:pt-5">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <Title className="text-xl leading-tight font-bold">{title}</Title>
        <Description>{description}</Description>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={t.common.close}
        className="-mt-1 -mr-2 rounded-full"
        onClick={onClose}
      >
        <X className="size-5" aria-hidden="true" />
      </Button>
    </header>
  )
}

// What the AI did not hear, and a way to start over.
function ReviewNote({
  draft,
  onRestart,
}: {
  draft: LeadDraft
  onRestart: () => void
}) {
  const missing = missingDetails(draft)
  const names = missing
    .map((detail) => t.leadForm.details[detail].toLowerCase())
    .join(', ')
  return (
    <div className="bg-muted mb-5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg py-1.5 pr-1.5 pl-3.5 text-sm">
      <p>
        {missing.length === 0 ? (
          t.leadForm.allHeard
        ) : (
          <>
            <span className="font-semibold">{t.leadForm.notHeard}</span> {names}
          </>
        )}
      </p>
      <Button type="button" variant="ghost" size="sm" onClick={onRestart}>
        <RotateCcw aria-hidden="true" />
        {t.leadForm.restart}
      </Button>
    </div>
  )
}
