import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartLegend } from '../../components/ui/ChartLegend'
import { AXIS_TICK, CHART_COLORS, TOOLTIP_STYLE } from '../../components/ui/chartTheme'
import { Card } from '../../components/ui/Card'
import type { DailyCost } from '../../types'
import { dayOfMonth, formatUsd } from '../../utils/format'

const LEGEND = [
  { label: 'Model', swatchClass: 'bg-model' },
  { label: 'Infrastructure (est.)', swatchClass: 'bg-infra' },
] as const

export function DailyCostChart({ daily }: { daily: DailyCost[] }) {
  const data = daily.map((day) => ({
    day: dayOfMonth(day.date),
    Model: day.modelUsd,
    'Infrastructure (est.)': day.infraUsd,
  }))
  const total = daily.reduce((sum, day) => sum + day.modelUsd + day.infraUsd, 0)

  return (
    <Card title="Daily cost" action={<ChartLegend items={LEGEND} />} className="h-full">
      <div role="img" aria-label={`Stacked bar chart of daily model and infrastructure cost for the last 14 days. Total ${formatUsd(total)}.`}>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={CHART_COLORS.line} strokeDasharray="3 3" />
            <XAxis dataKey="day" tick={AXIS_TICK} tickLine={false} axisLine={{ stroke: CHART_COLORS.line }} />
            <YAxis
              tick={AXIS_TICK}
              tickLine={false}
              axisLine={false}
              width={48}
              tickFormatter={(value: number) => formatUsd(value)}
            />
            <Tooltip {...TOOLTIP_STYLE} formatter={(value) => formatUsd(Number(value), 3)} />
            <Bar dataKey="Model" stackId="cost" fill={CHART_COLORS.model} maxBarSize={28} />
            <Bar dataKey="Infrastructure (est.)" stackId="cost" fill={CHART_COLORS.infra} maxBarSize={28} radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}
