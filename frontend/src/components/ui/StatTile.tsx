import type { ReactNode } from 'react'

interface StatTileProps {
  label: string
  value: ReactNode
  mono?: boolean
}

/** Small bordered tile with a label above a value. */
export function StatTile({ label, value, mono = false }: StatTileProps) {
  return (
    <div className="rounded-lg border border-line bg-inset px-3 py-2.5">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className={`mt-1 font-semibold text-fg ${mono ? 'font-mono text-lg' : 'font-heading text-base leading-7'}`}>{value}</dd>
    </div>
  )
}
