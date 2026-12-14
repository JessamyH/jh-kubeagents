import type {
  Agent,
  ClusterSession,
  CostSummary,
  InfraState,
  MetricsSummary,
  Run,
  RunFilter,
} from '../types'

export type AdapterMode = 'demo' | 'live'

/** Thrown by action methods when a rule forbids the action. The message is user-facing. */
export class ActionNotAllowedError extends Error {
  constructor(reason: string) {
    super(reason)
    this.name = 'ActionNotAllowedError'
  }
}

export interface DataAdapter {
  readonly mode: AdapterMode
  /** Register for change notifications. Returns an unsubscribe function. */
  subscribe(listener: () => void): () => void

  getAgents(): Promise<Agent[]>
  /** Newest first. */
  getRuns(filter?: RunFilter): Promise<Run[]>
  getRun(runId: string): Promise<Run | undefined>
  getCostSummary(): Promise<CostSummary>
  getInfraState(): Promise<InfraState>
  /** Newest first. */
  getSessions(): Promise<ClusterSession[]>
  getMetrics(): Promise<MetricsSummary>

  createCluster(): Promise<InfraState>
  destroyCluster(): Promise<InfraState>
  runAgents(): Promise<Run[]>
}
