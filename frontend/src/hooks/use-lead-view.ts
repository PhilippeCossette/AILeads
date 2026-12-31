import { useState } from 'react'

export type LeadView = 'table' | 'cards'

const STORAGE_KEY = 'aileads.leadView'

function readView(): LeadView {
  if (typeof window === 'undefined') return 'table'
  return window.localStorage.getItem(STORAGE_KEY) === 'cards'
    ? 'cards'
    : 'table'
}

// Table or cards on the dashboard, remembered on this device.
export function useLeadView() {
  const [view, setView] = useState<LeadView>(readView)
  const change = (next: LeadView) => {
    setView(next)
    window.localStorage.setItem(STORAGE_KEY, next)
  }
  return [view, change] as const
}
