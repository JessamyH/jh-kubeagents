import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CREATE_STEPS, DESTROY_STEPS } from '../../domain/steps'
import { ActionNotAllowedError } from '../DataAdapter'
import { DemoAdapter } from './DemoAdapter'

const STEP_MS = 1000
const RUN_MS = [3000, 4000, 5000]
const AUTO_DESTROY_MS = 20_000

let adapter: DemoAdapter

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-02T10:00:00'))
  adapter = new DemoAdapter({ stepMs: STEP_MS, runDurationsMs: RUN_MS, autoDestroyMs: AUTO_DESTROY_MS })
})

afterEach(() => {
  adapter.dispose()
  vi.useRealTimers()
})

async function advance(ms: number): Promise<void> {
  await vi.advanceTimersByTimeAsync(ms)
}

async function makeReady(): Promise<void> {
  await adapter.createCluster()
  await advance(STEP_MS * CREATE_STEPS.length)
}

describe('initial state', () => {
  it('starts Stopped with a free lock and an empty stack', async () => {
    const infra = await adapter.getInfraState()
    expect(infra.status).toBe('Stopped')
    expect(infra.lock.held).toBe(false)
    expect(infra.stack.every((item) => item.status === 'Absent')).toBe(true)
  })

  it('has seeded runs and sessions, newest first', async () => {
    const runs = await adapter.getRuns()
    const sessions = await adapter.getSessions()
    expect(runs).toHaveLength(24)
    expect(runs[0]?.runId).toBe('run-0c3f')
    expect(sessions.map((s) => s.sessionId)).toEqual(['ses-014', 'ses-013', 'ses-012', 'ses-011'])
  })

  it('filters runs by status', async () => {
    const failed = await adapter.getRuns({ status: 'Failed' })
    expect(failed).toHaveLength(2)
    expect(failed.every((run) => run.status === 'Failed' && run.error)).toBe(true)
  })
})

describe('create cluster', () => {
  it('moves Stopped to Creating to Ready, one step per second', async () => {
    await adapter.createCluster()
    let infra = await adapter.getInfraState()
    expect(infra.status).toBe('Creating')
    expect(infra.operation).toBe('create')
    expect(infra.currentStep).toBe(0)

    for (let step = 1; step < CREATE_STEPS.length; step += 1) {
      await advance(STEP_MS)
      infra = await adapter.getInfraState()
      expect(infra.status).toBe('Creating')
      expect(infra.currentStep).toBe(step)
    }

    await advance(STEP_MS)
    infra = await adapter.getInfraState()
    expect(infra.status).toBe('Ready')
    expect(infra.currentStep).toBe(CREATE_STEPS.length)
    expect(infra.autoDestroyAt).toBeDefined()
    expect(infra.stack.every((item) => item.status === 'Running')).toBe(true)
  })

  it('holds the lock while creating and releases it when Ready', async () => {
    await adapter.createCluster()
    expect((await adapter.getInfraState()).lock).toMatchObject({ held: true, owner: 'create-cluster' })
    await advance(STEP_MS * CREATE_STEPS.length)
    expect((await adapter.getInfraState()).lock.held).toBe(false)
  })

  it('brings stack items up as their step completes', async () => {
    await adapter.createCluster()
    await advance(STEP_MS)
    const infra = await adapter.getInfraState()
    const running = infra.stack.filter((item) => item.status === 'Running').map((item) => item.id)
    expect(running).toEqual(['vpc', 'nat'])
  })

  it('is rejected unless the cluster is Stopped', async () => {
    await adapter.createCluster()
    await expect(adapter.createCluster()).rejects.toBeInstanceOf(ActionNotAllowedError)
    await advance(STEP_MS * CREATE_STEPS.length)
    await expect(adapter.createCluster()).rejects.toThrow(/already running/)
  })
})

describe('run agents', () => {
  it('is rejected unless Ready', async () => {
    await expect(adapter.runAgents()).rejects.toThrow(/Create the cluster first/)
    await adapter.createCluster()
    await expect(adapter.runAgents()).rejects.toThrow(/lock is held/)
  })

  it('adds three Running runs that finish as Succeeded', async () => {
    await makeReady()
    const before = (await adapter.getRuns()).length
    const started = await adapter.runAgents()

    expect(started).toHaveLength(3)
    expect(new Set(started.map((run) => run.agentId)).size).toBe(3)
    expect(started.every((run) => run.status === 'Running')).toBe(true)
    expect(await adapter.getRuns({ status: 'Running' })).toHaveLength(3)
    expect((await adapter.getRuns()).length).toBe(before + 3)

    await advance(Math.max(...RUN_MS))
    const finished = await Promise.all(started.map((run) => adapter.getRun(run.runId)))
    for (const run of finished) {
      expect(run?.status).toBe('Succeeded')
      expect(run?.calculatedCostUsd).toBeGreaterThan(0)
      expect(run?.calculatedCostUsd).toBeLessThanOrEqual(run?.budgetUsd ?? 0)
      expect(run?.reportTitle).toBeTruthy()
    }
  })

  it('finishes runs one by one', async () => {
    await makeReady()
    await adapter.runAgents()
    await advance(RUN_MS[0] ?? 0)
    expect(await adapter.getRuns({ status: 'Running' })).toHaveLength(2)
  })
})

