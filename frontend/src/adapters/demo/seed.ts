import { HOURLY_RATE_USD } from '../../domain/steps'
import type { Agent, ClusterSession, Run } from '../../types'
import { roundTo } from '../../utils/format'
import { MODEL_HAIKU, MODEL_NOVA, MODEL_SONNET, usageForCost } from './pricing'
import { failureLog, pickReport, successLog } from './runContent'

export const AGENTS: readonly Agent[] = [
  {
    agentId: 'tech-briefing',
    name: 'Tech Briefing',
    version: '0.1.0',
    description:
      "Finds the week's most relevant AWS, Kubernetes and CNCF updates from RSS feeds and writes a ranked briefing with source links.",
    model: MODEL_SONNET,
    image: 'tech-briefing:0.1.0',
    tools: ['fetch_rss', 'fetch_article'],
    limits: { maxModelCalls: 10, maxOutputTokensPerCall: 4096, timeoutSec: 300, budgetUsd: 0.1 },
    status: 'Active',
  },
  {
    agentId: 'film-agent',
    name: 'Film agent',
    version: '0.1.0',
    description: 'Picks films for the week from your film API, with a short reason for each.',
    model: MODEL_HAIKU,
    image: 'film-agent:0.1.0',
    tools: ['fetch_film_api', 'rank_films'],
    limits: { maxModelCalls: 10, maxOutputTokensPerCall: 4096, timeoutSec: 300, budgetUsd: 0.05 },
    status: 'Active',
  },
  {
    agentId: 'events-agent',
    name: 'Events agent',
    version: '0.1.0',
    description: 'Ranks upcoming Sydney events from your events API, with dates and links.',
    model: MODEL_HAIKU,
    image: 'events-agent:0.1.0',
    tools: ['fetch_events_api', 'rank_events'],
    limits: { maxModelCalls: 10, maxOutputTokensPerCall: 4096, timeoutSec: 300, budgetUsd: 0.05 },
    status: 'Active',
  },
]

interface SeedSession {
  daysAgo: number
  hour: number
  minute: number
  durationMin: number
  endedBy: ClusterSession['endedBy']
}

/** Oldest first. */
const SESSIONS: readonly SeedSession[] = [
  { daysAgo: 12, hour: 21, minute: 10, durationMin: 41, endedBy: 'user' },
  { daysAgo: 9, hour: 13, minute: 40, durationMin: 240, endedBy: 'auto-destroy' },
  { daysAgo: 4, hour: 20, minute: 5, durationMin: 44, endedBy: 'user' },
  { daysAgo: 1, hour: 19, minute: 20, durationMin: 58, endedBy: 'user' },
]

interface SeedRun {
  /** Index into SESSIONS. */
  session: number
  agentId: string
  model: string
  /** Calculated cost in thousandths of a dollar, so sums are exact. */
  costMilli: number
  startMin: number
  durationSec: number
  modelCalls: number
  error?: string
  tokens?: { tokensIn: number; tokensOut: number }
}

/**
 * Oldest first. Totals: 24 runs (22 succeeded, 2 failed), $0.860 model cost.
 * By model: Sonnet 9 runs $0.700, Haiku 11 runs $0.110, Nova 4 runs $0.050.
 * By agent: Tech Briefing 18 runs $0.780, Film 4 runs $0.050, Events 2 runs $0.030.
 */
