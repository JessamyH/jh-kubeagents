import { useCallback, useState } from 'react'
import type { DataAdapter } from '../../adapters/DataAdapter'
import { Card } from '../../components/ui/Card'
import { DataState } from '../../components/ui/DataState'
import { PageHeader } from '../../components/ui/PageHeader'
import { ScrollRegion, TD, TH } from '../../components/ui/ScrollRegion'
import { RunStatusBadge } from '../../components/ui/StatusBadges'
import { useAdapterQuery } from '../../hooks/useAdapterQuery'
import type { Agent, Run, RunStatus } from '../../types'
import { formatDuration, formatStarted, formatUsd } from '../../utils/format'
import { agentName } from '../../utils/lookup'
import { RunDetail } from './RunDetail'

type StatusFilter = 'All' | Extract<RunStatus, 'Succeeded' | 'Running' | 'Failed'>
const FILTERS: readonly StatusFilter[] = ['All', 'Succeeded', 'Running', 'Failed']

interface RunsData {
  agents: Agent[]
  runs: Run[]
}

const SUBTITLE = 'Every run keeps its report, usage and logs after the cluster is destroyed.'

function FilterBar({ value, onChange }: { value: StatusFilter; onChange: (next: StatusFilter) => void }) {
  return (
    <div role="group" aria-label="Filter runs by status" className="flex flex-wrap gap-2">
      {FILTERS.map((filter) => (
        <button
          key={filter}
          type="button"
          aria-pressed={filter === value}
          onClick={() => onChange(filter)}
          className={`rounded-full border px-3.5 py-1 text-sm ${
            filter === value ? 'border-accent bg-nav-active surface-selected text-fg' : 'border-line text-fg hover:bg-nav-active'
          }`}
        >
          {filter}
        </button>
      ))}
    </div>
  )
}

interface RunsTableProps {
  runs: Run[]
  agents: Agent[]
  selectedId: string | undefined
  onSelect: (runId: string) => void
}

function RunsTable({ runs, agents, selectedId, onSelect }: RunsTableProps) {
  if (runs.length === 0) return <p className="text-sm text-muted">No runs match this filter.</p>
  return (
    <ScrollRegion label="Runs">
      <table className="w-full min-w-[600px]">
        <thead>
          <tr className="border-b border-line">
            <th className={TH}>Run ID</th>
            <th className={TH}>Agent</th>
            <th className={TH}>Started</th>
            <th className={TH}>Status</th>
            <th className={TH}>Duration</th>
            <th className={`${TH} text-right`}>Model cost</th>
          </tr>
        </thead>
        <tbody>
          {runs.map((run) => {
            const selected = run.runId === selectedId
            return (
              <tr
                key={run.runId}
                onClick={() => onSelect(run.runId)}
                className={`cursor-pointer border-b border-line last:border-0 ${selected ? 'bg-nav-active surface-selected' : 'hover:bg-nav-active/50'}`}
              >
                <td className={TD}>
                  <button
                    type="button"
                    aria-label={`Show details for ${run.runId}`}
                    aria-current={selected || undefined}
                    onClick={() => onSelect(run.runId)}
                    className="font-mono text-accent-soft underline-offset-2 hover:underline"
                  >
                    {run.runId}
                  </button>
                </td>
                <td className={TD}>{agentName(agents, run.agentId)}</td>
                <td className={TD}>{formatStarted(run.startedAt)}</td>
                <td className={TD}>
                  <RunStatusBadge status={run.status} />
                </td>
                <td className={`${TD} font-mono`}>{formatDuration(run.durationSec)}</td>
                <td className={`${TD} text-right font-mono`}>
                  {run.status === 'Running' ? '–' : formatUsd(run.calculatedCostUsd, 3)}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </ScrollRegion>
  )
}

function RunHistory({ data, filter }: { data: RunsData; filter: StatusFilter }) {
  const [selectedId, setSelectedId] = useState<string>()
  const { runs, agents } = data
  const selected = runs.find((run) => run.runId === selectedId) ?? runs[0]

  return (
    <div className="grid grid-cols-12 items-start gap-4">
      <Card className="col-span-12 xl:col-span-8">
        <RunsTable runs={runs} agents={agents} selectedId={selected?.runId} onSelect={setSelectedId} />
      </Card>
      <div className="col-span-12 xl:sticky xl:top-6 xl:col-span-4">
        {selected ? (
          <RunDetail runId={selected.runId} agents={agents} />
        ) : (
          <Card>
            <p className="text-sm text-muted">
              {filter === 'All' ? 'No runs yet.' : `No ${filter.toLowerCase()} runs to show.`}
            </p>
          </Card>
        )}
      </div>
    </div>
  )
}

export function RunHistoryPage() {
  const [filter, setFilter] = useState<StatusFilter>('All')
  const fetchRuns = useCallback(
    async (adapter: DataAdapter): Promise<RunsData> => {
      const [agents, runs] = await Promise.all([
        adapter.getAgents(),
        adapter.getRuns(filter === 'All' ? undefined : { status: filter }),
      ])
      return { agents, runs }
    },
    [filter],
  )
  const query = useAdapterQuery(fetchRuns)

  return (
    <>
      <PageHeader title="Run History" subtitle={SUBTITLE} actions={<FilterBar value={filter} onChange={setFilter} />} />
      <DataState query={query}>{(data) => <RunHistory data={data} filter={filter} />}</DataState>
    </>
  )
}
