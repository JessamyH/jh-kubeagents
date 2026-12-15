import type { ActionAvailability } from '../../domain/infraRules'

export type ActionVariant = 'primary' | 'secondary' | 'danger'

export interface ActionDef {
  key: string
  label: string
  availability: ActionAvailability
  onClick: () => void
  variant: ActionVariant
}

const VARIANT_CLASS: Record<ActionVariant, string> = {
  primary: 'border-primary bg-primary surface-primary text-primary-fg',
  secondary: 'border-line bg-control text-fg hover:bg-nav-active',
  danger: 'border-line bg-control text-danger hover:bg-nav-active',
}

/** Disabled buttons of every variant. Stays legible in both themes; no gradient or glow. */
const DISABLED_CLASS = 'cursor-not-allowed border-line bg-disabled text-disabled-fg'

const hintId = (key: string): string => `action-hint-${key}`

interface ActionBarProps {
  actions: readonly ActionDef[]
  /** Failure message from the last action. */
  error?: string
  label?: string
  /** Where the buttons sit on wide screens. */
  align?: 'start' | 'end'
  /**
   * One short summary line shown under the buttons. When set, it replaces the visible
   * per-button hints; each reason is then only a tooltip (and screen-reader description).
   */
  status?: string
}

/**
 * A row of buttons. An unavailable button uses `aria-disabled` so it stays focusable,
 * and its reason is shown as a tooltip plus either visible helper text or, when a
 * `status` line is given, a visually hidden description.
 */
export function ActionBar({ actions, error, label = 'Cluster actions', align = 'end', status }: ActionBarProps) {
  const blocked = actions.filter((action) => !action.availability.allowed)
  return (
    <div className={`flex flex-col gap-2 ${align === 'end' ? 'sm:items-end' : ''}`}>
      <div role="group" aria-label={label} className="flex flex-wrap gap-2">
        {actions.map((action) => {
          const disabled = !action.availability.allowed
          return (
            <button
              key={action.key}
              type="button"
              aria-disabled={disabled || undefined}
              aria-describedby={disabled ? hintId(action.key) : undefined}
              title={action.availability.reason}
              onClick={() => {
                if (!disabled) action.onClick()
              }}
              className={`rounded-lg border px-4 py-2 text-sm font-medium ${
                disabled ? DISABLED_CLASS : `cursor-pointer ${VARIANT_CLASS[action.variant]}`
              }`}
            >
              {action.label}
            </button>
          )
        })}
      </div>
      {status !== undefined && (
        <p className={`text-xs text-muted ${align === 'end' ? 'sm:text-right' : ''}`}>{status}</p>
      )}
      {blocked.length > 0 && (
        <ul className={status !== undefined ? 'sr-only' : `space-y-0.5 text-xs text-muted ${align === 'end' ? 'sm:text-right' : ''}`}>
          {blocked.map((action) => (
            <li key={action.key} id={hintId(action.key)}>
              {action.label}: {action.availability.reason}
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