const RUNS: readonly SeedRun[] = [
  // ses-011, 41 min
  { session: 0, agentId: 'tech-briefing', model: MODEL_SONNET, costMilli: 79, startMin: 8, durationSec: 158, modelCalls: 4 },
  { session: 0, agentId: 'film-agent', model: MODEL_HAIKU, costMilli: 12, startMin: 8, durationSec: 141, modelCalls: 3 },
  { session: 0, agentId: 'events-agent', model: MODEL_HAIKU, costMilli: 11, startMin: 8, durationSec: 112, modelCalls: 3 },
  { session: 0, agentId: 'tech-briefing', model: MODEL_HAIKU, costMilli: 6, startMin: 20, durationSec: 74, modelCalls: 2 },
  // ses-012, 4 h, ended by auto-destroy
  { session: 1, agentId: 'tech-briefing', model: MODEL_SONNET, costMilli: 77, startMin: 10, durationSec: 165, modelCalls: 4 },
  { session: 1, agentId: 'tech-briefing', model: MODEL_NOVA, costMilli: 7, startMin: 31, durationSec: 88, modelCalls: 3 },
  { session: 1, agentId: 'tech-briefing', model: MODEL_SONNET, costMilli: 80, startMin: 62, durationSec: 171, modelCalls: 5 },
  { session: 1, agentId: 'tech-briefing', model: MODEL_NOVA, costMilli: 6, startMin: 95, durationSec: 84, modelCalls: 2 },
  { session: 1, agentId: 'tech-briefing', model: MODEL_HAIKU, costMilli: 6, startMin: 120, durationSec: 77, modelCalls: 2 },
  { session: 1, agentId: 'tech-briefing', model: MODEL_SONNET, costMilli: 76, startMin: 155, durationSec: 163, modelCalls: 4 },
  { session: 1, agentId: 'tech-briefing', model: MODEL_HAIKU, costMilli: 6, startMin: 190, durationSec: 69, modelCalls: 2 },
  {
    session: 1,
    agentId: 'film-agent',
    model: MODEL_HAIKU,
    costMilli: 4,
    startMin: 215,
    durationSec: 34,
    modelCalls: 1,
    error: 'Film API returned 503 after 3 retries.',
  },
  // ses-013, 44 min
  { session: 2, agentId: 'tech-briefing', model: MODEL_SONNET, costMilli: 78, startMin: 5, durationSec: 150, modelCalls: 4 },
  { session: 2, agentId: 'film-agent', model: MODEL_HAIKU, costMilli: 13, startMin: 5, durationSec: 119, modelCalls: 3 },
  { session: 2, agentId: 'tech-briefing', model: MODEL_SONNET, costMilli: 75, startMin: 14, durationSec: 148, modelCalls: 4 },
  { session: 2, agentId: 'tech-briefing', model: MODEL_NOVA, costMilli: 6, startMin: 14, durationSec: 92, modelCalls: 3 },
  {
    session: 2,
    agentId: 'tech-briefing',
    model: MODEL_HAIKU,
    costMilli: 6,
    startMin: 26,
    durationSec: 300,
    modelCalls: 2,
    error: 'Run exceeded the 300 s timeout. The fetch_article tool did not respond.',
  },
  { session: 2, agentId: 'tech-briefing', model: MODEL_HAIKU, costMilli: 6, startMin: 33, durationSec: 71, modelCalls: 2 },
  // ses-014, 58 min (last session)
  { session: 3, agentId: 'tech-briefing', model: MODEL_SONNET, costMilli: 78, startMin: 10, durationSec: 169, modelCalls: 3 },
  { session: 3, agentId: 'film-agent', model: MODEL_HAIKU, costMilli: 21, startMin: 10, durationSec: 153, modelCalls: 3 },
  { session: 3, agentId: 'events-agent', model: MODEL_HAIKU, costMilli: 19, startMin: 10, durationSec: 118, modelCalls: 3 },
  { session: 3, agentId: 'tech-briefing', model: MODEL_NOVA, costMilli: 31, startMin: 27, durationSec: 125, modelCalls: 4 },
  { session: 3, agentId: 'tech-briefing', model: MODEL_SONNET, costMilli: 76, startMin: 27, durationSec: 158, modelCalls: 4 },
  {
    session: 3,
    agentId: 'tech-briefing',
    model: MODEL_SONNET,
    costMilli: 81,
    startMin: 28,
    durationSec: 161,
    modelCalls: 4,
    tokens: { tokensIn: 18_280, tokensOut: 1_750 },
  },
]

