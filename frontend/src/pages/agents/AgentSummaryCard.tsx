import { ActiveBadge } from '../../components/ui/StatusBadges'
import type { Agent } from '../../types'
import { formatUsd } from '../../utils/format'

interface AgentSummaryCardProps {
  agent: Agent
  runs: number
  selected: boolean
  onSelect: () => void
}

/** Compact agent card. Selecting it shows the agent in the detail card. */
export function AgentSummaryCard({ agent, runs, selected, onSelect }: AgentSummaryCardProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={`Show ${agent.name} details`}
      aria-pressed={selected}
      className={`flex h-full w-full flex-col rounded-xl border bg-card surface-card surface-elevated p-(--space-tile) text-left ${
        selected ? 'border-accent-ring surface-selected' : 'border-line hover:bg-nav-active'
      }`}
    >
      <span className="flex flex-wrap items-center gap-2">
        <span className="font-heading text-base font-semibold text-fg">{agent.name}</span>
        <span className="font-mono text-xs text-muted">v{agent.version}</span>
        <ActiveBadge label={agent.status} />
      </span>
      <span className="mt-2 block text-sm text-muted">{agent.description}</span>
      <span className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-3 text-xs text-muted">
        <span>
          Model <span className="text-fg">{agent.model}</span>
        </span>
        <span>
          Budget <span className="font-mono text-fg">{formatUsd(agent.limits.budgetUsd)}</span>
        </span>
        <span>
          Runs <span className="font-mono text-fg">{runs}</span>
        </span>
      </span>
    </button>
  )
}
