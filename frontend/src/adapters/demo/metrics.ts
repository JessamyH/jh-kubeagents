import type { ClusterStatus, MetricGroup, MetricsSummary, NodePoint, Run } from '../../types'
import {
  formatDuration,
  formatMinutes,
  formatPercent,
  formatDay,
  formatTime,
  formatTokensShort,
  formatUsd,
} from '../../utils/format'
import { isCostedRun } from './costs'

/** Simulated node utilisation, one sample per bucket across a session. */
const CPU_PCT = [6, 10, 36, 58, 44, 20, 62, 49, 16, 9, 8, 12, 33, 55, 41, 18, 30, 14, 7, 5] as const
const MEMORY_PCT = [34, 41, 55, 62, 60, 58, 63, 62, 59, 52, 50, 46, 48, 56, 60, 54, 52, 47, 45, 40] as const

const SIMULATED_PEAK_PODS = 23
const SIMULATED_RETRIES = 1
const SIMULATED_LATENCY_SEC = 6.8
/** Tool calls per model call in the simulation. */
const TOOL_CALLS_PER_MODEL_CALL = 4

export function buildNodeSeries(sessionStartIso: string, durationMin: number): NodePoint[] {
  const start = new Date(sessionStartIso).getTime()
  const last = CPU_PCT.length - 1
  return CPU_PCT.map((cpuPct, index) => ({
    label: formatTime(new Date(start + (durationMin * 60_000 * index) / last)),
    cpuPct,
    memoryPct: MEMORY_PCT[index] ?? 0,
  }))
}

export interface MetricsInput {
  clusterStatus: ClusterStatus
  source: MetricsSummary['source']
  sessionId?: string
  sessionStartedAt: string
  uptimeMin: number
  /** Runs inside the session window. */
  runs: readonly Run[]
}

function buildGroups(runs: readonly Run[], uptimeMin: number): MetricGroup[] {
  const finished = runs.filter(isCostedRun)
  const modelCalls = runs.reduce((total, run) => total + run.modelCalls, 0)
  const tokensIn = runs.reduce((total, run) => total + run.tokensIn, 0)
  const tokensOut = runs.reduce((total, run) => total + run.tokensOut, 0)
  const cost = runs.filter(isCostedRun).reduce((total, run) => total + run.calculatedCostUsd, 0)
  const durations = finished.map((run) => run.durationSec ?? 0)
  const avgDuration = durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : undefined
  const failures = runs.filter((run) => run.status === 'Failed').length

  return [
    {
      id: 'infrastructure',
      title: 'Infrastructure',
      subtitle: 'Prometheus · kube-state-metrics',
      metrics: [
        { label: 'Nodes ready', metricName: 'kube_node_status_condition', value: '1 / 1' },
        { label: 'Pods running (peak)', metricName: 'kube_pod_status_phase', value: String(SIMULATED_PEAK_PODS) },
        {
          label: 'Node CPU (peak)',
          metricName: 'node_cpu_seconds_total',
          value: formatPercent(Math.max(...CPU_PCT)),
        },
        {
          label: 'Node memory (peak)',
          metricName: 'node_memory_MemAvailable_bytes',
          value: formatPercent(Math.max(...MEMORY_PCT)),
        },
        { label: 'Cluster uptime', metricName: 'session record', value: formatMinutes(uptimeMin) },
      ],
    },
    {
      id: 'agent',
      title: 'Agent',
      subtitle: 'Argo Workflows · Agent SDK',
      metrics: [
        { label: 'Runs', metricName: 'agent_runs_total', value: String(runs.length) },
        { label: 'Failures', metricName: 'agent_failures_total', value: String(failures) },
        {
          label: 'Avg run duration',
          metricName: 'agent_execution_duration_seconds',
          value: formatDuration(avgDuration),
        },
        { label: 'Retries', metricName: 'workflow retries', value: String(runs.length ? SIMULATED_RETRIES : 0) },
        {
          label: 'Tool calls',
          metricName: 'agent_tool_calls_total',
          value: String(modelCalls * TOOL_CALLS_PER_MODEL_CALL),
        },
      ],
    },
    {
      id: 'ai',
      title: 'AI',
      subtitle: 'Bedrock usage · DynamoDB records',
      metrics: [
        { label: 'Model calls', metricName: 'llm_calls_total', value: String(modelCalls) },
        { label: 'Input tokens', metricName: 'llm_input_tokens_total', value: formatTokensShort(tokensIn) },
        { label: 'Output tokens', metricName: 'llm_output_tokens_total', value: formatTokensShort(tokensOut) },
        {
          label: 'Avg model latency',
          metricName: 'llm_request_duration_seconds',
          value: runs.length ? `${SIMULATED_LATENCY_SEC} s` : '–',
        },
        { label: 'Calculated model cost', metricName: 'llm_calculated_cost_usd_total', value: formatUsd(cost) },
      ],
    },
  ]
}

export function buildMetrics(input: MetricsInput): MetricsSummary {
  const sessionStart = new Date(input.sessionStartedAt)
  const label =
    input.source === 'last-session'
      ? `${input.sessionId ?? 'last session'} (${formatDay(sessionStart)}, ${formatMinutes(input.uptimeMin)})`
      : `current session, started ${formatTime(sessionStart)}`
  return {
    source: input.source,
    clusterStatus: input.clusterStatus,
    sessionId: input.sessionId,
    sessionLabel: label,
    groups: buildGroups(input.runs, input.uptimeMin),
    nodeSeries: buildNodeSeries(input.sessionStartedAt, Math.max(input.uptimeMin, 1)),
  }
}
