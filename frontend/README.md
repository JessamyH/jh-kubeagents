# JH KubeAgents frontend

Dashboard for running three independent AI agents (Tech Briefing, Film agent, Events agent) on an on-demand EKS cluster. This is the frontend only. It runs in **Demo Mode** on simulated data. There is no backend yet.

Stack: Vite, React, TypeScript (strict), Tailwind CSS v4, React Router, Recharts, Vitest, React Testing Library. Requires Node.js 22.12 or later.

## Run it

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
npm run test       # Vitest, single run
npm run lint       # ESLint
npm run build      # type-check and production build into dist/
```

Fonts (Space Grotesk, Inter, JetBrains Mono) load from Google Fonts in `index.html`. Offline, the UI falls back to system fonts.

## Pages

| Route | Page |
| --- | --- |
| `/` | Overview |
| `/agents` | Agents |
| `/runs` | Run History |
| `/cost` | Usage & Cost |
| `/infrastructure` | Infrastructure |
| `/observability` | Observability |

## Try the simulation

1. Open `/infrastructure` and click **Create cluster**. It moves Stopped, Creating (one step per second), Ready.
2. Click **Run agents**. Three Running runs appear and finish as Succeeded after 3 to 5 seconds.
3. Click **Destroy cluster**. It is blocked while runs are active. Once allowed it moves Destroying, Stopped, and adds a session row.

While Creating or Destroying the operation lock is held and the other buttons are disabled. A disabled button stays focusable, shows a tooltip, and its reason is printed under the buttons.

## How the adapters work

Components never import mock data. They call the active `DataAdapter` through React context.

```
pages ──► useAdapterQuery / useClusterActions ──► AdapterContext ──► DataAdapter
                                                                       ├─ adapters/demo  (DemoAdapter)
                                                                       └─ adapters/live  (LiveAdapter, stub)
```

- `src/adapters/DataAdapter.ts` is the interface: `getAgents`, `getRuns`, `getRun`, `getCostSummary`, `getInfraState`, `getSessions`, `getMetrics`, `createCluster`, `destroyCluster`, `runAgents`, plus `subscribe` so pages refresh when the simulation changes state.
- `adapters/demo/` keeps everything in memory. `seed.ts` builds 24 past runs across 4 sessions, dated relative to today. Costs, by-agent bars, by-model table, the daily chart, agent stats and observability counters are all computed from those runs and sessions, so the figures always add up. Timers drive the create, destroy, run and auto-destroy (4 h) simulation. `new DemoAdapter({ stepMs, runDurationsMs, autoDestroyMs, now })` makes timing injectable for tests.
- `adapters/live/` is a typed stub. Every method rejects with `Live Mode not connected yet`, and pages show that message with a button back to Demo Mode.
- `src/domain/infraRules.ts` holds the create, run and destroy rules. The demo adapter enforces them and the UI uses the same functions to disable buttons and explain why.
- `AdapterProvider` holds the Demo/Live switch. Tests inject an adapter through its `demoAdapter` prop.

To connect a real backend later, implement `DataAdapter` in `adapters/live/` and nothing else needs to change.

## Theme

The app has a **Light** and a **Dark** theme, both built on a soft lavender and violet palette. The switch sits in the sidebar above the Demo / Live switch. The choice is saved in `localStorage` (`jh-kubeagents-theme`) and applied by a small script in `index.html` before first paint, so there is no flash; the first visit follows the system setting. The logic lives in `src/theme/`.

Both themes use the same components and layouts. `src/index.css` defines every colour and effect as a CSS variable: Light values in `@theme` and `:root`, Dark values under `html[data-theme='dark']`. Surface utilities apply the effects: `surface-card` and `surface-elevated` (sheen and shadow), `surface-primary` (primary buttons), `surface-selected` and `nav-selected` (selection), `surface-sidebar` (frosted sidebar) and `bar-accent` (progress fills).

Decoration lives only in the page header: the wave band (`src/components/layout/PageWave.tsx`) and a small Halloween scene (`HeaderScene.tsx`, inline SVG with `--scene-*` colour tokens). `PageHeader` places the scene in the free space between the title and the actions and hides it when there is not enough room, so it never covers content. The ghost logo (`GhostLogo.tsx`) uses `--ghost-top`, `--ghost-bottom` and `--ghost-eye`. Line icons are in `src/components/ui/icons.tsx`.

Cost colours are shared by both themes: `--color-model` (`#8B5CF6`) and `--color-infra` (`#F2A365`), used by the cost chart, legends, KPI icon chips and the AI-cost-by-agent bars. The Observability memory series also uses `--color-infra`.

Layout: every page uses a 12-column grid with 16px gaps, 20px card padding and 12px radii. `Card` takes a `stretch` prop when a card grows to match a taller neighbour, so its footer can sit at the bottom.

Colours and fonts are Tailwind theme tokens in `src/index.css` (`bg-canvas`, `bg-card`, `border-line`, `text-muted`, `text-accent`, `bg-primary`, `text-success`, `text-danger`, `text-infra`, and so on). Recharts reads them as CSS variables. Hex values appear only in that file.

## Notes on the demo numbers

- Prices are example rates (price table v1), not real Bedrock prices.
- Infrastructure is estimated at $0.165 per cluster hour.
- The "actual AWS bill" is a fixed seed value dated yesterday, to model the one-day Cost Explorer delay.

## Spec

The requirements, design and task list for this feature are in `.kiro/specs/frontend-demo/`.
