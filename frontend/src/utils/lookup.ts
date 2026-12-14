import type { Agent, Run } from '../types'

export function agentName(agents: readonly Agent[], agentId: string): string {
  return agents.find((agent) => agent.agentId === agentId)?.name ?? agentId
}

/** Runs whose usage is final: Succeeded or Failed. */
export function finishedRuns(runs: readonly Run[]): Run[] {
  return runs.filter((run) => run.status === 'Succeeded' || run.status === 'Failed')
}

export interface AgentStats {
  runs: number
  successRatePct: number
  avgDurationSec: number
  avgCostUsd: number
}

/** Stats for one agent, computed from its finished runs. */
export function agentStats(runs: readonly Run[], agentId: string): AgentStats {
  const own = finishedRuns(runs).filter((run) => run.agentId === agentId)
  if (own.length === 0) return { runs: 0, successRatePct: 0, avgDurationSec: 0, avgCostUsd: 0 }
  const mean = (pick: (run: Run) => number) => own.reduce((total, run) => total + pick(run), 0) / own.length
  return {
    runs: own.length,
    successRatePct: (own.filter((run) => run.status === 'Succeeded').length / own.length) * 100,
    avgDurationSec: mean((run) => run.durationSec ?? 0),
    avgCostUsd: mean((run) => run.calculatedCostUsd),
  }
}
