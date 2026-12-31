import { useId, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { OrganizationResponse } from 'backend/src/contracts/organization'
import { MapPin, Plus, X } from 'lucide-react'
import { toast } from 'sonner'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { useDebouncedValue } from '#/hooks/use-debounced-value'
import { updateOrganization } from '#/lib/api'
import { SERVICE_CITIES_MAX } from '#/lib/forms/business'
import { t } from '#/lib/i18n'
import { citySearchQuery, organizationQuery } from '#/lib/queries'

// The cities he works in. Saved on each change; none = all of Quebec.
export function ServiceArea({ org }: { org: OrganizationResponse }) {
  const inputId = useId()
  const listId = useId()
  const queryClient = useQueryClient()
  const [query, setQuery] = useState('')
  const search = useDebouncedValue(query.trim(), 200)
  const results = useQuery({
    ...citySearchQuery(search),
    enabled: search.length > 0,
  })

  const save = useMutation({
    // One at a time, in order: each sends the whole list, so a remove
    // finishing after a later add would undo it.
    scope: { id: 'service-cities' },
    mutationFn: (serviceCities: string[]) =>
      updateOrganization({ serviceCities }),
    onSuccess: (updated) => {
      queryClient.setQueryData(organizationQuery.queryKey, updated)
      toast.success(t.common.saved)
    },
    onError: () => toast.error(t.business.saveError),
  })

  // Shown right away while it saves.
  const cities = save.isPending ? save.variables : org.serviceCities
  const full = cities.length >= SERVICE_CITIES_MAX
  const options = (results.data?.cities ?? []).filter(
    (city) => !cities.includes(city),
  )

  function add(city: string) {
    if (full) return
    setQuery('')
    save.mutate([...cities, city])
  }

  return (
    <div className="flex flex-col gap-4">
      {cities.length === 0 ? (
        <p className="text-muted-foreground bg-muted/50 rounded-lg px-4 py-3 text-sm">
          {t.business.areaAll}
        </p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {cities.map((city) => (
            <li
              key={city}
              className="bg-accent text-accent-foreground flex h-8 items-center gap-1.5 rounded-full pr-1 pl-3 text-sm font-medium"
            >
              <MapPin className="size-3.5" aria-hidden="true" />
              {city}
              <button
                type="button"
                disabled={save.isPending}
                onClick={() => save.mutate(cities.filter((c) => c !== city))}
                aria-label={t.business.areaRemove(city)}
                className="hover:bg-background/60 focus-visible:ring-ring flex size-6 items-center justify-center rounded-full focus-visible:ring-2 focus-visible:outline-none"
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-col gap-2 md:max-w-md">
        <Label htmlFor={inputId}>{t.business.areaSearch}</Label>
        <Input
          id={inputId}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            // Enter adds the first match.
            if (event.key === 'Enter' && options[0]) {
              event.preventDefault()
              add(options[0])
            }
          }}
          placeholder={t.business.areaSearchPlaceholder}
          autoComplete="off"
          disabled={full}
          aria-controls={listId}
        />
        {full && (
          <p className="text-muted-foreground text-sm">
            {t.business.areaMax(SERVICE_CITIES_MAX)}
          </p>
        )}
        {search && query.trim() && (
          <div id={listId} aria-live="polite">
            {results.isSuccess && options.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                {t.business.areaNoResult(search)}
              </p>
            ) : options.length > 0 ? (
              <ul className="bg-card divide-y overflow-hidden rounded-lg border">
                {options.map((city) => (
                  <li key={city}>
                    <button
                      type="button"
                      onClick={() => add(city)}
                      className="hover:bg-muted focus-visible:bg-muted flex w-full items-center gap-2 px-3 py-2 text-left text-sm focus-visible:outline-none"
                    >
                      <Plus
                        className="text-muted-foreground size-3.5"
                        aria-hidden="true"
                      />
                      {city}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        )}
      </div>
    </div>
  )
}
