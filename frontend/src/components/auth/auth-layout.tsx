import type { ReactNode } from 'react'
import { Check } from 'lucide-react'
import { BrandLogo } from '#/components/brand-logo'
import { WelcomeIllustration } from '#/components/illustrations'
import { t } from '#/lib/i18n'

// Public pages: value panel on the left (desktop only), form on the right.
export function AuthLayout({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <div className="grid min-h-svh lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <aside className="bg-accent/40 relative hidden flex-col justify-between gap-10 overflow-hidden border-r p-10 lg:flex xl:p-14">
        <BrandLogo />
        <div className="flex max-w-md flex-col gap-8">
          <WelcomeIllustration className="h-52 w-auto self-start" />
          <p className="text-3xl leading-tight font-bold tracking-tight text-balance">
            {t.onboarding.welcome.lead}
          </p>
          <ul className="flex flex-col gap-4">
            {t.onboarding.welcome.points.map((point) => (
              <li key={point.title} className="flex gap-3">
                <span className="bg-primary text-primary-foreground mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full">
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
        <p className="text-muted-foreground text-sm">{t.auth.brandFooter}</p>
      </aside>

      <main className="flex flex-col items-center justify-center px-4 py-10 sm:px-6">
        <div className="flex w-full max-w-sm flex-col gap-8">
          <BrandLogo className="lg:hidden" />
          <header className="flex flex-col gap-1.5">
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
