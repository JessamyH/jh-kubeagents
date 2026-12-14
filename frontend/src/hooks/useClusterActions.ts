import { useMemo } from 'react'
import {
  canCreateCluster,
  canDestroyCluster,
  canRunAgents,
  type ActionAvailability,
} from '../domain/infraRules'
import type { InfraState, Run } from '../types'
import { useAction } from './useAction'

export interface ClusterActions {
  availability: { create: ActionAvailability; run: ActionAvailability; destroy: ActionAvailability }
  createCluster: () => void
  runAgents: () => void
  destroyCluster: () => void
  error: string | undefined
}

/** Availability rules plus the adapter calls for the three cluster buttons. */
export function useClusterActions(infra: InfraState, runs: readonly Run[]): ClusterActions {
  const { run, error } = useAction()

  const availability = useMemo(
    () => ({
      create: canCreateCluster(infra),
      run: canRunAgents(infra),
      destroy: canDestroyCluster(infra, runs),
    }),
    [infra, runs],
  )

  return {
    availability,
    createCluster: () => void run((adapter) => adapter.createCluster()),
    runAgents: () => void run((adapter) => adapter.runAgents()),
    destroyCluster: () => void run((adapter) => adapter.destroyCluster()),
    error,
  }
}
