import type { StackItem } from '../types'

export interface Step {
  id: string
  label: string
}

export const CREATE_STEPS: readonly Step[] = [
  { id: 'network', label: 'Terraform: VPC, private subnets, NAT Gateway' },
  { id: 'endpoints', label: 'S3 + DynamoDB gateway endpoints' },
  { id: 'eks', label: 'EKS control plane and node group' },
  { id: 'argo', label: 'Argo CD and Argo Workflows' },
  { id: 'observability', label: 'Prometheus and Grafana' },
  { id: 'readiness', label: 'Readiness checks' },
]

export const DESTROY_STEPS: readonly Step[] = [
  { id: 'no-runs', label: 'Check there are no active runs' },
  { id: 'terraform-destroy', label: 'terraform destroy (runtime layer only)' },
  { id: 'teardown-check', label: 'Teardown check: no billable resources left' },
]

/** Index in DESTROY_STEPS at which the whole stack is removed. */
export const DESTROY_STACK_STEP = 1

export const CLUSTER_NAME = 'jh-kubeagents-runtime'
export const CLUSTER_REGION = 'ap-southeast-2'

/** The auto-destroy safety net. */
export const AUTO_DESTROY_LIMIT_HOURS = 4
export const AUTO_DESTROY_LIMIT_MS = AUTO_DESTROY_LIMIT_HOURS * 60 * 60 * 1000

/** Example hourly rate for the runtime stack, used for every session estimate. */
export const HOURLY_RATE_USD = 0.165

interface StackTemplateItem extends Omit<StackItem, 'status'> {
  /** Create step that brings this item up. */
  createdByStep: number
}

export const STACK_TEMPLATE: readonly StackTemplateItem[] = [
  { id: 'vpc', name: 'VPC + private subnets', detail: '2 AZs', createdByStep: 0 },
  { id: 'nat', name: 'NAT Gateway', detail: 'single AZ', createdByStep: 0 },
  { id: 'endpoints', name: 'S3 + DynamoDB endpoints', detail: 'gateway, free', createdByStep: 1 },
  { id: 'eks', name: 'EKS control plane', detail: 'IAM access entries', createdByStep: 2 },
  { id: 'nodes', name: 'Managed node group', detail: '1 × t3.large', createdByStep: 2 },
  { id: 'argo', name: 'Argo CD + Workflows', detail: 'GitOps, runs', createdByStep: 3 },
  { id: 'prometheus', name: 'Prometheus + Grafana', detail: 'port-forward only', createdByStep: 4 },
]

/** Stack list where items created by steps up to and including `completedStep` are Running. */
export function buildStack(completedStep: number): StackItem[] {
  return STACK_TEMPLATE.map(({ createdByStep, ...item }) => ({
    ...item,
    status: createdByStep <= completedStep ? 'Running' : 'Absent',
  }))
}
