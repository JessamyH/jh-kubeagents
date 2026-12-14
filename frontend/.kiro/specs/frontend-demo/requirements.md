# Requirements: frontend-demo

## Introduction

JH KubeAgents is a dashboard for running three independent AI agents (Tech Briefing, Film agent, Events agent) on an on-demand EKS cluster. This feature is the frontend only, in Demo Mode, backed by in-memory mock data and simulated timers. There is no backend. Live Mode exists only as a typed stub.

## Scope and boundaries

- All work stays inside `frontend/`. Nothing is created or edited in `infra/`, `kubernetes/`, `agents/`, `api/`, `.github/workflows/`, or any Terraform, Helm or AWS file.
- No AWS SDK, no real API calls, no secrets, no committed `.env` values.
- Stack: Vite, React, TypeScript (strict), Tailwind CSS, React Router, Recharts, Vitest, React Testing Library. No other UI library and no global state library.

## Requirements

### R1. Visual identity
**User story:** As a user, I want a soft lavender interface in Light or Dark, so the dashboard feels elegant and calm in either.

1. Two themes, Light and Dark, share every component and layout. All colours and surface effects are CSS variables defined once in `src/index.css` (Light is the base; Dark overrides the same variables under `html[data-theme='dark']`). Components use token classes, not hex values.
2. Light: soft lavender canvas `#F4F0FD` with lavender washes, near-white cards `#FDFCFF`, border `#E3DAF7`, deep indigo text `#1F1A4A`, muted `#554D80`, links `#6D28D9`, violet primary buttons, gentle violet-tinted shadows.
3. Dark: rich indigo, never near-black: canvas `#1D1939` with a violet wash and faint moonlight, frosted sidebar, cards `#2A2450`, border `#423A74`, soft lavender text `#EFEBFC`, muted `#C1B9E2`, links `#D9D0FB`.
4. Headings use Space Grotesk, body text uses Inter, IDs, numbers and code use JetBrains Mono.
5. The purple ghost mascot appears next to "JH KubeAgents", with the tagline "Build. Run. Observe. Optimise.".
6. Decoration is restrained (about 85% professional, 15% Halloween) and lives only in the page header: a soft wave band and a small inline-SVG scene (haunted house with warm windows, ghost, moon, one bat, one pumpkin) placed in the free space between title and actions, hidden when there is no room. KPI cards, tables and charts carry no decoration. No emoji, no animation beyond the active-step pulse (which respects reduced motion).
6a. The logo is a minimalist ghost (rounded head, wavy bottom, two small white eyes) with a vertical gradient: `#C4A5FF` to `#8B5CF6` in Light, `#DDD0FF` to `#A78BFA` in Dark. No shadow or glow.
6b. Cost series use the same two colours in both themes: model cost `#8B5CF6` (brand violet) and infrastructure cost `#F2A365` (soft pumpkin), across charts, legends, KPI icon chips (15% tint) and cost breakdown bars.
7. Minimal line icons (24px grid, 1.7px stroke) on every sidebar nav item and every KPI card.
8. A Light / Dark switch sits above the Demo / Live switch. The choice is saved in `localStorage` and applied before first paint; the first visit follows the system setting.
9. In both themes, text contrast is at least 4.5:1 (including status pills on their tinted fill), icons and focus rings at least 3:1, and every interactive element shows a visible focus ring. Disabled buttons keep their behaviour (focusable, `aria-disabled`, reason as tooltip and helper text) and use a dedicated disabled colour.

### R1a. Layout
1. Every page uses a 12-column CSS grid with 16px gaps. Cards have 20px padding and 12px corner radius.
2. Overview: the four KPI cards are equal in width and height (a 4-column grid whose edges coincide with the 12-column grid). Recent runs spans 8 columns starting at the first KPI card's left edge; the right-hand panels span 4 columns ending at the last KPI card's right edge; both groups share top and bottom edges.
3. No page overflows horizontally at 390, 768, 1024, 1300 or 1440px. Wide tables scroll inside their own card.

