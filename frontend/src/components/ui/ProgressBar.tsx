export type ProgressTone = 'accent' | 'model' | 'infra' | 'success' | 'warning' | 'danger'

const TONE_CLASS: Record<ProgressTone, string> = {
  accent: 'bg-accent bar-accent',
  model: 'bg-model',
  infra: 'bg-infra',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
}

interface ProgressBarProps {
  value: number
  max: number
  /** Accessible name. */
  label: string
  tone?: ProgressTone
}

export function ProgressBar({ value, max, label, tone = 'accent' }: ProgressBarProps) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(value, max)}
      className="h-2 w-full overflow-hidden rounded-full bg-inset"
    >
      <div className={`h-full rounded-full ${TONE_CLASS[tone]}`} style={{ width: `${pct}%` }} />
    </div>
  )
}
