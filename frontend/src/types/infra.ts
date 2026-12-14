export type ClusterStatus = 'Stopped' | 'Creating' | 'Ready' | 'Destroying' | 'Error'

export type InfraOperation = 'create' | 'destroy'

export interface InfraLock {
  held: boolean
  owner?: string
  expiresAt?: string
}

export type StackItemStatus = 'Running' | 'Absent'

export interface StackItem {
  id: string
  name: string
  detail: string
  status: StackItemStatus
}

export interface InfraState {
  status: ClusterStatus
  /** Index into the create or destroy step list. See `operation`. */
  currentStep: number
  /** Which step list `currentStep` refers to while a transition is running. */
  operation: InfraOperation | null
  lock: InfraLock
  autoDestroyAt?: string
  /** Present while a cluster session is in progress. Used for the live cost estimate. */
  session?: { startedAt: string; hourlyRateUsd: number }
  lastError?: string
  stack: StackItem[]
}

export interface ClusterSession {
  sessionId: string
  startedAt: string
  durationMin: number
  endedBy: 'user' | 'auto-destroy'
  teardownCheck: 'passed' | 'failed'
  estimatedCostUsd: number
}
