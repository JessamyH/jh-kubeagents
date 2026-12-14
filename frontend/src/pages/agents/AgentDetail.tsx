import type { ReactNode } from 'react'
import { Card } from '../../components/ui/Card'
import { StatTile } from '../../components/ui/StatTile'
import { ActiveBadge } from '../../components/ui/StatusBadges'
import type { Agent } from '../../types'
import { formatDuration, formatInt, formatUsd } from '../../utils/format'
import type { AgentStats } from '../../utils/lookup'

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line py-2.5 text-sm last:border-0">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right text-fg">{children}</dd>
    </div>
  )
}

function SectionLabel({ children }: { children: ReactNode }) {
  return <h3 className="mb-1 text-xs font-medium tracking-wider text-muted uppercase">{children}</h3>
}

export function AgentDetail({ agent, stats }: { agent: Agent; stats: AgentStats }) {
  return (
    <Card className="h-full">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="font-heading text-xl font-semibold text-fg">{agent.name}</h2>
        <span className="font-mono text-xs text-muted">v{agent.version}</span>
        <ActiveBadge label={agent.status} />
      </div>
      <p className="mt-2 max-w-prose text-sm text-muted">{agent.description}</p>

      <dl className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Runs" value={stats.runs} mono />
        <StatTile label="Success rate" value={`${Math.round(stats.successRatePct)}%`} mono />
        <StatTile label="Avg duration" value={formatDuration(stats.avgDurationSec)} mono />
        <StatTile label="Avg model cost" value={formatUsd(stats.avgCostUsd, 3)} mono />
      </dl>

      <div className="mt-5 grid gap-6 md:grid-cols-2">
        <section>
          <SectionLabel>Runtime</SectionLabel>
          <dl>
            <Row label="Model">{agent.model} · Bedrock</Row>
            <Row label="Image">
              <span className="font-mono">{agent.image}</span>
            </Row>
            <Row label="Runs as">Argo Workflow · K8s Job</Row>
            <Row label="Tools">
              <ul className="flex flex-wrap justify-end gap-1.5">
                {agent.tools.map((tool) => (
                  <li key={tool} className="rounded-md border border-line bg-inset px-2 py-0.5 font-mono text-xs">
                    {tool}
                  </li>
                ))}
              </ul>
            </Row>
          </dl>
        </section>
        <section>
          <SectionLabel>Limits per run</SectionLabel>
          <dl>
            <Row label="Max model calls">
              <span className="font-mono">{agent.limits.maxModelCalls}</span>
            </Row>
            <Row label="Max output tokens / call">
              <span className="font-mono">{formatInt(agent.limits.maxOutputTokensPerCall)}</span>
            </Row>
            <Row label="Timeout">
              <span className="font-mono">{agent.limits.timeoutSec} s</span>
            </Row>
            <Row label="Budget">
              <span className="font-mono font-semibold text-accent-soft">{formatUsd(agent.limits.budgetUsd)}</span>
            </Row>
          </dl>
        </section>
      </div>
    </Card>
  )
}
