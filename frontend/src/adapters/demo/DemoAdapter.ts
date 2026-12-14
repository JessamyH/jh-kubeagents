import {
  canCreateCluster,
  canDestroyCluster,
  canRunAgents,
  countActiveRuns,
} from '../../domain/infraRules'
import {
  AUTO_DESTROY_LIMIT_MS,
  CREATE_STEPS,
  DESTROY_STACK_STEP,
  DESTROY_STEPS,
  HOURLY_RATE_USD,
  buildStack,
} from '../../domain/steps'
import {
  ACTIVE_RUN_STATUSES,
  type Agent,
  type ClusterSession,
  type CostSummary,
  type InfraLock,
  type InfraState,
  type MetricsSummary,
  type Run,
  type RunFilter,
} from '../../types'
import { roundTo } from '../../utils/format'
import { ActionNotAllowedError, type DataAdapter } from '../DataAdapter'
import { buildCostSummary } from './costs'
import { buildMetrics } from './metrics'
import { usageForCost } from './pricing'
import { pickReport, startLog, successLog } from './runContent'
import { buildSeed, formatRunId, formatSessionId, parseRunNumber } from './seed'

export interface DemoAdapterOptions {
  /** Clock. Defaults to the real clock. */
  now?: () => Date
  /** Time between create or destroy steps. Default 1000 ms. */
  stepMs?: number
  /** Time each simulated run takes, one entry per agent. Default 3 s, 4 s, 5 s. */
  runDurationsMs?: readonly number[]
  /** Time a Ready cluster lives before auto-destroy. Default 4 h. */
  autoDestroyMs?: number
}

type Timer = ReturnType<typeof setTimeout>
type EndedBy = ClusterSession['endedBy']

/** Simulated run costs in thousandths of a dollar, cycled per agent. */
const SIMULATED_COST_MILLI: Readonly<Record<string, readonly number[]>> = {
  'tech-briefing': [79, 82, 77],
  'film-agent': [12, 14, 13],
  'events-agent': [13, 16, 15],
}
const LOCK_TTL_MS = 30 * 60 * 1000

export class DemoAdapter implements DataAdapter {
  readonly mode = 'demo' as const

  private readonly now: () => Date
  private readonly stepMs: number
  private readonly runDurationsMs: readonly number[]
  private readonly autoDestroyMs: number

  private readonly agents: Agent[]
  private readonly billing: { actualBillUsd: number; billAsOf: string; monthlyBudgetUsd: number }
  /** Oldest first. */
  private runs: Run[]
  /** Oldest first. */
  private sessions: ClusterSession[]
  private infra: InfraState

  private readonly listeners = new Set<() => void>()
  private stepTimer: Timer | undefined
  private autoDestroyTimer: Timer | undefined
  private readonly runTimers = new Map<string, Timer>()
  private nextRunNumber: number
  private nextSessionNumber: number
  private readonly simulatedPerAgent = new Map<string, number>()
  private pendingEndedBy: EndedBy = 'user'

  constructor(options: DemoAdapterOptions = {}) {
    this.now = options.now ?? (() => new Date())
    this.stepMs = options.stepMs ?? 1000
    this.runDurationsMs = options.runDurationsMs?.length ? options.runDurationsMs : [3000, 4000, 5000]
    this.autoDestroyMs = options.autoDestroyMs ?? AUTO_DESTROY_LIMIT_MS

    const seed = buildSeed(this.now())
    this.agents = seed.agents
    this.runs = seed.runs
    this.sessions = seed.sessions
    this.billing = seed.billing
    this.nextRunNumber = Math.max(...seed.runs.map((run) => parseRunNumber(run.runId))) + 1
    this.nextSessionNumber = seed.sessions.length + 11
    this.infra = this.stoppedState()
  }

  // ---- reads -----------------------------------------------------------------------------

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  async getAgents(): Promise<Agent[]> {
    return structuredClone(this.agents)
  }

  async getRuns(filter?: RunFilter): Promise<Run[]> {
    const runs = filter?.status ? this.runs.filter((run) => run.status === filter.status) : [...this.runs]
    runs.sort(
      (a, b) => b.startedAt.localeCompare(a.startedAt) || parseRunNumber(b.runId) - parseRunNumber(a.runId),
    )
    return structuredClone(runs)
  }

  async getRun(runId: string): Promise<Run | undefined> {
    const run = this.runs.find((candidate) => candidate.runId === runId)
    return run ? structuredClone(run) : undefined
  }

  async getCostSummary(): Promise<CostSummary> {
    return buildCostSummary({
      runs: this.runs,
      sessions: this.sessions,
      agents: this.agents,
      now: this.now(),
      billing: this.billing,
    })
  }

