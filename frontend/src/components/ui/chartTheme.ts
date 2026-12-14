/** Shared Recharts styling, expressed as theme variables so hex values stay in index.css. */
export const CHART_COLORS = {
  accent: 'var(--color-accent)',
  model: 'var(--color-model)',
  infra: 'var(--color-infra)',
  muted: 'var(--color-muted)',
  line: 'var(--color-line)',
  card: 'var(--color-card)',
  fg: 'var(--color-fg)',
} as const

export const TOOLTIP_STYLE = {
  contentStyle: {
    background: CHART_COLORS.card,
    border: `1px solid ${CHART_COLORS.line}`,
    borderRadius: 8,
    color: CHART_COLORS.fg,
    fontSize: 12,
  },
  itemStyle: { color: CHART_COLORS.fg },
  labelStyle: { color: CHART_COLORS.muted },
  cursor: { fill: 'var(--color-nav-active)' },
} as const

export const AXIS_TICK = { fill: CHART_COLORS.muted, fontSize: 12 } as const
