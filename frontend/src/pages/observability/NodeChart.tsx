import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Card } from '../../components/ui/Card'
import { ChartLegend } from '../../components/ui/ChartLegend'
import { AXIS_TICK, CHART_COLORS, TOOLTIP_STYLE } from '../../components/ui/chartTheme'
import type { NodePoint } from '../../types'
import { formatPercent } from '../../utils/format'

const LEGEND = [
  { label: 'CPU', swatchClass: 'bg-accent' },
  { label: 'Memory', swatchClass: 'bg-infra' },
] as const

export function NodeChart({ series, title }: { series: NodePoint[]; title: string }) {
  const data = series.map((point) => ({ time: point.label, CPU: point.cpuPct, Memory: point.memoryPct }))
  const peakCpu = Math.max(...series.map((point) => point.cpuPct), 0)
  const peakMemory = Math.max(...series.map((point) => point.memoryPct), 0)

  return (
    <Card title={title} action={<ChartLegend items={LEGEND} />}>
      <div
        role="img"
        aria-label={`Bar chart of node CPU and memory. Peak CPU ${formatPercent(peakCpu)}, peak memory ${formatPercent(peakMemory)}.`}
      >
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barGap={2}>
            <CartesianGrid vertical={false} stroke={CHART_COLORS.line} strokeDasharray="3 3" />
            <XAxis
              dataKey="time"
              tick={AXIS_TICK}
              tickLine={false}
              axisLine={{ stroke: CHART_COLORS.line }}
              interval={Math.max(1, Math.floor(series.length / 4))}
            />
            <YAxis
              tick={AXIS_TICK}
              tickLine={false}
              axisLine={false}
              width={44}
              domain={[0, 100]}
              ticks={[0, 50, 100]}
              tickFormatter={(value: number) => `${value}%`}
            />
            <Tooltip {...TOOLTIP_STYLE} formatter={(value) => formatPercent(Number(value))} />
            <Bar dataKey="CPU" fill={CHART_COLORS.accent} maxBarSize={14} radius={[2, 2, 0, 0]} />
            <Bar dataKey="Memory" fill={CHART_COLORS.infra} maxBarSize={14} radius={[2, 2, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}
