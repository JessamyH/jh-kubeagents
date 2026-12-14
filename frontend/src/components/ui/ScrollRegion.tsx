import type { ReactNode } from 'react'

interface ScrollRegionProps {
  label: string
  children: ReactNode
}

/** Horizontal scroll container for wide tables. Focusable so keyboard users can scroll it. */
export function ScrollRegion({ label, children }: ScrollRegionProps) {
  return (
    <div role="region" aria-label={label} tabIndex={0} className="overflow-x-auto">
      {children}
    </div>
  )
}

export const TH = 'whitespace-nowrap px-3 py-2 text-left text-xs font-medium text-muted'
export const TD = 'whitespace-nowrap px-3 py-2.5 text-sm text-fg'
