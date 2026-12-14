import type { ReactNode } from 'react'

/** Decorative line icons on a 24px grid, 1.7px stroke. They inherit colour from `currentColor`. */
function Icon({ children, className = 'size-[18px]' }: { children: ReactNode; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  )
}

interface IconProps {
  className?: string
}

// ── Navigation ──────────────────────────────────────────────────────────────

export function OverviewIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" />
    </Icon>
  )
}

export function AgentsIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M12 3.5l8 4.25-8 4.25-8-4.25z" />
      <path d="M4 12l8 4.25L20 12" />
      <path d="M4 16.25l8 4.25 8-4.25" />
    </Icon>
  )
}

export function HistoryIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </Icon>
  )
}

export function CostIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M4 20h16" />
      <path d="M7 16.5V11M12 16.5V6M17 16.5v-3.5" />
    </Icon>
  )
}

export function InfrastructureIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M12 3.5l7.5 4.25v8.5L12 20.5l-7.5-4.25v-8.5z" />
      <path d="M4.5 7.75L12 12l7.5-4.25M12 12v8.5" />
    </Icon>
  )
}

export function ObservabilityIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M3 12h4l2.5-6 5 12 2.5-6h4" />
    </Icon>
  )
}

// ── KPI cards ───────────────────────────────────────────────────────────────

export function ClusterIcon() {
  return (
    <Icon>
      <rect x="4" y="4" width="16" height="6" rx="1.5" />
      <rect x="4" y="14" width="16" height="6" rx="1.5" />
      <path d="M8 7h.01M8 17h.01" />
    </Icon>
  )
}

export function RunsIcon() {
  return (
    <Icon>
      <path d="M4 17l5-5 3.5 3.5L20 8" />
      <path d="M15 8h5v5" />
    </Icon>
  )
}

export function ModelCostIcon() {
  return (
    <Icon>
      <path d="M12 3.5l1.9 5 5 1.9-5 1.9-1.9 5-1.9-5-5-1.9 5-1.9z" />
      <path d="M18.5 16.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" />
    </Icon>
  )
}

export function InfraIcon() {
  return (
    <Icon>
      <path d="M7 18.5h10a4 4 0 0 0 .7-7.94A6 6 0 0 0 6.2 9.6 4.5 4.5 0 0 0 7 18.5z" />
    </Icon>
  )
}

export function BillIcon() {
  return (
    <Icon>
      <path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2z" />
      <path d="M9 8.5h6M9 12h6M9 15.5h3" />
    </Icon>
  )
}

export function BudgetIcon() {
  return (
    <Icon>
      <path d="M4 16a8 8 0 1 1 16 0" />
      <path d="M12 16l3.5-4.5" />
      <path d="M12 16h.01" />
    </Icon>
  )
}

// ── Controls and content ────────────────────────────────────────────────────

export function SunIcon() {
  return (
    <Icon className="size-4">
      <circle cx="12" cy="12" r="3.8" />
      <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4" />
    </Icon>
  )
}

export function MoonIcon() {
  return (
    <Icon className="size-4">
      <path d="M19.5 13.9A8 8 0 0 1 10.1 4.5a8 8 0 1 0 9.4 9.4z" />
    </Icon>
  )
}

export function ExternalIcon() {
  return (
    <Icon className="size-3.5">
      <path d="M14 4h6v6M20 4l-9 9" />
      <path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
    </Icon>
  )
}
