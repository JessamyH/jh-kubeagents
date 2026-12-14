export interface AgentLimits {
  maxModelCalls: number
  maxOutputTokensPerCall: number
  timeoutSec: number
  budgetUsd: number
}

export type AgentStatus = 'Active' | 'Disabled'

export interface Agent {
  agentId: string
  name: string
  version: string
  description: string
  model: string
  image: string
  tools: string[]
  limits: AgentLimits
  status: AgentStatus
}
