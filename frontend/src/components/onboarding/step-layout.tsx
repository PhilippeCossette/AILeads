import { useEffect, useRef } from 'react'
import type { ComponentType, ReactNode, SVGProps } from 'react'
import { cn } from '#/lib/utils'

type Props = {
  title: string
  subtitle?: string
  kicker?: string
  illustration: ComponentType<SVGProps<SVGSVGElement>>
  // Wide steps (the two phone cards) put the illustration small on top.
  wide?: boolean
  children: ReactNode
}

// Desktop: content left, illustration right. Phones: small illustration on
// top, content below. Focuses the step's first field on arrival.
export function StepLayout({
  title,
  subtitle,
  kicker,
  illustration: Illustration,
  wide = false,
  children,
}: Props) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current
      ?.querySelector<HTMLInputElement>('input:not([type=hidden])')
      ?.focus({ preventScroll: true })
  }, [])

  return (
    <div
      ref={ref}
      className={cn(
        'grid items-start gap-8',
        !wide && 'lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:gap-12',
      )}
    >
      <div className="flex min-w-0 flex-col gap-8">
        <div className="flex flex-col gap-3">
          <Illustration
            className={cn(
              'w-auto self-start',
              wide ? 'h-20 sm:h-24' : 'h-28 sm:h-32 lg:hidden',
            )}
          />
          {kicker && (
            <span className="text-muted-foreground text-xs font-semibold tracking-widest uppercase">
              {kicker}
            </span>
          )}
          <h1 className="text-2xl font-bold tracking-tight text-balance sm:text-3xl">
            {title}
          </h1>
          {subtitle && (
            <p className="text-muted-foreground max-w-prose text-base text-pretty">
              {subtitle}
            </p>
          )}
        </div>
        {children}
      </div>
      {!wide && (
        <div className="bg-card/60 sticky top-8 hidden aspect-square items-center justify-center rounded-3xl border p-8 lg:flex">
          <Illustration className="h-auto w-full max-w-72" />
        </div>
      )}
    </div>
  )
}

// Back (ghost) + one primary action. Full width on phones.
export function StepActions({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col-reverse gap-3 border-t pt-6 sm:flex-row sm:items-center sm:justify-between">
      {children}
    </div>
  )
}
