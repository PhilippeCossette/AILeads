import { createFileRoute } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { getHealth } from '#/lib/api'

export const Route = createFileRoute('/')({ component: Home })

function Home() {
  const health = useQuery({ queryKey: ['health'], queryFn: getHealth })

  return (
    <main className="p-8">
      <h1 className="text-3xl font-bold">AiLeads</h1>
      <p className="mt-4 text-sm">
        API:{' '}
        {health.isPending
          ? 'checking…'
          : health.isError
            ? `unreachable (${health.error.message})`
            : health.data.status}
      </p>
    </main>
  )
}
