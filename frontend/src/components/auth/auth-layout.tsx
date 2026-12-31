import type { ReactNode } from 'react'
import { Check } from 'lucide-react'
import { BrandLogo } from '#/components/brand-logo'
import { Illustration } from '#/components/illustration'
import type { IllustrationName } from '#/components/illustration'
import { t } from '#/lib/i18n'
import { cn } from '#/lib/utils'

// Public pages: value panel on the left (desktop only), form on the right.
export function AuthLayout({
  title,
  description,
  illustration,
  beside = false,
  children,
}: {
  title: string
  description?: string
  illustration?: IllustrationName
  // Computers: in the left panel instead of above the title, which is centered.
  beside?: boolean
  children: ReactNode
}) {
  return (
    <div className="grid min-h-svh lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <aside className="bg-accent/40 relative hidden flex-col justify-between gap-10 overflow-hidden border-r p-10 lg:flex xl:p-14">
        <BrandLogo />
        <div className="flex max-w-md flex-col gap-8 self-center">
          {illustration && beside && (
            <Illustration
              name={illustration}
              className="w-96 max-w-full self-center"
            />
          )}
          <p className="text-center text-3xl leading-tight font-bold tracking-tight text-balance">
            {t.onboarding.welcome.lead}
          </p>
          <ul className="flex flex-col gap-4">
            {t.onboarding.welcome.points.map((point) => (
              <li key={point.title} className="flex gap-3">
                <span className="bg-warning text-warning-foreground mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full">
                  <Check className="size-3" aria-hidden="true" />
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="font-medium">{point.title}</span>
                  <span className="text-muted-foreground text-sm">
                    {point.body}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-muted-foreground text-center text-sm">
          {t.auth.brandFooter}
        </p>
      </aside>

      <main className="flex flex-col items-center justify-center px-4 py-10 sm:px-6">
        <div className="flex w-full max-w-sm flex-col gap-8">
          <BrandLogo className={cn('lg:hidden', beside && 'self-center')} />
          {illustration && (
            <Illustration
              name={illustration}
              className={cn('w-45 sm:w-60', beside && 'self-center lg:hidden')}
            />
          )}
          <header
            className={cn('flex flex-col gap-1.5', beside && 'text-center')}
          >
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
            {description && (
              <p className="text-muted-foreground text-sm">{description}</p>
            )}
          </header>
          <div className="flex flex-col gap-4">{children}</div>
        </div>
      </main>
    </div>
  )
}
