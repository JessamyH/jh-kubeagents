import { Link } from 'react-router-dom'
import type { DataAdapter } from '../../adapters/DataAdapter'
import { ActionBar } from '../../components/ui/ActionBar'
import { Card } from '../../components/ui/Card'
import { DataState } from '../../components/ui/DataState'
import { KpiCard, type KpiTone } from '../../components/ui/KpiCard'
import { ClusterIcon, InfraIcon, ModelCostIcon, RunsIcon } from '../../components/ui/icons'
import { PageHeader } from '../../components/ui/PageHeader'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { ReportLink } from '../../components/ui/ReportLink'
import { ScrollRegion, TD, TH } from '../../components/ui/ScrollRegion'
import { ClusterDot, RunStatusBadge } from '../../components/ui/StatusBadges'
import { CREATE_STEPS, DESTROY_STEPS } from '../../domain/steps'
import { useAdapterQuery } from '../../hooks/useAdapterQuery'
import { useClusterActions } from '../../hooks/useClusterActions'
import type { Agent, ClusterSession, CostSummary, InfraState, Run } from '../../types'
import { formatDuration, formatMinutes, formatUsd } from '../../utils/format'
import { agentName, finishedRuns } from '../../utils/lookup'

interface OverviewData {
  agents: Agent[]
  runs: Run[]
  cost: CostSummary
  infra: InfraState
  sessions: ClusterSession[]
}

async function fetchOverview(adapter: DataAdapter): Promise<OverviewData> {
  const [agents, runs, cost, infra, sessions] = await Promise.all([
    adapter.getAgents(),
    adapter.getRuns(),
    adapter.getCostSummary(),
    adapter.getInfraState(),
    adapter.getSessions(),
  ])
  return { agents, runs, cost, infra, sessions }
}

function clusterHint(infra: InfraState, lastSession: ClusterSession | undefined): string {
  switch (infra.status) {
    case 'Stopped':
      return lastSession
        ? `Last session ${formatMinutes(lastSession.durationMin)} · ${formatUsd(lastSession.estimatedCostUsd)} infra`
        : 'No sessions yet'
    case 'Creating':
      return `Creating · step ${infra.currentStep + 1} of ${CREATE_STEPS.length}`
    case 'Destroying':
      return `Destroying · step ${infra.currentStep + 1} of ${DESTROY_STEPS.length}`
    case 'Ready':
      return 'Ready to run agents'
    case 'Error':
      return infra.lastError ?? 'Check the Infrastructure page'
  }
}

const CLUSTER_TONE: Record<InfraState['status'], KpiTone> = {
  Stopped: 'accent',
  Creating: 'warning',
  Ready: 'success',
  Destroying: 'warning',
  Error: 'danger',
}

/** Enough rows to fill the card beside the cost and report column. */
const RECENT_RUN_ROWS = 7

