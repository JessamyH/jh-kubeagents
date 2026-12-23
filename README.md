# JH KubeAgents

**Build. Run. Observe. Optimise.**

JH KubeAgents is a dashboard for running independent AI agents on an on-demand Amazon EKS cluster. The idea: the runtime infrastructure exists only while you work, so you create a cluster, run your agents, read their reports, and destroy the cluster again, while keeping a clear view of what every run and every cluster hour cost.

> **Project status: frontend preview.** This repository currently contains the **frontend only**, running in **Demo Mode** with realistic simulated data. No AWS infrastructure, Kubernetes resources, agents or backend API exist yet. Nothing in this release creates, changes or bills any cloud resource.

| Light | Dark |
| --- | --- |
| ![Overview, Light theme](docs/screenshots/overview-light.png) | ![Overview, Dark theme](docs/screenshots/overview-dark.png) |
| ![Usage and Cost, Light theme](docs/screenshots/cost-light.png) | ![Usage and Cost, Dark theme](docs/screenshots/cost-dark.png) |

## Why

Running AI agents on Kubernetes usually means a cluster that stays up (and keeps billing) long after the work is done, and costs spread across model usage and infrastructure that are hard to see together. JH KubeAgents aims to make the cluster short-lived and the costs visible: model cost, estimated infrastructure cost and the actual AWS bill are shown side by side, kept separate on purpose.

V1 is planned around three agents that run in parallel: **Tech Briefing** (weekly AWS, Kubernetes and CNCF updates), **Film agent** (weekly film picks) and **Events agent** (upcoming Sydney events).

## What works today

Everything below is implemented in the frontend and runs on simulated data in your browser.

| Page | What you can do |
| --- | --- |
| **Overview** | Cluster status, runs, calculated model cost and estimated infrastructure cost at a glance; recent runs, AI cost by agent, latest report. |
| **Agents** | Each agent's version, model, tools, per-run limits (model calls, output tokens, timeout, budget) and run statistics, plus its `agent.yaml`. |
| **Run History** | Filter runs by status and inspect one: model calls, tokens, cost against budget, report preview, failure message and execution log. |
| **Usage & Cost** | Model cost, estimated infrastructure and the (simulated) AWS bill kept apart, monthly budget, a 14-day stacked cost chart and usage by model. |
| **Infrastructure** | Simulated cluster lifecycle with step-by-step create and destroy progress, operation lock, 4-hour auto-destroy timer, runtime stack and session history. |
| **Observability** | Infrastructure, agent and AI metric groups, each labelled with the Prometheus metric it is planned to come from, and a node CPU and memory chart. |

Across the app:

- **Demo Mode simulation** that follows the planned rules: create only when stopped, run only when ready, no destroy while runs are active, and other actions blocked while the operation lock is held. Disabled buttons always explain why.
- **Consistent numbers.** Every figure is derived from the same simulated runs and sessions, so costs by agent, by model and by day always add up to the totals.
- **Light and Dark themes** in a soft lavender palette with a subtle Halloween touch, saved between visits.
- **Responsive and accessible:** works down to phone widths without horizontal scrolling, keyboard navigable with visible focus, text contrast of at least 4.5:1 in both themes.

## Demo Mode and Live Mode

The sidebar switches between two data sources behind one typed interface (`DataAdapter`):

- **Demo Mode** (default, implemented): an in-memory adapter with simulated timers. It makes **no network requests** and contains **no AWS SDK, credentials or API calls**.
- **Live Mode** (planned): today a typed stub. Every method rejects with "Live Mode not connected yet", and the pages say so. It will connect to the backend API once that exists.

Prices in Demo Mode are example rates, not current Amazon Bedrock pricing.

## Technology

| Area | Used in this release |
| --- | --- |
| Frontend | React 19, TypeScript (strict), Vite, React Router |
| Styling | Tailwind CSS v4 with centralised CSS-variable theme tokens |
| Charts | Recharts |
| Quality | Vitest, React Testing Library, ESLint |

Planned for later releases: Terraform, Amazon EKS, Argo CD, Argo Workflows, Prometheus, Grafana, Amazon Bedrock, Amazon S3 and Amazon DynamoDB.

## Run it locally

Requirements: Node.js 22.12 or later (required by Vitest) and npm.

```bash
git clone https://github.com/JessamyH/jh-kubeagents.git
cd jh-kubeagents/frontend
npm install
npm run dev        # http://localhost:5173
```

Other commands, run from `frontend/`:

```bash
npm run test       # Vitest, single run
npm run lint       # ESLint
npm run build      # type-check and production build into dist/
npm run preview    # serve the production build
```

No environment variables or credentials are needed. To try the simulation, open **Infrastructure**, click **Create cluster**, then **Run agents**, then **Destroy cluster** once the runs finish.

More detail on the code structure and the adapters is in [`frontend/README.md`](frontend/README.md).

## Deploy

A push to `main` that changes `frontend/**` runs `.github/workflows/frontend-deploy.yml`: lint, test and build, then upload to S3 and invalidate CloudFront. It can also be started by hand from the Actions tab. The deploy signs in to AWS with OIDC, so no AWS keys are stored in GitHub.

Set these three **repository variables** (Settings > Secrets and variables > Actions > Variables). They are variables, not secrets.

| Variable | Value |
|---|---|
| `AWS_FRONTEND_DEPLOY_ROLE_ARN` | ARN of the `jh-kubeagents-frontend-deploy` role (`terraform output` in `infra/bootstrap`) |
| `FRONTEND_BUCKET` | Name of the frontend bucket (`terraform output` in `infra/platform`) |
| `CLOUDFRONT_DISTRIBUTION_ID` | CloudFront distribution ID (`terraform output` in `infra/platform`) |

The deploy job fails early with a clear message if one of them is missing.

## Roadmap

- [x] **Frontend preview:** all six pages, Demo Mode simulation, Light and Dark themes *(this release)*
- [ ] **Infrastructure as code:** Terraform for the VPC, endpoints and on-demand EKS cluster, with a remote state backend
- [ ] **Platform:** Argo CD and Argo Workflows for deploying and running agents; Prometheus and Grafana for metrics
- [ ] **Agents:** Tech Briefing, Film and Events agents as containerised Kubernetes Jobs using Amazon Bedrock, with per-run limits and budgets
- [ ] **Backend API:** cluster lifecycle, run history, reports in S3 and usage records in DynamoDB
- [ ] **Live Mode:** a `DataAdapter` implementation backed by the API
- [ ] **Cost reporting:** actual AWS bill from Cost Explorer alongside calculated and estimated costs

## Repository layout

```
frontend/   React dashboard (this release)
docs/       Screenshots
```

Folders for infrastructure, Kubernetes manifests, agents and the API will be added as those parts are built.

## License

[MIT](LICENSE) © 2026 Jessamy Huang
