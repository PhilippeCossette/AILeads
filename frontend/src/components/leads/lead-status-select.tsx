import { useId } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { LeadStatus } from 'backend/src/contracts/lead'
import { toast } from 'sonner'
import { Label } from '#/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import { updateLead } from '#/lib/api'
import { t } from '#/lib/i18n'
import { LEAD_STATUSES, isLeadStatus } from '#/lib/leads'
import { leadKeys, leadQuery } from '#/lib/queries'

type Props = { leadId: string; status: LeadStatus }

export function LeadStatusSelect({ leadId, status }: Props) {
  const id = useId()
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationFn: (next: LeadStatus) => updateLead(leadId, { status: next }),
    onSuccess: async (lead) => {
      queryClient.setQueryData(leadQuery(leadId).queryKey, lead)
      toast.success(t.leads.statusUpdated)
      // The list and the tab counts change too.
      await queryClient.invalidateQueries({
        queryKey: leadKeys.all,
        predicate: (query) => query.queryKey[1] !== 'detail',
      })
    },
    onError: () => toast.error(t.leads.statusError),
  })

  return (
    <div className="flex items-center gap-3">
      <Label htmlFor={id}>{t.leads.statusLabel}</Label>
      <Select
        value={mutation.isPending ? mutation.variables : status}
        disabled={mutation.isPending}
        onValueChange={(next) => {
          if (isLeadStatus(next) && next !== status) mutation.mutate(next)
        }}
      >
        <SelectTrigger id={id} className="w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {LEAD_STATUSES.map((option) => (
            <SelectItem key={option} value={option}>
              {t.leads.status[option]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
