import type { Plan } from 'backend/src/contracts/organization'

// Leads included per month (docs/PRD.md). null plan = trial, no limit shown.
export const PLAN_LEAD_LIMITS = { base: 100, pro: 300 } satisfies Record<
  Plan,
  number
>

export function planLeadLimit(plan: Plan | null): number | null {
  return plan ? PLAN_LEAD_LIMITS[plan] : null
}

// Share of handled leads (won or lost) that were won, rounded. null = none handled.
export function winRate(won: number, lost: number): number | null {
  const handled = won + lost
  return handled === 0 ? null : Math.round((won / handled) * 100)
}
