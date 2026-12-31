import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { FormAlert } from '#/components/form/form-alert'
import { Button } from '#/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '#/components/ui/dialog'
import { deleteLead } from '#/lib/api'
import { t } from '#/lib/i18n'
import { leadKeys, leadQuery } from '#/lib/queries'

// Permanent: the lead, its texts and its voicemail are deleted.
export function DeleteLeadDialog({ leadId }: { leadId: string }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationFn: () => deleteLead(leadId),
    onSuccess: async () => {
      // Leave the page first, so it doesn't refetch a lead that is gone.
      await navigate({ to: '/' })
      queryClient.removeQueries({ queryKey: leadQuery(leadId).queryKey })
      toast.success(t.leads.deleted)
      await queryClient.invalidateQueries({ queryKey: leadKeys.all })
    },
  })

  return (
    <Dialog
      onOpenChange={(open) => {
        if (!open) mutation.reset()
      }}
    >
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          className="text-destructive hover:bg-destructive/10 hover:text-destructive w-full justify-start gap-2"
        >
          <Trash2 className="size-4" />
          {t.leads.delete}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.leads.deleteTitle}</DialogTitle>
          <DialogDescription>{t.leads.deleteBody}</DialogDescription>
        </DialogHeader>
        {mutation.isError && <FormAlert>{t.leads.deleteError}</FormAlert>}
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">
              {t.common.cancel}
            </Button>
          </DialogClose>
          <Button
            variant="destructive"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending ? t.leads.deleting : t.leads.deleteConfirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
