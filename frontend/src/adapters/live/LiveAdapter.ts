import type {
  Agent,
  ClusterSession,
  CostSummary,
  InfraState,
  MetricsSummary,
  Run,
  RunFilter,
} from '../../types'
import type { DataAdapter } from '../DataAdapter'

export const LIVE_NOT_CONNECTED = 'Live Mode not connected yet'

/**
 * Typed stub for the future backend. Every method rejects. No network calls are made here.
 */
export class LiveAdapter implements DataAdapter {
  readonly mode = 'live' as const

  subscribe(listener: () => void): () => void {
    void listener
    return () => {}
  }

  async getAgents(): Promise<Agent[]> {
    throw new Error(LIVE_NOT_CONNECTED)
  }

  async getRuns(filter?: RunFilter): Promise<Run[]> {
    void filter
    throw new Error(LIVE_NOT_CONNECTED)
  }

  async getRun(runId: string): Promise<Run | undefined> {
    void runId
    throw new Error(LIVE_NOT_CONNECTED)
  }

  async getCostSummary(): Promise<CostSummary> {
    throw new Error(LIVE_NOT_CONNECTED)
  }

  async getInfraState(): Promise<InfraState> {
    throw new Error(LIVE_NOT_CONNECTED)
  }

  async getSessions(): Promise<ClusterSession[]> {
    throw new Error(LIVE_NOT_CONNECTED)
  }

  async getMetrics(): Promise<MetricsSummary> {
    throw new Error(LIVE_NOT_CONNECTED)
  }

  async createCluster(): Promise<InfraState> {
    throw new Error(LIVE_NOT_CONNECTED)
  }

  async destroyCluster(): Promise<InfraState> {
    throw new Error(LIVE_NOT_CONNECTED)
  }

  async runAgents(): Promise<Run[]> {
    throw new Error(LIVE_NOT_CONNECTED)
  }
}
