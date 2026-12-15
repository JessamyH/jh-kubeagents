# JH KubeAgents run record schema

This document describes the data models shared by the frontend, the planned API and the planned stores. The TypeScript types in [`frontend/src/types/`](../frontend/src/types/) are the source of truth. Update this file whenever they change.

Today only Demo Mode exists, so every record lives in memory in the browser. The "Live Mode storage" sections describe where each record will be kept once the backend is built. Fields that the planned stores need but the types do not have yet are listed under [Gaps to add](#gaps-to-add).

Examples follow the [Rules](#rules) at the end of this document (ULID-based IDs, UTC timestamps, 4-decimal USD), so they differ slightly from the short IDs and rounding that Demo Mode shows today.

- [Agent](#agent)
- [Run](#run)
- [Model call usage](#model-call-usage)
- [InfraState](#infrastate)
- [ClusterSession](#clustersession)
- [CostSummary](#costsummary)
- [Rules](#rules)
- [Gaps to add](#gaps-to-add)

---

## Agent

An agent definition: what it does, which model and tools it uses, and the limits every run must stay within.

Type: `Agent` in [`agent.ts`](../frontend/src/types/agent.ts).

| Field | Type | Required | Description | Example |
| --- | --- | --- | --- | --- |
| `agentId` | `string` | yes | Stable slug. Matches `name` in `agent.yaml` and the folder name. Used as the Prometheus `agent` label. | `tech-briefing` |
| `name` | `string` | yes | Display name. | `Tech Briefing` |
| `version` | `string` | yes | Semantic version of the agent config and image. | `0.1.0` |
| `description` | `string` | yes | One or two sentences on what the agent produces. | `Finds the week's most relevant AWS, Kubernetes and CNCF updates…` |
| `model` | `string` | yes | Model display name. | `Claude Sonnet` |
| `image` | `string` | yes | Container image and tag the run uses. | `tech-briefing:0.1.0` |
| `tools` | `string[]` | yes | Tools the agent may call. | `["fetch_rss", "fetch_article"]` |
| `limits.maxModelCalls` | `number` | yes | Maximum Bedrock calls per run. | `10` |
| `limits.maxOutputTokensPerCall` | `number` | yes | Maximum output tokens per Bedrock call. | `4096` |
| `limits.timeoutSec` | `number` | yes | Run timeout in seconds. | `300` |
| `limits.budgetUsd` | `number` | yes | Maximum calculated model cost per run, in USD. Copied onto each run as `budgetUsd`. | `0.1000` |
| `status` | `'Active' \| 'Disabled'` | yes | Whether **Run agents** starts this agent. | `Active` |

### Live Mode storage

Config, not a database: `agents/<agentId>/agent.yaml`, versioned in git and read by the API. YAML keys are snake_case versions of the field names (for example `limits.max_model_calls`). The `agent.yaml` preview on the Agents page shows the current format.

### Status values

| From | To | When |
| --- | --- | --- |
| `Active` | `Disabled` | The agent is switched off in `agent.yaml`. |
| `Disabled` | `Active` | The agent is switched back on in `agent.yaml`. |

**Run agents** skips disabled agents.

---

## Run

One execution of one agent: its usage, cost against budget, report and log.

Type: `Run` in [`run.ts`](../frontend/src/types/run.ts).

| Field | Type | Required | Description | Example |
| --- | --- | --- | --- | --- |
| `runId` | `string` | yes | Unique run ID. | `run-01JF9T6M8Q3XK2V7B4N5C0D1E2` |
| `agentId` | `string` | yes | The agent that ran. | `tech-briefing` |
| `agentVersion` | `string` | yes | Agent version at run time. | `0.1.0` |
| `model` | `string` | yes | Model display name used for the run. | `Claude Sonnet` |
| `status` | `RunStatus` | yes | See [status values](#status-values-1). | `Succeeded` |
| `startedAt` | `string` | yes | When the run started. | `2026-12-13T08:48:05Z` |
| `endedAt` | `string` | no | When the run reached a final status. | `2026-12-13T08:50:46Z` |
| `durationSec` | `number` | no | `endedAt` minus `startedAt`, in seconds. Set once the run ends. | `161` |
| `tokensIn` | `number` | yes | Input tokens, summed over all model calls. `0` until the first call. | `18280` |
| `tokensOut` | `number` | yes | Output tokens, summed over all model calls. | `1750` |
| `modelCalls` | `number` | yes | Number of Bedrock calls made. Never above `limits.maxModelCalls`. | `4` |
| `calculatedCostUsd` | `number` | yes | Tokens × price table, summed over all model calls. | `0.0810` |
| `budgetUsd` | `number` | yes | The agent's `limits.budgetUsd` when the run started. | `0.1000` |
| `reportTitle` | `string` | no | Title of `report.md`. Set when a report was written. | `AWS & Kubernetes: the week in review` |
| `reportPreview` | `string` | no | First lines of the report, newline-separated. | `1. EKS adds a new managed add-on version…` |
| `log` | `string[]` | yes | Execution log lines. | `["pod/tech-briefing-… started on ip-10-0-12-44", …]` |
| `error` | `string` | no | Failure message. Set when `status` is `Failed`. | `Run exceeded the 300 s timeout.` |

### Live Mode storage

- **DynamoDB**, one item per run, `pk = RUN#<runId>`. The item holds every field above except `log`.
- **S3**, under `runs/<runId>/`:
  - `report.md`: the full report. `reportTitle` and `reportPreview` are copied from it into the DynamoDB item.
  - `usage.json`: usage detail for the run.
  - `execution.log`: the full log. The API reads `log` from this file.

### Status values

`Pending`, `Running`, `Succeeded`, `Failed`, `Cancelled`. `Pending` and `Running` are active. The other three are final and never change.

| From | To | When |
| --- | --- | --- |
| (new) | `Pending` | **Run agents** creates the run. |
| `Pending` | `Running` | The agent's pod starts. |
| `Running` | `Succeeded` | The run finished and wrote its report. |
| `Running` | `Failed` | The run errored, timed out or hit a limit. `error` is set. |
| `Pending` or `Running` | `Cancelled` | Auto-destroy reached the 4-hour limit while the run was active. |

Demo Mode creates runs directly as `Running`. **Destroy cluster** is refused while any run is `Pending` or `Running`, so only auto-destroy cancels runs.

---

## Model call usage

One Bedrock call made during a run. These items are the raw records that run totals and cost figures are summed from.

Type: none yet (see [Gaps to add](#gaps-to-add)).

| Field | Type | Required | Description | Example |
| --- | --- | --- | --- | --- |
| `runId` | `string` | yes | The run that made the call. | `run-01JF9T6M8Q3XK2V7B4N5C0D1E2` |
| `model` | `string` | yes | Model used for the call. | `Claude Sonnet` |
| `tokensIn` | `number` | yes | Input tokens for this call. | `4570` |
| `tokensOut` | `number` | yes | Output tokens for this call. | `438` |
| `latencyMs` | `number` | yes | Time from request to full response, in milliseconds. | `6800` |
| `calculatedCostUsd` | `number` | yes | `tokensIn` and `tokensOut` × the price table rate for `model`. | `0.0203` |
| `timestamp` | `string` | yes | When the call completed. | `2026-12-13T08:49:12Z` |

### Live Mode storage

DynamoDB, one item per Bedrock call. The key is not decided yet. Storing the calls in the run's partition (`pk = RUN#<runId>`, `sk = CALL#<timestamp>`) would let one query return a run and all its calls.

For each run, `tokensIn`, `tokensOut`, `modelCalls` and `calculatedCostUsd` equal the sum (or count) of its call items.

### Status values

None. A call item is written once and never changes.

---

## InfraState

The current state of the on-demand cluster, including the operation lock that stops create, run and destroy from overlapping.

Type: `InfraState` in [`infra.ts`](../frontend/src/types/infra.ts).

| Field | Type | Required | Description | Example |
| --- | --- | --- | --- | --- |
| `status` | `ClusterStatus` | yes | See [status values](#status-values-3). | `Ready` |
| `currentStep` | `number` | yes | Index into the create steps (6) or destroy steps (3), depending on `operation`. `6` when `Ready`, `0` when `Stopped`. | `2` |
| `operation` | `'create' \| 'destroy' \| null` | yes | Which step list `currentStep` refers to. `null` unless `Creating` or `Destroying`. | `create` |
| `lock.held` | `boolean` | yes | `true` exactly while `Creating` or `Destroying`. | `true` |
| `lock.owner` | `string` | no | Operation holding the lock: `create-cluster`, `destroy-cluster` or `auto-destroy`. | `create-cluster` |
| `lock.expiresAt` | `string` | no | When the lock expires if not released (30 minutes after it was taken). | `2026-12-14T09:35:00Z` |
| `autoDestroyAt` | `string` | no | When auto-destroy starts. Set when the cluster becomes `Ready`, 4 hours later. | `2026-12-14T13:06:00Z` |
| `session.startedAt` | `string` | no | Start of the current cluster session. Present from `Creating` to the end of `Destroying`. | `2026-12-14T09:05:00Z` |
| `session.hourlyRateUsd` | `number` | no | Rate used for the live "session cost so far" estimate. | `0.1650` |
| `lastError` | `string` | no | Error message when `status` is `Error`. | `EKS node group failed to become ready.` |
| `stack` | `StackItem[]` | yes | Runtime resources, one item each. | see below |

`StackItem`:

| Field | Type | Required | Description | Example |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes | Stable resource ID. | `nat` |
| `name` | `string` | yes | Display name. | `NAT Gateway` |
| `detail` | `string` | yes | Short detail. | `single AZ` |
| `status` | `'Running' \| 'Absent'` | yes | Whether the resource exists. | `Running` |

### Live Mode storage

A single DynamoDB item, including the lock (`owner`, `expiresAt`). Every change is a conditional write, so two operations cannot take the lock at the same time.

### Status values

`Stopped`, `Creating`, `Ready`, `Destroying`, `Error`.

| From | To | When |
| --- | --- | --- |
| `Stopped` | `Creating` | **Create cluster**. The lock is taken (`create-cluster`). |
| `Creating` | `Ready` | All 6 create steps finished. The lock is released and `autoDestroyAt` is set. |
| `Ready` | `Destroying` | **Destroy cluster** with no `Pending` or `Running` runs (lock owner `destroy-cluster`), or `autoDestroyAt` reached (lock owner `auto-destroy`). |
| `Destroying` | `Stopped` | All 3 destroy steps finished. The lock is released and a [ClusterSession](#clustersession) is written. |
| `Creating` or `Destroying` | `Error` | A step failed. `lastError` is set. The type allows this, but Demo Mode never enters it. |

While `Creating` or `Destroying`, every other action is refused. Agents can run only when `Ready`. The way out of `Error` is not defined yet (see [Gaps to add](#gaps-to-add)).

Stack items go `Absent` → `Running` as their create step finishes, and all return to `Absent` at the `terraform destroy` step.

---

## ClusterSession

One past cluster session, from create to destroy: how long it ran, who ended it, whether teardown was clean, and its estimated cost.

Type: `ClusterSession` in [`infra.ts`](../frontend/src/types/infra.ts).

| Field | Type | Required | Description | Example |
| --- | --- | --- | --- | --- |
| `sessionId` | `string` | yes | Unique session ID. | `ses-01JF9SZ4R7W2H8P3G6K1M0A9B5` |
| `startedAt` | `string` | yes | When **Create cluster** started. | `2026-12-13T08:20:00Z` |
| `durationMin` | `number` | yes | Minutes from start to the end of destroy, rounded, at least 1. | `58` |
| `endedBy` | `'user' \| 'auto-destroy'` | yes | Who ended it. Shown as "You" or "Auto-destroy". | `user` |
| `teardownCheck` | `'passed' \| 'failed'` | yes | Whether the final check found no billable resources left. | `passed` |
| `estimatedCostUsd` | `number` | yes | `durationMin / 60 × hourlyRateUsd`. | `0.1595` |

### Live Mode storage

- **DynamoDB**, one item per session.
- **S3**, under `infrastructure/<sessionId>/`:
  - `lifecycle.json`: the create and destroy step timeline.
  - `metrics-summary.json`: the metrics saved at the end of the session, shown on Observability when the cluster is stopped.

### Status values

A session is written once, when `Destroying` becomes `Stopped`, and never changes. `endedBy` is `user` or `auto-destroy`. `teardownCheck` is `passed` or `failed`.

---

## CostSummary

Cost over the last 14 days, kept as three separate figures (calculated model cost, estimated infrastructure cost and the actual AWS bill), with breakdowns by day, model and agent.

Type: `CostSummary` in [`cost.ts`](../frontend/src/types/cost.ts).

| Field | Type | Required | Description | Example |
| --- | --- | --- | --- | --- |
| `calculatedModelUsd` | `number` | yes | Sum of `calculatedCostUsd` over `Succeeded` and `Failed` runs in the window. | `0.8600` |
| `estimatedInfraUsd` | `number` | yes | Sum of `estimatedCostUsd` over sessions in the window. | `1.0500` |
| `actualBillUsd` | `number` | yes | AWS bill for the project, from Cost Explorer. | `2.0400` |
| `billAsOf` | `string` | yes | When `actualBillUsd` is current to (one day behind). | `2026-12-13T23:59:59Z` |
| `budgetUsd` | `number` | yes | Monthly AWS budget. | `20.0000` |
| `daily` | `DailyCost[]` | yes | 14 entries, oldest first, ending today. | see below |
| `byModel` | `ByModelUsage[]` | yes | Usage per model, highest cost first. | see below |
| `byAgent` | `ByAgentCost[]` | yes | Model cost per agent, highest first. | see below |
| `priceTableVersion` | `string` | yes | Version of the price table used for model cost. | `v1` |

`DailyCost`:

| Field | Type | Required | Description | Example |
| --- | --- | --- | --- | --- |
| `date` | `string` | yes | Calendar date, `YYYY-MM-DD`. | `2026-12-13` |
| `modelUsd` | `number` | yes | Model cost of runs started that day. | `0.3050` |
| `infraUsd` | `number` | yes | Estimated cost of sessions started that day. | `0.1600` |

`ByModelUsage`:

| Field | Type | Required | Description | Example |
| --- | --- | --- | --- | --- |
| `model` | `string` | yes | Model display name. | `Claude Sonnet` |
| `runs` | `number` | yes | Runs that used it. | `9` |
| `tokensIn` | `number` | yes | Input tokens. | `158000` |
| `tokensOut` | `number` | yes | Output tokens. | `15100` |
| `costUsd` | `number` | yes | Calculated cost. | `0.7000` |

`ByAgentCost`:

| Field | Type | Required | Description | Example |
| --- | --- | --- | --- | --- |
| `agentId` | `string` | yes | Agent slug. | `tech-briefing` |
| `name` | `string` | yes | Agent display name. | `Tech Briefing` |
| `costUsd` | `number` | yes | Calculated model cost. | `0.7800` |

### Live Mode storage

Not stored. The API computes it on request from:

- run and model call items, for `calculatedModelUsd`, `byModel`, `byAgent` and `daily[].modelUsd`
- session items, for `estimatedInfraUsd` and `daily[].infraUsd`
- AWS Cost Explorer, for `actualBillUsd` and `billAsOf`
- AWS Budgets, for `budgetUsd`

The breakdowns must add up:
- the sums of `byAgent[].costUsd`, `byModel[].costUsd` and `daily[].modelUsd` each equal `calculatedModelUsd`
- the sum of `daily[].infraUsd` equals `estimatedInfraUsd`

### Status values

None.

---

## Rules

- **Cost amounts** are in USD with 4 decimal places, for example `0.0810`. Round only when storing, never before summing.
- **Timestamps** are ISO 8601 in UTC, for example `2026-12-13T08:48:05Z`.
- **IDs** are `run-<ulid>` for runs and `ses-<ulid>` for sessions, for example `run-01JF9T6M8Q3XK2V7B4N5C0D1E2`. A ULID sorts by creation time.
- **Prometheus labels** use only `agent`, `model` and `status`, never `runId`. A label per run would create a new time series for every run.

---

## Gaps to add

These are needed by the planned stores but not yet in the TypeScript types. They are listed here only. No code has been changed.

### Missing fields

| Model | Missing | Why it is needed |
| --- | --- | --- |
| Model call usage | A `ModelCall` type with `runId`, `model`, `tokensIn`, `tokensOut`, `latencyMs`, `calculatedCostUsd`, `timestamp` | There is no type for the per-call DynamoDB items. |
| `Run` | `sessionId` | Links a run to its cluster session and to `infrastructure/<sessionId>/`. Demo Mode currently matches runs to sessions by time window. |
| `InfraState` | `session.sessionId` | The current session needs its ID before it ends, to stamp runs and write `infrastructure/<sessionId>/lifecycle.json`. |
| `Run` | `priceTableVersion` | Shows which rates produced a stored `calculatedCostUsd`. Today only `CostSummary` has it. |
| `Agent`, `Run`, model call usage, `ByModelUsage` | `modelId` (the Bedrock model ID) | `model` is a display name (`Claude Sonnet`). Bedrock calls and price lookups need the real model ID, and the Prometheus `model` label needs a stable value. |
| `ClusterSession` | `endedAt`, `hourlyRateUsd` | Keeps the exact end time and the rate behind `estimatedCostUsd`, so the estimate can be recalculated if rates change. |
| `InfraState` | `updatedAt` (or a version number) | Lets conditional writes on the single item detect a stale read. |
| `Run` | `createdAt`, with `startedAt` optional | `startedAt` is required, but a `Pending` run has not started yet. |

### Type changes to decide

- **`Run.log`** is a required inline array, but in Live Mode it lives in `execution.log` in S3. It should be optional, or fetched separately, so listing runs does not read every log.
- **`ClusterSession.endedBy`** has no value for a session that ends in `Error`.
- **Leaving `Error`.** No `InfraState` transition leaves `Error`, and the UI refuses **Create cluster** while in it. Decide whether the way out is a cleanup destroy (`Error` → `Destroying`) or a manual reset.
- **Cancelled runs** are left out of cost figures, but a run cancelled in Live Mode may already have made Bedrock calls. Decide whether their partial usage counts.

### Where Demo Mode differs from the rules

- **IDs:** Demo Mode uses short sequential IDs (`run-0c3f`, `ses-014`), not ULIDs.
- **Rounding:** Demo Mode rounds costs to 3 decimal places (and shows 2 or 3 in the UI), not 4.
- **Time zones:** `DailyCost.date` and the Observability chart labels use the browser's local time. Decide whether Live Mode groups days in UTC or in a fixed display time zone.
