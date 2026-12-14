# Design: frontend-demo

## Architecture

```
React Router pages ──► hooks (useAdapterQuery, useAction) ──► AdapterContext ──► DataAdapter
                                                                                   ├─ DemoAdapter (in-memory, timers)
                                                                                   └─ LiveAdapter (stub, throws)
```

- `AdapterProvider` holds the mode (`demo` | `live`) in React state and exposes the matching adapter. Tests can inject an adapter.
- `useAdapterQuery(fetcher, deps)` calls the adapter, and re-calls it whenever the adapter emits a change (`subscribe`). Pages never hold server state themselves.
- Action rules (`src/domain/infraRules.ts`) are pure functions shared by the demo adapter (enforcement) and the UI (disabled state and reason text), so the two cannot drift.

## Folder layout

```
frontend/src/
  types/            agent, run, infra, cost, metrics
  domain/           infraRules, steps (create/destroy step lists)
  adapters/
    DataAdapter.ts
    demo/           DemoAdapter, seed (mock data), costs, metrics, runFactory
    live/           LiveAdapter (stub)
  context/          AdapterContext, useAdapter
  hooks/            useAdapterQuery, useAction
  utils/            format, agentYaml
  components/       layout/ (Sidebar, ModeSwitch, GhostLogo, DemoBadge), ui/ (Card, KpiCard, ...)
  pages/            one folder per route
```

The repository `.gitignore` ignores `lib/`, `build/` and `dist/`, so no source folder uses those names.

## Data models (`src/types/`)

As specified in the brief, plus these additions:

| Type | Addition | Reason |
| --- | --- | --- |
| `Agent` | `status: 'Active' \| 'Disabled'` | status badge |
| `InfraState` | `operation: 'create' \| 'destroy' \| null`, `session?: { startedAt, hourlyRateUsd }`, `lastError?` | step list selection, "session cost so far", Error state |
| `CostSummary` | `byAgent[]`, `priceTableVersion` | AI cost by agent bars, price note |
| `ByModelUsage` | `{ model, runs, tokensIn, tokensOut, costUsd }` | usage-by-model table |
| `MetricsSummary` | `{ source, clusterStatus, sessionLabel?, groups[], nodeSeries[] }` | observability page |

`InfraState.status`: `'Stopped' | 'Creating' | 'Ready' | 'Destroying' | 'Error'`. `currentStep` is an index into the create or destroy step list. When Ready it equals the create step count, and when Stopped it is 0.

## DataAdapter

```ts
interface DataAdapter {
  readonly mode: 'demo' | 'live'
  subscribe(listener: () => void): () => void
  getAgents(): Promise<Agent[]>
  getRuns(filter?: { status?: RunStatus }): Promise<Run[]>   // newest first
  getRun(runId: string): Promise<Run | undefined>
  getCostSummary(): Promise<CostSummary>
  getInfraState(): Promise<InfraState>
  getSessions(): Promise<ClusterSession[]>                   // newest first
  getMetrics(): Promise<MetricsSummary>
  createCluster(): Promise<InfraState>
  destroyCluster(): Promise<InfraState>
  runAgents(): Promise<Run[]>
}
```

`subscribe` is the one addition. It lets the demo simulation push updates to pages. Action methods reject with `ActionNotAllowedError(reason)` when a rule is violated.

## Demo state machine

```
Stopped ──createCluster──► Creating (steps 0..5, 1 s each) ──► Ready
Ready ──destroyCluster (no Pending/Running runs)──► Destroying (steps 0..2, 1 s each) ──► Stopped (+ session row)
Ready ──auto-destroy at autoDestroyAt (4 h)──► Destroying ──► Stopped (session ended by auto-destroy)
```

- Lock: `held: true` with an owner while Creating or Destroying, free otherwise.
- Create step to stack mapping: step 0 sets VPC and NAT Gateway Running, step 1 the endpoints, step 2 EKS control plane and node group, step 3 Argo, step 4 Prometheus and Grafana, step 5 readiness (no stack change). Destroy step 1 sets the whole stack Absent.
- `runAgents` adds one Running run per agent. Each finishes after 3 s, 4 s and 5 s with tokens, cost, report and log filled in.
- Timing is injectable (`stepMs`, `runDurationsMs`, `autoDestroyMs`, `now`) so tests use fake timers.

## Consistency of demo numbers

Runs and sessions are the single source of truth. `CostSummary`, the by-agent bars, the by-model table, the daily chart, agent stats, KPI cards and observability counters are all computed from them.

- Seed: 24 finished runs (22 succeeded, 2 failed) across 4 past sessions, all dated relative to "now" so the 14-day chart stays populated. Runs only occur inside a session window.
- Model cost = sum of `calculatedCostUsd` over Succeeded and Failed runs. Infrastructure cost = sum of session `estimatedCostUsd`, where each session costs `durationMin / 60 × $0.165/h`, rounded to cents.
- The actual AWS bill is a fixed seed value dated yesterday, so it excludes today's simulated activity ("1 day behind").
- This changes some figures shown in the reference mock-ups (for example by-agent costs), because the mock-ups' per-agent, per-model and per-day numbers cannot all be true at once.

## Pages and components

Small typed components. Shared UI: `Card`, `PageHeader`, `KpiCard`, `StatusBadge`, `ProgressBar`, `ActionButton`, `ActionBar`, `DataState`, `ScrollTable`. `ActionButton` uses `aria-disabled` rather than `disabled`, so the button stays focusable, shows a `title`, and links to helper text by `aria-describedby`.

Charts use Recharts with colours passed as CSS variables from the Tailwind theme (`var(--color-accent)`), so hex values live only in the theme.

## Accessibility

Landmarks (`nav`, `main`), skip link, `aria-current` on the active nav link, `aria-pressed` on filter buttons, progress bars with `role="progressbar"`, status shown as text as well as colour, global `:focus-visible` outline.

## Testing

- `DemoAdapter`: create and destroy rules, lock held and released, step progression, no destroy while runs are active, runs finish, session row added, auto-destroy.
- Cost: by-agent, by-model, daily model and daily infra sums equal the totals, and totals equal the run and session sums.
- One render test per page, using a demo adapter with injected timings.
- Live adapter methods reject with "Live Mode not connected yet".
