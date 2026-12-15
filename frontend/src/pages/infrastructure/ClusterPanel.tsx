import { ActionBar } from '../../components/ui/ActionBar'
import { Card } from '../../components/ui/Card'
import { ClusterDot } from '../../components/ui/StatusBadges'
import { clusterActionsStatus } from '../../domain/infraRules'
import { CLUSTER_NAME, CLUSTER_REGION, CREATE_STEPS, DESTROY_STEPS, AUTO_DESTROY_LIMIT_HOURS } from '../../domain/steps'
import { useClusterActions } from '../../hooks/useClusterActions'
import { useNow } from '../../hooks/useNow'
import type { ClusterStatus, InfraState, Run } from '../../types'
import { formatMinutes, formatTime, formatUsd } from '../../utils/format'
import { StepList, type StepState } from './StepList'

const STATUS_TEXT: Record<ClusterStatus, string> = {
  Stopped: 'No runtime resources. Create the cluster to run agents.',
  Creating: 'Building the runtime stack. This takes about a minute in Demo Mode.',
  Ready: 'The cluster is ready. Run agents, or destroy the cluster when you are done.',
  Destroying: 'Tearing down the runtime stack.',
  Error: 'Something went wrong. Check the teardown before creating again.',
}

function createStepState(infra: InfraState, index: number): StepState {
  if (infra.status === 'Ready') return 'done'
  if (infra.status !== 'Creating') return 'pending'
  if (index < infra.currentStep) return 'done'
  return index === infra.currentStep ? 'active' : 'pending'
}

function destroyStepState(infra: InfraState, index: number): StepState {
  if (infra.status !== 'Destroying') return 'pending'
  if (index < infra.currentStep) return 'done'
  return index === infra.currentStep ? 'active' : 'pending'
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-line bg-inset px-3 py-2.5">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-1 text-sm font-semibold text-fg">
        <span className="font-mono">{value}</span>
      </dd>
    </div>
  )
}

function autoDestroyText(infra: InfraState, now: Date): string {
  if (infra.status === 'Ready' && infra.autoDestroyAt) {
    const end = new Date(infra.autoDestroyAt)
    const leftMin = Math.max(0, Math.ceil((end.getTime() - now.getTime()) / 60_000))
    return `Armed · ${formatMinutes(leftMin)} left (${formatTime(end)})`
  }
  return `Armed · ${AUTO_DESTROY_LIMIT_HOURS} h limit`
}

function sessionCostText(infra: InfraState, now: Date): string {
  if (!infra.session) return formatUsd(0)
  const hours = Math.max(0, now.getTime() - new Date(infra.session.startedAt).getTime()) / 3_600_000
  return formatUsd(hours * infra.session.hourlyRateUsd)
}

function lockText(infra: InfraState): string {
  return infra.lock.held ? `Held by ${infra.lock.owner ?? 'an operation'}` : 'Free'
}

export function ClusterPanel({ infra, runs }: { infra: InfraState; runs: Run[] }) {
  const actions = useClusterActions(infra, runs)
  const now = useNow(1000)

  return (
    <Card className="h-full">
      <p className="text-sm text-muted">
        EKS cluster · <span className="font-mono">{CLUSTER_NAME}</span> · <span className="font-mono">{CLUSTER_REGION}</span>
      </p>
      <p className="mt-2 flex items-center gap-3 font-heading text-3xl font-semibold text-fg">
        <ClusterDot status={infra.status} />
        <span aria-live="polite">{infra.status}</span>
      </p>
      <p className="mt-1 text-sm text-muted">{STATUS_TEXT[infra.status]}</p>

      <div className="mt-4">
        <ActionBar
          align="start"
          error={actions.error}
          status={clusterActionsStatus(infra, runs)}
          actions={[
            { key: 'create', label: 'Create cluster', variant: 'primary', availability: actions.availability.create, onClick: actions.createCluster },
            { key: 'run', label: 'Run agents', variant: 'secondary', availability: actions.availability.run, onClick: actions.runAgents },
            { key: 'destroy', label: 'Destroy cluster', variant: 'danger', availability: actions.availability.destroy, onClick: actions.destroyCluster },
          ]}
        />
      </div>

      {/* Only the relevant list: Destroy progress while Destroying, Create progress otherwise. */}
      <div className="mt-5 rounded-xl border border-line bg-inset p-(--space-card)">
        {infra.status === 'Destroying' ? (
          <StepList title="Destroy progress" steps={DESTROY_STEPS} stateOf={(index) => destroyStepState(infra, index)} />
        ) : (
          <StepList title="Create progress" steps={CREATE_STEPS} stateOf={(index) => createStepState(infra, index)} />
        )}
      </div>

      <dl className="mt-5 grid gap-3 sm:grid-cols-3">
        <MiniStat label="Auto-destroy safety net" value={autoDestroyText(infra, now)} />
        <MiniStat label="Operation lock" value={lockText(infra)} />
        <MiniStat label="Session cost so far (est.)" value={sessionCostText(infra, now)} />
      </dl>
    </Card>
  )
}
