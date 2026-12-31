import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { Illustration } from '#/components/illustration'
import type { IllustrationName } from '#/components/illustration'
import { cn } from '#/lib/utils'

type Props = {
  title: string
  subtitle?: string
  kicker?: string
  illustration: IllustrationName
  // Too long for a phone screen: no illustration there, the form comes first.
  long?: boolean
  children: ReactNode
}

// Computers: content left, illustration right. Smaller screens: illustration
// above the title. The same box on every step, so nothing moves. Focuses the step's first field on arrival.
export function StepLayout({
  title,
  subtitle,
  kicker,
  illustration,
  long = false,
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
      className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22.5rem] lg:gap-12"
    >
      <Illustration
        name={illustration}
        className={cn(
          'h-30 w-45 sm:h-40 sm:w-60 lg:col-start-2 lg:row-start-1 lg:size-90',
          long && 'max-sm:hidden',
        )}
      />
      <div className="flex min-w-0 flex-col gap-8 lg:col-start-1 lg:row-start-1">
        <div className="flex flex-col gap-3">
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
