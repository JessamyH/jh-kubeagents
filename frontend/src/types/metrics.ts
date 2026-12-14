import type { ClusterStatus } from './infra'

export interface MetricItem {
  label: string
  /** Prometheus metric name, or a data source name where no metric exists. */
  metricName: string
  value: string
}

export interface MetricGroup {
  id: 'infrastructure' | 'agent' | 'ai'
  title: string
  subtitle: string
  metrics: MetricItem[]
}

export interface NodePoint {
  /** Local time, HH:mm. */
  label: string
  cpuPct: number
  memoryPct: number
}

export interface MetricsSummary {
  /** `last-session` when the cluster is not Ready, `live` when it is. */
  source: 'last-session' | 'live'
  clusterStatus: ClusterStatus
  sessionId?: string
  sessionLabel?: string
  groups: MetricGroup[]
  nodeSeries: NodePoint[]
}
