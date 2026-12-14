import type { ComponentType } from 'react'
import {
  AgentsIcon,
  CostIcon,
  HistoryIcon,
  InfrastructureIcon,
  ObservabilityIcon,
  OverviewIcon,
} from '../ui/icons'

export interface NavItem {
  to: string
  label: string
  icon: ComponentType<{ className?: string }>
}

export const NAV_ITEMS: readonly NavItem[] = [
  { to: '/', label: 'Overview', icon: OverviewIcon },
  { to: '/agents', label: 'Agents', icon: AgentsIcon },
  { to: '/runs', label: 'Run History', icon: HistoryIcon },
  { to: '/cost', label: 'Usage & Cost', icon: CostIcon },
  { to: '/infrastructure', label: 'Infrastructure', icon: InfrastructureIcon },
  { to: '/observability', label: 'Observability', icon: ObservabilityIcon },
]