### R2. Layout and navigation
1. A left sidebar holds the logo, navigation, and a Demo/Live mode switch at the bottom. The main content sits beside it.
2. On narrow screens the sidebar stacks above the content. Wide tables scroll horizontally inside their card.
3. In Demo Mode every page shows a "Demo Mode · simulated data" badge. The badge is absent in Live Mode.
4. Routes: `/`, `/agents`, `/runs`, `/cost`, `/infrastructure`, `/observability`.

### R3. Overview (`/`)
1. Four KPI cards: cluster status, runs, calculated model cost, estimated infrastructure cost.
2. A recent runs table, an AI cost by agent bar list, and a latest report card.
3. Buttons "Create cluster" and "Run agents", following the rules in R9.

### R4. Agents (`/agents`)
1. Three active agent cards showing version, model, tools, limits (max model calls, max output tokens per call, timeout, budget USD) and stats (runs, success rate, average duration, average cost).
2. An `agent.yaml` preview for the selected agent.
3. A "Run all agents" button, following the rules in R9.

### R5. Run History (`/runs`)
1. A status filter: All, Succeeded, Running, Failed.
2. A runs table and a detail panel for the selected run: model, model calls x of max, tokens in/out, calculated cost against budget bar, report preview, failure message when failed, and execution log.

### R6. Usage and Cost (`/cost`)
1. Three separate figures: calculated model cost, estimated infrastructure cost, and actual AWS bill marked "1 day behind".
2. Monthly budget progress.
3. A stacked daily cost chart (model and infrastructure) for the last 14 days.
4. A usage-by-model table.
5. A note stating that prices are example rates.

### R7. Infrastructure (`/infrastructure`)
1. Cluster status is one of Stopped, Creating, Ready, Destroying, Error. Buttons: Create cluster, Run agents, Destroy cluster.
2. Step-by-step progress for create (VPC + private subnets + NAT Gateway, S3 + DynamoDB endpoints, EKS + node group, Argo CD + Argo Workflows, Prometheus + Grafana, readiness checks) and for destroy (no active runs, terraform destroy, teardown check).
3. An auto-destroy timer with a 4 h limit and an operation lock status.
4. A runtime stack list where each item is Running or Absent.
5. Session history: ended by You or Auto-destroy, teardown check result, estimated cost.

### R8. Observability (`/observability`)
1. When the cluster is stopped, a banner says the page shows the last session summary.
2. Three metric groups (Infrastructure, Agent, AI). Each metric shows its Prometheus metric name.
3. A node CPU and memory chart.

### R9. Simulated behaviour (Demo Mode)
1. Create cluster is allowed only when Stopped. The status moves to Creating, advances one step about every 1 s, then becomes Ready.
2. Run agents is allowed only when Ready. It adds three Running runs, which finish as Succeeded after a few seconds.
3. Destroy cluster is allowed only when Ready and no run is Pending or Running. The status moves to Destroying, then Stopped, and a session row is added.
4. While Creating or Destroying the lock is held and the other buttons are disabled.
5. A disabled button explains why, through a tooltip and visible helper text, and stays keyboard-focusable.
6. The auto-destroy safety net ends a Ready cluster after 4 h and records the session as ended by Auto-destroy.

### R10. Data layer
1. `src/types/` defines Agent, Run, InfraState, ClusterSession and CostSummary exactly as the field lists given in the brief. Additions are limited to extra fields needed by the UI and are documented in the design.
2. A `DataAdapter` interface exposes getAgents, getRuns, getRun, getCostSummary, getInfraState, getSessions, getMetrics, createCluster, destroyCluster, runAgents.
3. `adapters/demo/` implements it with in-memory data and timers. All figures are derived from the same run and session records, so costs by agent, by model and by day add up to the totals.
4. `adapters/live/` implements it as a stub whose methods throw "Live Mode not connected yet".
5. The mode switch selects the adapter through a React context. Components never import mock data.

### R11. Accessibility
1. Interactive elements are real buttons and links, inputs have labels, and focus states are visible.
2. Text contrast is at least 4.5:1.
3. Icon-only buttons have `aria-label`.

### R12. Quality
1. Vitest tests cover the demo adapter state machine (create and destroy rules, lock, no destroy during runs), cost totals adding up, and one render test per page.
2. `npm run build`, `npm run test` and `npm run lint` pass.
3. `frontend/README.md` explains how to run the app and how the adapters work.
