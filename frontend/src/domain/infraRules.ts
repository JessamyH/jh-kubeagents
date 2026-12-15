import { ACTIVE_RUN_STATUSES, type InfraState, type Run } from '../types'

export interface ActionAvailability {
  allowed: boolean
  /** Explains why the action is unavailable. Set only when `allowed` is false. */
  reason?: string
}

const ok: ActionAvailability = { allowed: true }
const no = (reason: string): ActionAvailability => ({ allowed: false, reason })

/** Reason shared by every action while a create or destroy is running. */
function transitionReason(infra: InfraState): string | undefined {
  if (infra.status === 'Creating') return 'The cluster is being created. The operation lock is held.'
  if (infra.status === 'Destroying') return 'The cluster is being destroyed. The operation lock is held.'
  return undefined
}

export function canCreateCluster(infra: InfraState): ActionAvailability {
  const busy = transitionReason(infra)
  if (busy) return no(busy)
  if (infra.status === 'Ready') return no('The cluster is already running.')
  if (infra.status === 'Error') return no('The cluster is in an error state. Check the teardown before creating again.')
  return ok
}

export function canRunAgents(infra: InfraState): ActionAvailability {
  const busy = transitionReason(infra)
  if (busy) return no(busy)
  if (infra.status !== 'Ready') return no('Agents run only when the cluster is Ready. Create the cluster first.')
  return ok
}

export function countActiveRuns(runs: readonly Run[]): number {
  return runs.filter((run) => ACTIVE_RUN_STATUSES.includes(run.status)).length
}

/**
 * One short line that explains why cluster buttons are unavailable, shown under the
 * buttons instead of one hint per button. Undefined when nothing needs explaining.
 */
export function clusterActionsStatus(infra: InfraState, runs: readonly Run[]): string | undefined {
  switch (infra.status) {
    case 'Creating':
      return 'Cluster is being created · operation lock held'
    case 'Destroying':
      return 'Cluster is being destroyed · operation lock held'
    case 'Stopped':
      return 'Cluster is stopped · create it to run agents'
    case 'Error':
      return 'Cluster is in an error state · check the teardown'
    case 'Ready': {
      const active = countActiveRuns(runs)
      if (active > 0) return `${active} ${active === 1 ? 'run' : 'runs'} active · destroy unlocks when finished`
      return 'Cluster is running'
    }
  }
}

export function canDestroyCluster(infra: InfraState, runs: readonly Run[]): ActionAvailability {
  const busy = transitionReason(infra)
  if (busy) return no(busy)
  if (infra.status !== 'Ready') return no('There is no running cluster to destroy.')
  const active = countActiveRuns(runs)
  if (active > 0) {
    return no(`${active} ${active === 1 ? 'run is' : 'runs are'} still active. Wait for ${active === 1 ? 'it' : 'them'} to finish.`)
  }
  return ok
}
