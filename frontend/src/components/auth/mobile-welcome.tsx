import { useState } from 'react'
import type { ReactNode } from 'react'
import { BrandLogo } from '#/components/brand-logo'
import { Illustration } from '#/components/illustration'
import { Button } from '#/components/ui/button'
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from '#/components/ui/drawer'
import { t } from '#/lib/i18n'

export type AuthMode = 'login' | 'signup'

// Phones: the brand first. The form slides up once he picks a button.
export function MobileWelcome({
  isMobile,
  onMode,
  children,
}: {
  // The drawer lives outside this page, so CSS alone can't hide it.
  isMobile: boolean
  onMode: (mode: AuthMode) => void
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const start = (mode: AuthMode) => {
    onMode(mode)
    setOpen(true)
  }

  return (
    <main className="flex min-h-svh flex-col px-6 pt-10 pb-[max(2rem,env(safe-area-inset-bottom))] md:hidden">
      <div className="flex flex-1 flex-col items-center justify-center gap-8 py-6 text-center">
        <BrandLogo className="h-16" />
        <Illustration name="connexion" className="w-72 max-w-full" />
        <h1 className="text-muted-foreground max-w-72 text-base text-balance">
          {t.onboarding.welcome.lead}
        </h1>
      </div>
      <div className="flex flex-col gap-3">
        <Button
          type="button"
          className="h-12 text-base"
          onClick={() => start('signup')}
        >
          {t.onboarding.welcome.cta}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-12 text-base"
          onClick={() => start('login')}
        >
          {t.auth.submit.login}
        </Button>
      </div>

      <Drawer autoFocus open={open && isMobile} onOpenChange={setOpen}>
        <DrawerContent
          // The drawer itself: the first field would open the keyboard, and
          // the first tab may not be the selected one.
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            if (event.currentTarget instanceof HTMLElement)
              event.currentTarget.focus()
          }}
          className="outline-none bg-card data-[vaul-drawer-direction=bottom]:max-h-[92dvh] data-[vaul-drawer-direction=bottom]:rounded-t-2xl [&>div:first-child]:bg-input [&>div:first-child]:h-1.5"
        >
          <DrawerTitle className="sr-only">{t.auth.title}</DrawerTitle>
          <DrawerDescription className="sr-only">
            {t.auth.subtitle}
          </DrawerDescription>
          <div className="min-h-0 overflow-y-auto overscroll-contain px-5 pt-5 pb-[max(2rem,env(safe-area-inset-bottom))]">
            {children}
          </div>
        </DrawerContent>
      </Drawer>
    </main>
  )
}
