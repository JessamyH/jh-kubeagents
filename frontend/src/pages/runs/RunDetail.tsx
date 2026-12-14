import { useCallback } from 'react'
import type { DataAdapter } from '../../adapters/DataAdapter'
import { Card } from '../../components/ui/Card'
import { DataState } from '../../components/ui/DataState'
import { ProgressBar, type ProgressTone } from '../../components/ui/ProgressBar'
import { ReportLink } from '../../components/ui/ReportLink'
import { StatTile } from '../../components/ui/StatTile'
import { RunStatusBadge } from '../../components/ui/StatusBadges'
import { useAdapterQuery } from '../../hooks/useAdapterQuery'
import type { Agent, Run } from '../../types'
import { formatInt, formatUsd } from '../../utils/format'
import { agentName } from '../../utils/lookup'

function budgetTone(costUsd: number, budgetUsd: number): ProgressTone {
  const used = budgetUsd > 0 ? costUsd / budgetUsd : 0
  if (used >= 1) return 'danger'
  if (used >= 0.8) return 'warning'
  return 'accent'
}

function RunDetailBody({ run, agents, maxModelCalls }: { run: Run; agents: Agent[]; maxModelCalls: number }) {
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-sm text-accent-soft">{run.runId}</p>
          <h2 className="font-heading text-xl font-semibold text-fg">{agentName(agents, run.agentId)}</h2>
        </div>
        <RunStatusBadge status={run.status} />
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3">
        <StatTile label="Model" value={run.model} />
        <StatTile label="Model calls" value={`${run.modelCalls} of ${maxModelCalls}`} mono />
        <StatTile label="Input tokens" value={formatInt(run.tokensIn)} mono />
        <StatTile label="Output tokens" value={formatInt(run.tokensOut)} mono />
      </dl>

      <div className="mt-4">
        <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm">
          <span className="text-muted">Calculated model cost vs run budget</span>
          <span className="font-mono whitespace-nowrap">
            {formatUsd(run.calculatedCostUsd, 3)} / {formatUsd(run.budgetUsd)}
          </span>
        </div>
        <ProgressBar
          value={run.calculatedCostUsd}
          max={run.budgetUsd}
          label="Calculated model cost against run budget"
          tone={budgetTone(run.calculatedCostUsd, run.budgetUsd)}
        />
      </div>

      {run.status === 'Failed' && run.error && (
        <div role="alert" className="mt-4 rounded-lg border border-danger bg-inset p-3">
          <p className="text-xs font-medium text-danger">Failure message</p>
          <p className="mt-1 text-sm text-fg">{run.error}</p>
        </div>
      )}

      <div className="mt-4 rounded-lg border border-line bg-inset p-3">
        <p className="text-xs text-muted">report.md · S3</p>
        {run.reportTitle ? (
          <>
            <h3 className="mt-1 font-heading text-base font-semibold text-fg">{run.reportTitle}</h3>
            <ul className="mt-1 mb-2 space-y-0.5 text-sm text-muted">
              {(run.reportPreview ?? '').split('\n').map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <ReportLink />
          </>
        ) : (
          <p className="mt-1 text-sm text-muted">
            {run.status === 'Running' || run.status === 'Pending'
              ? 'The report is written when the run finishes.'
              : 'No report was written for this run.'}
          </p>
        )}
      </div>

      <div className="mt-4">
        <p className="mb-1 text-xs text-muted">execution.log</p>
        <pre
          tabIndex={0}
          aria-label="Execution log"
          className="overflow-x-auto rounded-lg border border-line bg-inset p-3 font-mono text-xs leading-relaxed text-fg"
        >
          {run.log.join('\n')}
        </pre>
      </div>
    </Card>
  )
}

interface RunDetailProps {
  runId: string
  agents: Agent[]
}

export function RunDetail({ runId, agents }: RunDetailProps) {
  const fetchRun = useCallback((adapter: DataAdapter) => adapter.getRun(runId), [runId])
  const query = useAdapterQuery(fetchRun)
  return (
    <DataState query={query}>
      {(run) =>
        run ? (
          <RunDetailBody
            run={run}
            agents={agents}
            maxModelCalls={agents.find((agent) => agent.agentId === run.agentId)?.limits.maxModelCalls ?? 10}
          />
        ) : (
          <Card>
            <p className="text-sm text-muted">Run {runId} was not found.</p>
          </Card>
        )
      }
    </DataState>
  )
}
