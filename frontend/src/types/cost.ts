export interface DailyCost {
  /** Local calendar date, YYYY-MM-DD. */
  date: string
  modelUsd: number
  infraUsd: number
}

export interface ByModelUsage {
  model: string
  runs: number
  tokensIn: number
  tokensOut: number
  costUsd: number
}

export interface ByAgentCost {
  agentId: string
  name: string
  costUsd: number
}

export interface CostSummary {
  calculatedModelUsd: number
  estimatedInfraUsd: number
  actualBillUsd: number
  /** ISO timestamp the actual bill is current to. */
  billAsOf: string
  budgetUsd: number
  daily: DailyCost[]
  byModel: ByModelUsage[]
  byAgent: ByAgentCost[]
  priceTableVersion: string
}
