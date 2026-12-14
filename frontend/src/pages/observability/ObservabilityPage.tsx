import type { DataAdapter } from '../../adapters/DataAdapter'
import { Card } from '../../components/ui/Card'
import { DataState } from '../../components/ui/DataState'
import { PageHeader } from '../../components/ui/PageHeader'
import { useAdapterQuery } from '../../hooks/useAdapterQuery'
import type { MetricGroup, MetricsSummary } from '../../types'
import { NodeChart } from './NodeChart'

const fetchMetrics = (adapter: DataAdapter) => adapter.getMetrics()

function Banner({ metrics }: { metrics: MetricsSummary }) {
  if (metrics.source !== 'last-session') return null
  return (
    <div
      role="status"
      className="col-span-12 flex flex-col gap-2 rounded-xl border border-line bg-card surface-card surface-elevated px-5 py-3.5 text-sm text-fg lg:flex-row lg:items-center lg:justify-between"
    >
      <p>
        Cluster is {metrics.clusterStatus.toLowerCase()}. Showing the summary saved from the last session,{' '}
        <span className="font-mono text-accent-soft">{metrics.sessionLabel}</span>.
      </p>
      <p className="shrink-0 text-xs text-muted">
        Live Grafana: <code className="font-mono whitespace-nowrap text-fg">kubectl port-forward svc/grafana 3000</code>
      </p>
    </div>
  )
}

function MetricGroupCard({ group }: { group: MetricGroup }) {
  return (
    <Card title={group.title} subtitle={group.subtitle} className="col-span-12 lg:col-span-4">
      <ul>
        {group.metrics.map((metric) => (
          <li
            key={metric.metricName + metric.label}
            className="flex items-center justify-between gap-3 border-b border-line py-3 last:border-0"
          >
            <div className="min-w-0">
              <p className="text-sm text-fg">{metric.label}</p>
              <p className="truncate font-mono text-xs text-muted">{metric.metricName}</p>
            </div>
            <p className="shrink-0 font-mono text-lg font-semibold text-fg">{metric.value}</p>
          </li>
        ))}
      </ul>
    </Card>
  )
}

export function ObservabilityPage() {
  const query = useAdapterQuery(fetchMetrics)
  return (
    <>
      <PageHeader title="Observability" subtitle="Three levels: infrastructure, agent and AI." />
      <DataState query={query}>
        {(metrics) => (
          <div className="grid grid-cols-12 gap-4">
            <Banner metrics={metrics} />
            {metrics.groups.map((group) => (
              <MetricGroupCard key={group.id} group={group} />
            ))}
            <div className="col-span-12">
              <NodeChart
                series={metrics.nodeSeries}
                title={metrics.source === 'live' ? 'Node CPU and memory, current session' : 'Node CPU and memory, last session'}
              />
            </div>
          </div>
        )}
      </DataState>
    </>
  )
}
