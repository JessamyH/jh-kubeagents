import type { DataAdapter } from '../../adapters/DataAdapter'
import { Card } from '../../components/ui/Card'
import { DataState } from '../../components/ui/DataState'
import { KpiCard } from '../../components/ui/KpiCard'
import { BillIcon, BudgetIcon, InfraIcon, ModelCostIcon } from '../../components/ui/icons'
import { PageHeader } from '../../components/ui/PageHeader'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { ScrollRegion, TD, TH } from '../../components/ui/ScrollRegion'
import { AUTO_DESTROY_LIMIT_HOURS } from '../../domain/steps'
import { useAdapterQuery } from '../../hooks/useAdapterQuery'
import type { ClusterSession, CostSummary } from '../../types'
import { formatDay, formatTokensShort, formatUsd, roundTo } from '../../utils/format'
import { DailyCostChart } from './DailyCostChart'

interface CostData {
  cost: CostSummary
  sessions: ClusterSession[]
}

async function fetchCost(adapter: DataAdapter): Promise<CostData> {
  const [cost, sessions] = await Promise.all([adapter.getCostSummary(), adapter.getSessions()])
  return { cost, sessions }
}

const SUBTITLE = 'Last 14 days · USD. Three different numbers, kept separate on purpose.'
const BUDGET_ALERT_PCT = 80

function UsageCost({ data }: { data: CostData }) {
  const { cost, sessions } = data
  const sessionHours = roundTo(sessions.reduce((total, session) => total + session.durationMin, 0) / 60, 1)
  const budgetUsedPct = cost.budgetUsd > 0 ? (cost.actualBillUsd / cost.budgetUsd) * 100 : 0

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Calculated model cost"
          icon={<ModelCostIcon />}
          tone="model"
          value={<span className="font-mono">{formatUsd(cost.calculatedModelUsd)}</span>}
          hint="Bedrock tokens × versioned price table"
        />
        <KpiCard
          label="Estimated infrastructure"
          icon={<InfraIcon />}
          tone="infra"
          value={<span className="font-mono">{formatUsd(cost.estimatedInfraUsd)}</span>}
          hint={`${sessions.length} cluster sessions · ${sessionHours} hours × rates`}
        />
        <KpiCard
          label="Actual AWS bill"
          icon={<BillIcon />}
          highlight
          value={<span className="font-mono">{formatUsd(cost.actualBillUsd)}</span>}
          hint={`Cost Explorer · tag project=jh-kubeagents · 1 day behind (to ${formatDay(new Date(cost.billAsOf))})`}
        />
        <KpiCard
          label="Monthly AWS budget"
          icon={<BudgetIcon />}
          tone={budgetUsedPct >= BUDGET_ALERT_PCT ? 'warning' : 'success'}
          value={
            <span className="font-mono">
              {formatUsd(cost.actualBillUsd)}
              <span className="text-base font-medium text-muted"> / ${cost.budgetUsd}</span>
            </span>
          }
          hint={`Alert at ${BUDGET_ALERT_PCT}%. Auto-destroy after ${AUTO_DESTROY_LIMIT_HOURS}\u00a0h keeps the cluster from running on.`}
        >
          <ProgressBar
            value={cost.actualBillUsd}
            max={cost.budgetUsd}
            label="Actual AWS bill against monthly budget"
            tone={budgetUsedPct >= BUDGET_ALERT_PCT ? 'warning' : 'success'}
          />
        </KpiCard>
      </div>

      <div className="mt-4 grid grid-cols-12 gap-4">
        <div className="col-span-12 xl:col-span-6">
          <DailyCostChart daily={cost.daily} />
        </div>
        <Card title="Usage by model" stretch className="col-span-12 xl:col-span-6">
          <ScrollRegion label="Usage by model">
            <table className="w-full min-w-[360px]">
              <thead>
                <tr className="border-b border-line">
                  <th className={TH}>Model</th>
                  <th className={`${TH} text-right`}>Runs</th>
                  <th className={`${TH} text-right`}>Tokens in / out</th>
                  <th className={`${TH} text-right`}>Cost</th>
                </tr>
              </thead>
              <tbody>
                {cost.byModel.map((row) => (
                  <tr key={row.model} className="border-b border-line last:border-0">
                    <td className={`${TD} font-medium`}>{row.model}</td>
                    <td className={`${TD} text-right font-mono`}>{row.runs}</td>
                    <td className={`${TD} text-right font-mono`}>
                      {formatTokensShort(row.tokensIn)} / {formatTokensShort(row.tokensOut)}
                    </td>
                    <td className={`${TD} text-right font-mono`}>{formatUsd(row.costUsd)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ScrollRegion>
          <p className="mt-auto pt-4 text-xs text-muted">
            Price table {cost.priceTableVersion} uses example rates. Check current Bedrock pricing for your region before
            Live Mode.
          </p>
        </Card>
      </div>
    </>
  )
}

export function UsageCostPage() {
  const query = useAdapterQuery(fetchCost)
  return (
    <>
      <PageHeader title="Usage & Cost" subtitle={SUBTITLE} />
      <DataState query={query}>{(data) => <UsageCost data={data} />}</DataState>
    </>
  )
}
