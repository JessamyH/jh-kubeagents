import { describe, expect, it } from 'vitest'
import type { ClusterStatus, InfraState, Run } from '../types'
import { clusterActionsStatus } from './infraRules'

function infra(status: ClusterStatus): InfraState {
  const busy = status === 'Creating' || status === 'Destroying'
  return {
    status,
    currentStep: 0,
    operation: null,
    lock: { held: busy, owner: busy ? 'create-cluster' : undefined },
    stack: [],
  } as InfraState
}

const run = (status: Run['status']): Run => ({ status }) as Run

describe('clusterActionsStatus', () => {
  it('gives one short line per cluster status', () => {
    expect(clusterActionsStatus(infra('Creating'), [])).toBe('Cluster is being created · operation lock held')
    expect(clusterActionsStatus(infra('Destroying'), [])).toBe('Cluster is being destroyed · operation lock held')
    expect(clusterActionsStatus(infra('Stopped'), [])).toBe('Cluster is stopped · create it to run agents')
    expect(clusterActionsStatus(infra('Error'), [])).toBe('Cluster is in an error state · check the teardown')
    expect(clusterActionsStatus(infra('Ready'), [])).toBe('Cluster is running')
  })

  it('counts active runs while Ready', () => {
    expect(clusterActionsStatus(infra('Ready'), [run('Running'), run('Succeeded')])).toBe(
      '1 run active · destroy unlocks when finished',
    )
    expect(clusterActionsStatus(infra('Ready'), [run('Running'), run('Pending')])).toBe(
      '2 runs active · destroy unlocks when finished',
    )
  })
})
