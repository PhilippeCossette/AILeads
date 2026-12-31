import { createFileRoute, redirect } from '@tanstack/react-router'

// The link we text him when his message can't be read. Adding a lead is a
// panel over the dashboard, not a page.
export const Route = createFileRoute('/_authed/leads/new')({
  beforeLoad: () => {
    throw redirect({ to: '/', search: { add: 'manual' }, replace: true })
  },
})