function Overview({ data }: { data: OverviewData }) {
  const { agents, runs, cost, infra, sessions } = data
  const actions = useClusterActions(infra, runs)
  const finished = finishedRuns(runs)
  const failed = finished.filter((run) => run.status === 'Failed').length
  const running = runs.filter((run) => run.status === 'Running').length
  const latestReport = runs.find((run) => run.status === 'Succeeded' && run.reportTitle)
  const maxAgentCost = Math.max(...cost.byAgent.map((entry) => entry.costUsd), 0)

  return (
    <>
      <PageHeader
        title="Overview"
        subtitle="Your agents. Your cloud. Your costs."
        actions={
          <ActionBar
            error={actions.error}
            actions={[
              { key: 'create', label: 'Create cluster', variant: 'secondary', availability: actions.availability.create, onClick: actions.createCluster },
              { key: 'run', label: 'Run agents', variant: 'primary', availability: actions.availability.run, onClick: actions.runAgents },
            ]}
          />
        }
      />

      {/* 4 columns with the same 16px gap: their edges coincide with columns 3, 6 and 9 of the 12-column grid below. */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Cluster status"
          icon={<ClusterIcon />}
          tone={CLUSTER_TONE[infra.status]}
          value={
            <span className="flex items-center gap-2.5">
              <ClusterDot status={infra.status} />
              {infra.status}
            </span>
          }
          hint={clusterHint(infra, sessions[0])}
        />
        <KpiCard
          label="Runs · last 14 days"
          icon={<RunsIcon />}
          value={<span className="font-mono">{finished.length}</span>}
          hint={`${finished.length - failed} succeeded · ${failed} failed${running ? ` · ${running} running` : ''}`}
        />
        <KpiCard
          label="Calculated model cost (USD)"
          icon={<ModelCostIcon />}
          tone="model"
          value={<span className="font-mono">{formatUsd(cost.calculatedModelUsd)}</span>}
          hint="Tokens × price table, last 14 days"
        />
        <KpiCard
          label="Estimated infrastructure (USD)"
          icon={<InfraIcon />}
          tone="infra"
          value={<span className="font-mono">{formatUsd(cost.estimatedInfraUsd)}</span>}
          hint={
            <>
              Cluster hours × rates ·{' '}
              <Link to="/cost" className="text-accent-soft underline">
                see AWS bill
              </Link>
            </>
          }
        />
      </div>

      <div className="mt-4 grid grid-cols-12 gap-4">
        <Card
          className="col-span-12 xl:col-span-8"
          title="Recent runs"
          action={
            <Link to="/runs" className="text-sm text-accent-soft underline">
              View all
            </Link>
          }
        >
          <ScrollRegion label="Recent runs">
            <table className="w-full min-w-[560px]">
              <thead>
                <tr className="border-b border-line">
                  <th className={TH}>Run ID</th>
                  <th className={TH}>Agent</th>
                  <th className={TH}>Model</th>
                  <th className={TH}>Status</th>
                  <th className={TH}>Duration</th>
                  <th className={`${TH} text-right`}>Cost</th>
                </tr>
              </thead>
              <tbody>
                {runs.slice(0, RECENT_RUN_ROWS).map((run) => (
                  <tr key={run.runId} className="border-b border-line last:border-0">
                    <td className={`${TD} font-mono text-accent-soft`}>{run.runId}</td>
                    <td className={TD}>{agentName(agents, run.agentId)}</td>
                    <td className={TD}>{run.model}</td>
                    <td className={TD}>
                      <RunStatusBadge status={run.status} />
                    </td>
                    <td className={`${TD} font-mono`}>{formatDuration(run.durationSec)}</td>
                    <td className={`${TD} text-right font-mono`}>
                      {run.status === 'Running' ? '–' : formatUsd(run.calculatedCostUsd, 3)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ScrollRegion>
        </Card>

        {/* Stretches to the height of Recent runs; the report card takes the remaining height. */}
        <div className="col-span-12 grid gap-4 md:grid-cols-2 xl:col-span-4 xl:grid-cols-1 xl:grid-rows-[auto_1fr]">
          <Card title="AI cost by agent">
            <ul className="space-y-4">
              {cost.byAgent.map((entry) => (
                <li key={entry.agentId}>
                  <div className="mb-1.5 flex justify-between text-sm">
                    <span>{entry.name}</span>
                    <span className="font-mono">{formatUsd(entry.costUsd)}</span>
                  </div>
                  <ProgressBar value={entry.costUsd} max={maxAgentCost} label={`${entry.name} model cost`} tone="model" />
                </li>
              ))}
            </ul>
          </Card>

          <Card stretch>
            <p className="text-xs text-muted">
              Latest report{latestReport ? ` · ${agentName(agents, latestReport.agentId)}` : ''}
            </p>
            {latestReport && (
              <h3 className="mt-1.5 font-heading text-base leading-snug font-semibold text-fg">{latestReport.reportTitle}</h3>
            )}
            {latestReport ? (
              <>
                <ul className="mt-2 mb-4 space-y-1 text-sm text-muted">
                  {(latestReport.reportPreview ?? '')
                    .split('\n')
                    .slice(0, 2)
                    .map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                </ul>
                <div className="mt-auto">
                  <ReportLink />
                </div>
              </>
            ) : (
              <p className="mt-2 text-sm text-muted">No reports yet. Run the agents to create one.</p>
            )}
          </Card>
        </div>
      </div>
    </>
  )
}

export function OverviewPage() {
  const query = useAdapterQuery(fetchOverview)
  return (
    <>
      {query.status !== 'success' && <PageHeader title="Overview" subtitle="Your agents. Your cloud. Your costs." />}
      <DataState query={query}>{(data) => <Overview data={data} />}</DataState>
    </>
  )
}
