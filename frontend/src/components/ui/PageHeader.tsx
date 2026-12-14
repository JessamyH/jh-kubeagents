import type { ReactNode } from 'react'
import { useAdapter } from '../../context/useAdapter'
import { HeaderScene } from '../layout/HeaderScene'

interface PageHeaderProps {
  title: string
  subtitle: string
  actions?: ReactNode
}

export function DemoBadge() {
  const { mode } = useAdapter()
  if (mode !== 'demo') return null
  return (
    <span className="inline-flex items-center rounded-full border border-accent-edge surface-selected px-2.5 py-0.5 text-xs text-fg">
      Demo Mode · simulated data
    </span>
  )
}

export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-heading text-2xl font-semibold text-fg">{title}</h1>
          <DemoBadge />
        </div>
        <p className="mt-1 text-sm text-muted">{subtitle}</p>
      </div>
      {/* Decorative scene in the free space between title and actions. Hidden below lg, and hidden
          whenever the free space is narrower than the scene, so it never overlaps content. */}
      <div className="@container hidden min-w-0 flex-1 self-stretch lg:flex lg:items-end lg:justify-center">
        <HeaderScene className="-my-3 hidden h-[88px] w-auto max-w-full @min-[160px]:block" />
      </div>
      {actions && <div className="min-w-0 sm:ml-auto">{actions}</div>}
    </header>
  )
}
