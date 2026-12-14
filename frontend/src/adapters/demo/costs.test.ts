import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CostSummary } from '../../types'
import { DemoAdapter } from './DemoAdapter'

const sum = (values: readonly number[]): number => values.reduce((total, value) => total + value, 0)

function expectBreakdownsAddUp(cost: CostSummary): void {
  expect(sum(cost.byModel.map((row) => row.costUsd))).toBeCloseTo(cost.calculatedModelUsd, 6)
  expect(sum(cost.byAgent.map((row) => row.costUsd))).toBeCloseTo(cost.calculatedModelUsd, 6)
  expect(sum(cost.daily.map((day) => day.modelUsd))).toBeCloseTo(cost.calculatedModelUsd, 6)
  expect(sum(cost.daily.map((day) => day.infraUsd))).toBeCloseTo(cost.estimatedInfraUsd, 6)
}

let adapter: DemoAdapter

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-02T10:00:00'))
  adapter = new DemoAdapter({ stepMs: 1000, runDurationsMs: [3000, 4000, 5000] })
})

afterEach(() => {
  adapter.dispose()
  vi.useRealTimers()
})

describe('seed cost summary', () => {
  it('adds up by agent, by model and by day', async () => {
    expectBreakdownsAddUp(await adapter.getCostSummary())
  })

  it('has the expected totals', async () => {
    const cost = await adapter.getCostSummary()
    expect(cost.calculatedModelUsd).toBeCloseTo(0.86, 6)
    expect(cost.estimatedInfraUsd).toBeCloseTo(1.05, 6)
    expect(cost.byModel.map((row) => [row.model, row.runs])).toEqual([
      ['Claude Sonnet', 9],
      ['Claude Haiku', 11],
      ['Amazon Nova Pro', 4],
    ])
    expect(sum(cost.byModel.map((row) => row.runs))).toBe(24)
  })

  it('totals match the underlying runs and sessions', async () => {
    const [cost, runs, sessions] = await Promise.all([
      adapter.getCostSummary(),
      adapter.getRuns(),
      adapter.getSessions(),
    ])
    expect(cost.calculatedModelUsd).toBeCloseTo(sum(runs.map((run) => run.calculatedCostUsd)), 6)
    expect(cost.estimatedInfraUsd).toBeCloseTo(sum(sessions.map((s) => s.estimatedCostUsd)), 6)
  })

  it('covers the last 14 days, oldest first, ending today', async () => {
    const { daily } = await adapter.getCostSummary()
    expect(daily).toHaveLength(14)
    expect(daily[13]?.date).toBe('2026-12-02')
    expect(daily[0]?.date).toBe('2026-11-19')
  })

  it('keeps the actual bill one day behind', async () => {
    const cost = await adapter.getCostSummary()
    expect(new Date(cost.billAsOf).getTime()).toBeLessThan(new Date('2026-12-02T00:00:00').getTime())
  })

  it('keeps every run within its agent budget', async () => {
    const runs = await adapter.getRuns()
    expect(runs.every((run) => run.calculatedCostUsd <= run.budgetUsd)).toBe(true)
  })
})

describe('cost summary after simulated activity', () => {
  it('still adds up once new runs finish', async () => {
    await adapter.createCluster()
    await vi.advanceTimersByTimeAsync(6000)
    await adapter.runAgents()
    await vi.advanceTimersByTimeAsync(5000)

    const cost = await adapter.getCostSummary()
    expect(cost.calculatedModelUsd).toBeGreaterThan(0.86)
    expectBreakdownsAddUp(cost)
    expect(cost.daily[13]?.modelUsd).toBeGreaterThan(0)
  })

  it('still adds up after a destroy adds a session', async () => {
    await adapter.createCluster()
    await vi.advanceTimersByTimeAsync(6000)
    await adapter.destroyCluster()
    await vi.advanceTimersByTimeAsync(3000)

    const [cost, sessions] = await Promise.all([adapter.getCostSummary(), adapter.getSessions()])
    expect(sessions).toHaveLength(5)
    expectBreakdownsAddUp(cost)
  })

  it('does not count Running runs in model cost', async () => {
    await adapter.createCluster()
    await vi.advanceTimersByTimeAsync(6000)
    await adapter.runAgents()
    const cost = await adapter.getCostSummary()
    expect(cost.calculatedModelUsd).toBeCloseTo(0.86, 6)
  })
})
