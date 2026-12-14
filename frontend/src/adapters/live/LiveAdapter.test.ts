import { describe, expect, it, vi } from 'vitest'
import { LIVE_NOT_CONNECTED, LiveAdapter } from './LiveAdapter'

describe('LiveAdapter stub', () => {
  const adapter = new LiveAdapter()

  const calls: readonly [string, () => Promise<unknown>][] = [
    ['getAgents', () => adapter.getAgents()],
    ['getRuns', () => adapter.getRuns()],
    ['getRun', () => adapter.getRun('run-0001')],
    ['getCostSummary', () => adapter.getCostSummary()],
    ['getInfraState', () => adapter.getInfraState()],
    ['getSessions', () => adapter.getSessions()],
    ['getMetrics', () => adapter.getMetrics()],
    ['createCluster', () => adapter.createCluster()],
    ['destroyCluster', () => adapter.destroyCluster()],
    ['runAgents', () => adapter.runAgents()],
  ]

  it.each(calls)('%s rejects with "Live Mode not connected yet"', async (_name, call) => {
    await expect(call()).rejects.toThrow('Live Mode not connected yet')
  })

  it('uses the documented message', () => {
    expect(LIVE_NOT_CONNECTED).toBe('Live Mode not connected yet')
  })

  it('subscribe returns a no-op unsubscribe', () => {
    const listener = vi.fn()
    expect(() => adapter.subscribe(listener)()).not.toThrow()
    expect(listener).not.toHaveBeenCalled()
  })
})
