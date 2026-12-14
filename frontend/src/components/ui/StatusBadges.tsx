import type { ClusterStatus, RunStatus, StackItemStatus } from '../../types'

const RUN_STATUS_CLASS: Record<RunStatus, string> = {
  Pending: 'border-line bg-inset text-muted',
  Running: 'border-accent-edge surface-selected text-fg',
  Succeeded: 'border-success/50 bg-success/10 text-success',
  Failed: 'border-danger/50 bg-danger/10 text-danger',
  Cancelled: 'border-line bg-inset text-muted',
}

const pill = 'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap'

export function RunStatusBadge({ status }: { status: RunStatus }) {
  return <span className={`${pill} ${RUN_STATUS_CLASS[status]}`}>{status}</span>
}

export function StackStatusBadge({ status }: { status: StackItemStatus }) {
  const tone = status === 'Running' ? 'border-success/50 bg-success/10 text-success' : 'border-line bg-inset text-muted'
  return <span className={`${pill} ${tone}`}>{status}</span>
}

export function ActiveBadge({ label }: { label: string }) {
  return <span className={`${pill} border-success/50 bg-success/10 text-success`}>{label}</span>
}

const CLUSTER_DOT_CLASS: Record<ClusterStatus, string> = {
  Stopped: 'bg-muted',
  Creating: 'bg-warning',
  Ready: 'bg-success',
  Destroying: 'bg-warning',
  Error: 'bg-danger',
}

/** Coloured dot. The status is always also written as text next to it. */
export function ClusterDot({ status }: { status: ClusterStatus }) {
  return <span aria-hidden="true" className={`inline-block size-2.5 rounded-full ${CLUSTER_DOT_CLASS[status]}`} />
}
