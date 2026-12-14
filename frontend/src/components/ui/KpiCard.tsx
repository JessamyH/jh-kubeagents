import type { ReactNode } from 'react'

export type KpiTone = 'accent' | 'model' | 'infra' | 'success' | 'warning' | 'danger'

const CHIP_CLASS: Record<KpiTone, string> = {
  accent: 'bg-accent/15 text-accent ring-accent/30',
  model: 'bg-model/15 text-model ring-model/30',
  infra: 'bg-infra/15 text-infra ring-infra/30',
  success: 'bg-success/15 text-success ring-success/30',
  warning: 'bg-warning/15 text-warning ring-warning/30',
  danger: 'bg-danger/15 text-danger ring-danger/30',
}

interface KpiCardProps {
  label: string
  value: ReactNode
  hint?: ReactNode
  /** Decorative icon in a tinted chip. */
  icon?: ReactNode
  /** Colour of the icon chip. Match the chart series where there is one. */
  tone?: KpiTone
  highlight?: boolean
  /** Extra content between the value and the hint, e.g. a progress bar. */
  children?: ReactNode
}

/**
 * One KPI. Cards in a row stretch to equal height. The label row is always at least the chip's
 * height (36px), so values line up across a row even when a long label wraps to two lines.
 */
export function KpiCard({ label, value, hint, icon, tone = 'accent', highlight = false, children }: KpiCardProps) {
  return (
    <div
      className={`flex h-full min-w-0 flex-col rounded-xl border bg-card p-(--space-tile) surface-elevated ${
        highlight ? 'border-accent-ring surface-selected' : 'border-line surface-card'
      }`}
    >
      <div className="flex min-h-9 items-start justify-between gap-3">
        <p className="pt-0.5 text-[13px] leading-snug text-muted">{label}</p>
        {icon && (
          <span aria-hidden="true" className={`grid size-9 shrink-0 place-items-center rounded-lg ring-1 ${CHIP_CLASS[tone]}`}>
            {icon}
          </span>
        )}
      </div>
      <div className="mt-1 font-heading text-3xl leading-tight font-semibold text-fg">{value}</div>
      {children && <div className="mt-3">{children}</div>}
      {hint && <div className="mt-(--space-tile-gap) text-xs leading-relaxed text-muted">{hint}</div>}
    </div>
  )
}