  async getInfraState(): Promise<InfraState> {
    return structuredClone(this.infra)
  }

  async getSessions(): Promise<ClusterSession[]> {
    return structuredClone([...this.sessions].reverse())
  }

  async getMetrics(): Promise<MetricsSummary> {
    const session = this.infra.status === 'Ready' ? this.infra.session : undefined
    if (session) {
      const uptimeMin = Math.max(0, Math.round((this.now().getTime() - new Date(session.startedAt).getTime()) / 60_000))
      return buildMetrics({
        clusterStatus: this.infra.status,
        source: 'live',
        sessionStartedAt: session.startedAt,
        uptimeMin,
        runs: this.runs.filter((run) => run.startedAt >= session.startedAt),
      })
    }
    const last = this.sessions[this.sessions.length - 1]
    const startedAt = last?.startedAt ?? this.now().toISOString()
    const endsAt = new Date(startedAt).getTime() + (last?.durationMin ?? 0) * 60_000
    return buildMetrics({
      clusterStatus: this.infra.status,
      source: 'last-session',
      sessionId: last?.sessionId,
      sessionStartedAt: startedAt,
      uptimeMin: last?.durationMin ?? 0,
      runs: this.runs.filter((run) => run.startedAt >= startedAt && new Date(run.startedAt).getTime() <= endsAt),
    })
  }

  // ---- actions ---------------------------------------------------------------------------

  async createCluster(): Promise<InfraState> {
    const check = canCreateCluster(this.infra)
    if (!check.allowed) throw new ActionNotAllowedError(check.reason ?? 'Create cluster is not allowed.')

    this.infra = {
      status: 'Creating',
      currentStep: 0,
      operation: 'create',
      lock: this.heldLock('create-cluster'),
      session: { startedAt: this.now().toISOString(), hourlyRateUsd: HOURLY_RATE_USD },
      stack: buildStack(-1),
    }
    this.emit()
    this.scheduleStep(() => this.advanceCreate())
    return structuredClone(this.infra)
  }

  async destroyCluster(): Promise<InfraState> {
    const check = canDestroyCluster(this.infra, this.runs)
    if (!check.allowed) throw new ActionNotAllowedError(check.reason ?? 'Destroy cluster is not allowed.')
    this.beginDestroy('user')
    return structuredClone(this.infra)
  }

  async runAgents(): Promise<Run[]> {
    const check = canRunAgents(this.infra)
    if (!check.allowed) throw new ActionNotAllowedError(check.reason ?? 'Run agents is not allowed.')

    const started = this.agents
      .filter((agent) => agent.status === 'Active')
      .map((agent, index) => this.startRun(agent, this.runDurationsMs[index % this.runDurationsMs.length] ?? 3000))
    this.emit()
    return structuredClone(started)
  }

  /** Cancels every pending timer. Call from tests that finish before the simulation does. */
  dispose(): void {
    if (this.stepTimer) clearTimeout(this.stepTimer)
    if (this.autoDestroyTimer) clearTimeout(this.autoDestroyTimer)
    this.runTimers.forEach((timer) => clearTimeout(timer))
    this.runTimers.clear()
    this.listeners.clear()
  }

  // ---- create and destroy simulation -----------------------------------------------------

  private stoppedState(): InfraState {
    return {
      status: 'Stopped',
      currentStep: 0,
      operation: null,
      lock: { held: false },
      stack: buildStack(-1),
    }
  }

  private heldLock(owner: string): InfraLock {
    return { held: true, owner, expiresAt: new Date(this.now().getTime() + LOCK_TTL_MS).toISOString() }
  }

  private scheduleStep(callback: () => void): void {
    this.stepTimer = setTimeout(callback, this.stepMs)
  }

  private advanceCreate(): void {
    const completed = this.infra.currentStep
    const next = completed + 1
    if (next < CREATE_STEPS.length) {
      this.infra = { ...this.infra, currentStep: next, stack: buildStack(completed) }
      this.emit()
      this.scheduleStep(() => this.advanceCreate())
      return
    }
    const autoDestroyAt = new Date(this.now().getTime() + this.autoDestroyMs).toISOString()
    this.infra = {
      ...this.infra,
      status: 'Ready',
      currentStep: CREATE_STEPS.length,
      operation: null,
      lock: { held: false },
      autoDestroyAt,
      stack: buildStack(completed),
    }
    this.autoDestroyTimer = setTimeout(() => this.beginDestroy('auto-destroy'), this.autoDestroyMs)
    this.emit()
  }

