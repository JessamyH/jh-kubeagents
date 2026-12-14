import type { Agent } from '../types'

/** Slug used as the agent's config name, e.g. "Tech Briefing" -> "tech-briefing". */
export function agentSlug(agent: Agent): string {
  return agent.agentId
}

/** Renders the agent as the `agent.yaml` registered through config. */
export function toAgentYaml(agent: Agent): string {
  return [
    `name: ${agentSlug(agent)}`,
    `version: ${agent.version}`,
    'model:',
    '  provider: bedrock',
    'limits:',
    `  max_model_calls: ${agent.limits.maxModelCalls}`,
    `  max_output_tokens_per_call: ${agent.limits.maxOutputTokensPerCall}`,
    `  timeout_seconds: ${agent.limits.timeoutSec}`,
    `  budget_usd: ${agent.limits.budgetUsd.toFixed(2)}`,
  ].join('\n')
}
