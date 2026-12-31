import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { LeadStatus } from 'backend/src/contracts/lead'
import { toast } from 'sonner'
import { updateLead } from '#/lib/api'
import { t } from '#/lib/i18n'
import { leadKeys, leadQuery } from '#/lib/queries'

// Changes a lead's status from anywhere (list, card, lead page).
export function useUpdateLeadStatus(leadId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (status: LeadStatus) => updateLead(leadId, { status }),
    onSuccess: async (lead) => {
      queryClient.setQueryData(leadQuery(leadId).queryKey, lead)
      toast.success(
        lead.status === 'won' ? t.leads.wonToast : t.leads.statusUpdated,
      )
      // The list and the counts change too.
      await queryClient.invalidateQueries({
        queryKey: leadKeys.all,
        predicate: (query) => query.queryKey[1] !== 'detail',
      })
    },
    onError: () => toast.error(t.leads.statusError),
  })
}