  private beginDestroy(endedBy: EndedBy): void {
    if (this.autoDestroyTimer) clearTimeout(this.autoDestroyTimer)
    this.autoDestroyTimer = undefined
    if (endedBy === 'auto-destroy') this.cancelActiveRuns()
    this.pendingEndedBy = endedBy
    this.infra = {
      ...this.infra,
      status: 'Destroying',
      currentStep: 0,
      operation: 'destroy',
      lock: this.heldLock(endedBy === 'user' ? 'destroy-cluster' : 'auto-destroy'),
      autoDestroyAt: undefined,
    }
    this.emit()
    this.scheduleStep(() => this.advanceDestroy())
  }

  private advanceDestroy(): void {
    const completed = this.infra.currentStep
    const next = completed + 1
    const stack = completed >= DESTROY_STACK_STEP ? buildStack(-1) : this.infra.stack
    if (next < DESTROY_STEPS.length) {
      this.infra = { ...this.infra, currentStep: next, stack }
      this.emit()
      this.scheduleStep(() => this.advanceDestroy())
      return
    }
    this.recordSession()
    this.infra = this.stoppedState()
    this.emit()
  }

  private recordSession(): void {
    const startedAt = this.infra.session?.startedAt ?? this.now().toISOString()
    const elapsedMin = (this.now().getTime() - new Date(startedAt).getTime()) / 60_000
    const durationMin = Math.max(1, Math.round(elapsedMin))
    this.sessions = [
      ...this.sessions,
      {
        sessionId: formatSessionId(this.nextSessionNumber),
        startedAt,
        durationMin,
        endedBy: this.pendingEndedBy,
        teardownCheck: 'passed',
        estimatedCostUsd: roundTo((durationMin / 60) * HOURLY_RATE_USD, 2),
      },
    ]
    this.nextSessionNumber += 1
  }

  // ---- run simulation --------------------------------------------------------------------

  private startRun(agent: Agent, durationMs: number): Run {
    const runId = formatRunId(this.nextRunNumber)
    this.nextRunNumber += 1
    const run: Run = {
      runId,
      agentId: agent.agentId,
      agentVersion: agent.version,
      model: agent.model,
      status: 'Running',
      startedAt: this.now().toISOString(),
      tokensIn: 0,
      tokensOut: 0,
      modelCalls: 0,
      calculatedCostUsd: 0,
      budgetUsd: agent.limits.budgetUsd,
      log: startLog(agent, runId),
    }
    this.runs = [...this.runs, run]
    this.runTimers.set(runId, setTimeout(() => this.finishRun(runId), durationMs))
    return run
  }

  private finishRun(runId: string): void {
    this.runTimers.delete(runId)
    const run = this.runs.find((candidate) => candidate.runId === runId)
    const agent = this.agents.find((candidate) => candidate.agentId === run?.agentId)
    if (!run || !agent || run.status !== 'Running') return

    const sequence = this.simulatedPerAgent.get(agent.agentId) ?? 0
    this.simulatedPerAgent.set(agent.agentId, sequence + 1)
    const costs = SIMULATED_COST_MILLI[agent.agentId] ?? [10]
    const costUsd = (costs[sequence % costs.length] ?? 10) / 1000
    const modelCalls = agent.agentId === 'tech-briefing' ? 4 : 3
    const { tokensIn, tokensOut } = usageForCost(run.model, costUsd)
    const report = pickReport(agent.agentId, sequence)
    const endedAt = this.now()
    const durationSec = Math.max(1, Math.round((endedAt.getTime() - new Date(run.startedAt).getTime()) / 1000))

    this.replaceRun({
      ...run,
      status: 'Succeeded',
      endedAt: endedAt.toISOString(),
      durationSec,
      tokensIn,
      tokensOut,
      modelCalls,
      calculatedCostUsd: costUsd,
      reportTitle: report.title,
      reportPreview: report.preview,
      log: successLog(agent, runId, modelCalls),
    })
    this.emit()
  }

  private cancelActiveRuns(): void {
    const endedAt = this.now()
    for (const run of this.runs.filter((candidate) => ACTIVE_RUN_STATUSES.includes(candidate.status))) {
      const timer = this.runTimers.get(run.runId)
      if (timer) clearTimeout(timer)
      this.runTimers.delete(run.runId)
      this.replaceRun({
        ...run,
        status: 'Cancelled',
        endedAt: endedAt.toISOString(),
        durationSec: Math.max(1, Math.round((endedAt.getTime() - new Date(run.startedAt).getTime()) / 1000)),
        log: [...run.log, 'run cancelled: auto-destroy limit reached'],
      })
    }
  }

  private replaceRun(updated: Run): void {
    this.runs = this.runs.map((run) => (run.runId === updated.runId ? updated : run))
  }

  private emit(): void {
    for (const listener of [...this.listeners]) listener()
  }

  /** Number of runs still in flight. Exposed for tests. */
  get activeRunCount(): number {
    return countActiveRuns(this.runs)
  }
}
