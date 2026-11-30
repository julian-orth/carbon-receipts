import { ChevronDown } from 'lucide-react'
import { type ReactNode, useId, useState } from 'react'
import { useIsPhone } from '@/lib/use-is-phone'
import { cn } from '@/lib/utils'

/** A titled dashboard widget; `aside` sits right of the title (a key figure or a link). */
export function DashboardCard({
  title,
  description,
  aside,
  children,
  className,
  busy = false,
  foldOnPhone = false,
}: {
  title: string
  description?: string
  aside?: ReactNode
  children: ReactNode
  className?: string
  /** The content is being replaced: dimmed and announced as busy. */
  busy?: boolean
  /** Starts closed on phones, so the page stays short; title and key figure stay visible. */
  foldOnPhone?: boolean
}) {
  const id = useId()
  const folds = useIsPhone() && foldOnPhone
  const [open, setOpen] = useState(false)
  const shown = !folds || open
  return (
    <section
      aria-labelledby={id}
      aria-busy={busy || undefined}
      className={cn(
        'flex flex-col gap-4 rounded-3xl border bg-card p-4 sm:gap-5 sm:p-6',
        busy && 'opacity-60',
        className,
      )}
    >
      <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <div className="min-w-0">
          <h2 id={id} className="text-base font-semibold tracking-tight">
            {folds ? (
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpen(!open)}
                className="flex items-center gap-1.5 rounded-sm text-left focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                {title}
                <ChevronDown
                  aria-hidden="true"
                  className={cn('size-4 text-muted-foreground', open && 'rotate-180')}
                />
              </button>
            ) : (
              title
            )}
          </h2>
          {description && shown && (
            <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
          )}
        </div>
        {aside}
      </header>
      <div hidden={!shown} className="min-w-0 flex-1">
        {children}
      </div>
    </section>
  )
}