/** First seeded run id is run-0c28, so the newest is run-0c3f. */
const FIRST_RUN_NUMBER = 0x0c28

export function formatRunId(runNumber: number): string {
  return `run-${runNumber.toString(16).padStart(4, '0')}`
}

export function parseRunNumber(runId: string): number {
  return parseInt(runId.replace(/^run-/, ''), 16)
}

export function formatSessionId(sessionNumber: number): string {
  return `ses-${String(sessionNumber).padStart(3, '0')}`
}

const FIRST_SESSION_NUMBER = 11

function daysAgoAt(now: Date, daysAgo: number, hour: number, minute: number): Date {
  const date = new Date(now)
  date.setDate(date.getDate() - daysAgo)
  date.setHours(hour, minute, 0, 0)
  return date
}

export interface DemoSeed {
  agents: Agent[]
  runs: Run[]
  sessions: ClusterSession[]
  /** Fixed billing figures. The bill is one day behind, so it never includes today. */
  billing: { actualBillUsd: number; billAsOf: string; monthlyBudgetUsd: number }
}

export function buildSeed(now: Date): DemoSeed {
  const agents = AGENTS.map((agent) => structuredClone(agent))
  const sessionStarts = SESSIONS.map((s) => daysAgoAt(now, s.daysAgo, s.hour, s.minute))

  const sessions: ClusterSession[] = SESSIONS.map((s, index) => ({
    sessionId: formatSessionId(FIRST_SESSION_NUMBER + index),
    startedAt: (sessionStarts[index] as Date).toISOString(),
    durationMin: s.durationMin,
    endedBy: s.endedBy,
    teardownCheck: 'passed',
    estimatedCostUsd: roundTo((s.durationMin / 60) * HOURLY_RATE_USD, 2),
  }))

  const runs: Run[] = RUNS.map((seed, index) => {
    const agent = agents.find((a) => a.agentId === seed.agentId)
    if (!agent) throw new Error(`Seed run references unknown agent ${seed.agentId}`)
    const sessionStart = sessionStarts[seed.session] as Date
    const startedAt = new Date(sessionStart.getTime() + seed.startMin * 60_000)
    const endedAt = new Date(startedAt.getTime() + seed.durationSec * 1000)
    const runId = formatRunId(FIRST_RUN_NUMBER + index)
    const costUsd = seed.costMilli / 1000
    const { tokensIn, tokensOut } = seed.tokens ?? usageForCost(seed.model, costUsd)
    const failed = seed.error !== undefined
    // Offset by one so the newest Tech Briefing run gets the first report variant.
    const report = pickReport(seed.agentId, index + 1)
    return {
      runId,
      agentId: seed.agentId,
      agentVersion: agent.version,
      model: seed.model,
      status: failed ? 'Failed' : 'Succeeded',
      startedAt: startedAt.toISOString(),
      endedAt: endedAt.toISOString(),
      durationSec: seed.durationSec,
      tokensIn,
      tokensOut,
      modelCalls: seed.modelCalls,
      calculatedCostUsd: costUsd,
      budgetUsd: agent.limits.budgetUsd,
      ...(failed
        ? { error: seed.error, log: failureLog(agent, runId, seed.modelCalls, seed.error ?? '') }
        : {
            reportTitle: report.title,
            reportPreview: report.preview,
            log: successLog(agent, runId, seed.modelCalls),
          }),
    }
  })

  const yesterdayEnd = new Date(now)
  yesterdayEnd.setDate(now.getDate() - 1)
  yesterdayEnd.setHours(23, 59, 59, 0)

  return {
    agents,
    runs,
    sessions,
    billing: { actualBillUsd: 2.04, billAsOf: yesterdayEnd.toISOString(), monthlyBudgetUsd: 20 },
  }
}
