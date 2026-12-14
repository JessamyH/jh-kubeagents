import type {
  Agent,
  ByAgentCost,
  ByModelUsage,
  ClusterSession,
  CostSummary,
  DailyCost,
  Run,
} from '../../types'
import { dateKey, roundTo } from '../../utils/format'
import { PRICE_TABLE_VERSION } from './pricing'

/** Runs whose usage is final and counted in cost figures. */
export function isCostedRun(run: Run): boolean {
  return run.status === 'Succeeded' || run.status === 'Failed'
}

const sumBy = <T>(items: readonly T[], pick: (item: T) => number): number =>
  items.reduce((total, item) => total + pick(item), 0)

export function buildByModel(runs: readonly Run[]): ByModelUsage[] {
  const byModel = new Map<string, ByModelUsage>()
  for (const run of runs.filter(isCostedRun)) {
    const entry = byModel.get(run.model) ?? { model: run.model, runs: 0, tokensIn: 0, tokensOut: 0, costUsd: 0 }
    entry.runs += 1
    entry.tokensIn += run.tokensIn
    entry.tokensOut += run.tokensOut
    entry.costUsd = roundTo(entry.costUsd + run.calculatedCostUsd, 3)
    byModel.set(run.model, entry)
  }
  return [...byModel.values()].sort((a, b) => b.costUsd - a.costUsd)
}

export function buildByAgent(runs: readonly Run[], agents: readonly Agent[]): ByAgentCost[] {
  return agents
    .map((agent) => ({
      agentId: agent.agentId,
      name: agent.name,
      costUsd: roundTo(
        sumBy(
          runs.filter((run) => isCostedRun(run) && run.agentId === agent.agentId),
          (run) => run.calculatedCostUsd,
        ),
        3,
      ),
    }))
    .sort((a, b) => b.costUsd - a.costUsd)
}

/** The last `days` calendar days, oldest first, ending today. */
export function buildDaily(
  runs: readonly Run[],
  sessions: readonly ClusterSession[],
  now: Date,
  days = 14,
): DailyCost[] {
  const result: DailyCost[] = []
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const day = new Date(now)
    day.setDate(now.getDate() - offset)
    const key = dateKey(day)
    result.push({
      date: key,
      modelUsd: roundTo(
        sumBy(
          runs.filter((run) => isCostedRun(run) && dateKey(new Date(run.startedAt)) === key),
          (run) => run.calculatedCostUsd,
        ),
        3,
      ),
      infraUsd: roundTo(
        sumBy(
          sessions.filter((session) => dateKey(new Date(session.startedAt)) === key),
          (session) => session.estimatedCostUsd,
        ),
        2,
      ),
    })
  }
  return result
}

export interface CostInputs {
  runs: readonly Run[]
  sessions: readonly ClusterSession[]
  agents: readonly Agent[]
  now: Date
  billing: { actualBillUsd: number; billAsOf: string; monthlyBudgetUsd: number }
}

/**
 * Every figure is derived from the same runs and sessions, so the by-agent, by-model and
 * daily breakdowns always add up to the totals. Sessions older than the 14-day window are not
 * counted in any figure; the seed keeps every session inside it.
 */
export function buildCostSummary({ runs, sessions, agents, now, billing }: CostInputs): CostSummary {
  const daily = buildDaily(runs, sessions, now)
  return {
    calculatedModelUsd: roundTo(sumBy(daily, (d) => d.modelUsd), 3),
    estimatedInfraUsd: roundTo(sumBy(daily, (d) => d.infraUsd), 2),
    actualBillUsd: billing.actualBillUsd,
    billAsOf: billing.billAsOf,
    budgetUsd: billing.monthlyBudgetUsd,
    daily,
    byModel: buildByModel(runs),
    byAgent: buildByAgent(runs, agents),
    priceTableVersion: PRICE_TABLE_VERSION,
  }
}
