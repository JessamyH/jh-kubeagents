import type { ReactNode } from 'react'

export interface SegmentOption<T extends string> {
  value: T
  label: string
  /** Decorative icon. The label is the accessible name. */
  icon?: ReactNode
}

interface SegmentedControlProps<T extends string> {
  /** Visible heading, also the group's accessible name. */
  label: string
  options: readonly SegmentOption<T>[]
  value: T
  onChange: (value: T) => void
}

/** Two or three exclusive choices as a pill group. The selected pill is raised and outlined. */
export function SegmentedControl<T extends string>({ label, options, value, onChange }: SegmentedControlProps<T>) {
  const labelId = `segmented-${label.toLowerCase().replace(/\s+/g, '-')}`
  return (
    <div>
      <p id={labelId} className="mb-1.5 text-[11px] font-medium tracking-widest text-muted uppercase">
        {label}
      </p>
      <div role="group" aria-labelledby={labelId} className="grid auto-cols-fr grid-flow-col gap-1 rounded-xl border border-line bg-inset p-1">
        {options.map((option) => {
          const selected = option.value === value
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(option.value)}
              className={`flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-sm font-medium transition-colors ${
                selected
                  ? 'border-accent/60 bg-nav-active surface-selected text-fg surface-elevated'
                  : 'border-transparent text-muted hover:bg-nav-active/60 hover:text-fg'
              }`}
            >
              {option.icon}
              {option.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
