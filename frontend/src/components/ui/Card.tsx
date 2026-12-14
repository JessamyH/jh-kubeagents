import { useId, type ReactNode } from 'react'

interface CardProps {
  title?: string
  subtitle?: string
  /** Rendered at the right of the heading row. */
  action?: ReactNode
  className?: string
  /**
   * Make the body a flex column that fills the card, so a child with `mt-auto` sits at the bottom.
   * Use when the card stretches to match a taller neighbour in the grid.
   */
  stretch?: boolean
  children: ReactNode
}

export function Card({ title, subtitle, action, className = '', stretch = false, children }: CardProps) {
  const headingId = useId()
  return (
    <section
      aria-labelledby={title ? headingId : undefined}
      className={`flex min-w-0 flex-col rounded-xl border border-line bg-card surface-card p-(--space-card) surface-elevated ${className}`}
    >
      {title && (
        <header className="mb-(--space-card-head) flex items-start justify-between gap-3">
          <div>
            <h2 id={headingId} className="font-heading text-base font-semibold text-fg">
              {title}
            </h2>
            {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      {stretch ? <div className="flex min-w-0 flex-1 flex-col">{children}</div> : <div className="min-w-0">{children}</div>}
    </section>
  )
}
