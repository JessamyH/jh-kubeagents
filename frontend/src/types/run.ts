export type RunStatus = 'Pending' | 'Running' | 'Succeeded' | 'Failed' | 'Cancelled'

export interface Run {
  runId: string
  agentId: string
  agentVersion: string
  model: string
  status: RunStatus
  startedAt: string
  endedAt?: string
  durationSec?: number
  tokensIn: number
  tokensOut: number
  modelCalls: number
  calculatedCostUsd: number
  budgetUsd: number
  reportTitle?: string
  reportPreview?: string
  log: string[]
  error?: string
}

export interface RunFilter {
  status?: RunStatus
}

/** Runs that are still in flight. */
export const ACTIVE_RUN_STATUSES: readonly RunStatus[] = ['Pending', 'Running']