describe('destroy cluster', () => {
  it('is rejected when Stopped', async () => {
    await expect(adapter.destroyCluster()).rejects.toThrow(/no running cluster/)
  })

  it('is rejected while runs are Running', async () => {
    await makeReady()
    await adapter.runAgents()
    await expect(adapter.destroyCluster()).rejects.toThrow(/3 runs are still active/)
    expect((await adapter.getInfraState()).status).toBe('Ready')
  })

  it('is allowed once the runs have finished', async () => {
    await makeReady()
    await adapter.runAgents()
    await advance(Math.max(...RUN_MS))
    await expect(adapter.destroyCluster()).resolves.toMatchObject({ status: 'Destroying' })
  })

  it('goes Destroying then Stopped and adds a session row', async () => {
    await makeReady()
    const sessionsBefore = (await adapter.getSessions()).length

    await adapter.destroyCluster()
    let infra = await adapter.getInfraState()
    expect(infra.status).toBe('Destroying')
    expect(infra.operation).toBe('destroy')
    expect(infra.lock).toMatchObject({ held: true, owner: 'destroy-cluster' })

    await advance(STEP_MS)
    expect((await adapter.getInfraState()).currentStep).toBe(1)
    await advance(STEP_MS)
    infra = await adapter.getInfraState()
    expect(infra.stack.every((item) => item.status === 'Absent')).toBe(true)

    await advance(STEP_MS * (DESTROY_STEPS.length - 2))
    infra = await adapter.getInfraState()
    expect(infra.status).toBe('Stopped')
    expect(infra.lock.held).toBe(false)
    expect(infra.autoDestroyAt).toBeUndefined()

    const sessions = await adapter.getSessions()
    expect(sessions).toHaveLength(sessionsBefore + 1)
    expect(sessions[0]).toMatchObject({ sessionId: 'ses-015', endedBy: 'user', teardownCheck: 'passed' })
  })

  it('can create again after a destroy', async () => {
    await makeReady()
    await adapter.destroyCluster()
    await advance(STEP_MS * DESTROY_STEPS.length)
    await expect(adapter.createCluster()).resolves.toMatchObject({ status: 'Creating' })
  })

  it('rejects every action while destroying', async () => {
    await makeReady()
    await adapter.destroyCluster()
    await expect(adapter.createCluster()).rejects.toThrow(/lock is held/)
    await expect(adapter.runAgents()).rejects.toThrow(/lock is held/)
    await expect(adapter.destroyCluster()).rejects.toThrow(/lock is held/)
  })
})

describe('auto-destroy', () => {
  it('ends a Ready cluster at the limit and records the session as auto-destroy', async () => {
    await makeReady()
    await advance(AUTO_DESTROY_MS)
    expect((await adapter.getInfraState()).status).toBe('Destroying')
    await advance(STEP_MS * DESTROY_STEPS.length)
    expect((await adapter.getInfraState()).status).toBe('Stopped')
    expect((await adapter.getSessions())[0]?.endedBy).toBe('auto-destroy')
  })

  it('cancels runs that are still active', async () => {
    await makeReady()
    await advance(AUTO_DESTROY_MS - 1000)
    await adapter.runAgents()
    await advance(1000)
    const cancelled = await adapter.getRuns({ status: 'Cancelled' })
    expect(cancelled).toHaveLength(3)
  })

  it('is disarmed by a manual destroy', async () => {
    await makeReady()
    await adapter.destroyCluster()
    await advance(STEP_MS * DESTROY_STEPS.length + AUTO_DESTROY_MS)
    const sessions = await adapter.getSessions()
    expect(sessions.filter((s) => s.sessionId === 'ses-015')).toHaveLength(1)
    expect(sessions[0]?.endedBy).toBe('user')
  })
})

describe('subscriptions', () => {
  it('notifies listeners on each state change until unsubscribed', async () => {
    const listener = vi.fn()
    const unsubscribe = adapter.subscribe(listener)
    await adapter.createCluster()
    await advance(STEP_MS)
    expect(listener.mock.calls.length).toBeGreaterThanOrEqual(2)

    unsubscribe()
    listener.mockClear()
    await advance(STEP_MS)
    expect(listener).not.toHaveBeenCalled()
  })
})

describe('metrics', () => {
  it('reports the last session while Stopped', async () => {
    const metrics = await adapter.getMetrics()
    expect(metrics.source).toBe('last-session')
    expect(metrics.clusterStatus).toBe('Stopped')
    expect(metrics.sessionId).toBe('ses-014')
    const agent = metrics.groups.find((group) => group.id === 'agent')
    expect(agent?.metrics.find((m) => m.metricName === 'agent_runs_total')?.value).toBe('6')
    expect(agent?.metrics.find((m) => m.metricName === 'agent_failures_total')?.value).toBe('0')
    expect(metrics.groups.every((group) => group.metrics.every((m) => m.metricName.length > 0))).toBe(true)
  })

  it('reports live data while Ready', async () => {
    await makeReady()
    expect((await adapter.getMetrics()).source).toBe('live')
  })
})
