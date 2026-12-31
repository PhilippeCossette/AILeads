import { useNavigate } from '@tanstack/react-router'
import type { AddLeadMode } from '#/lib/add-lead'

// Opens or closes the « Nouvelle demande » panel over the current page.
export function useAddLead() {
  const navigate = useNavigate()
  const show = (add: AddLeadMode | undefined, replace: boolean) =>
    void navigate({
      to: '.',
      search: (prev) => ({ ...prev, add }),
      replace,
      resetScroll: false,
    })
  return {
    open: (mode: AddLeadMode) => show(mode, false),
    close: () => show(undefined, true),
  }
}
