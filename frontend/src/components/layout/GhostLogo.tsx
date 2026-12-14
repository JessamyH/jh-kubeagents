import { useId } from 'react'

/** Ghost silhouette on a 24px grid: rounded head, straight sides, three-scallop wavy bottom. */
const GHOST_PATH =
  'M12 2.5c-4.2 0-7.5 3.3-7.5 7.6v9.6c0 .8.9 1.2 1.5.7l1.7-1.4 1.8 1.5c.5.4 1.1.4 1.6 0L12 19l1.9 1.5c.5.4 1.1.4 1.6 0l1.8-1.5 1.7 1.4c.6.5 1.5.1 1.5-.7v-9.6c0-4.3-3.3-7.6-7.5-7.6z'

/**
 * The JH KubeAgents logo: a minimalist ghost with two small white eyes.
 * The body is a vertical gradient from --ghost-top to --ghost-bottom (lavender to violet in Light,
 * lighter lavender in Dark). No shadow or glow.
 */
export function GhostLogo({ className = 'size-8' }: { className?: string }) {
  // useId output can contain characters that break url(#...) references, so keep only safe ones.
  const gradientId = `ghost-fill-${useId().replace(/[^\w-]/g, '')}`
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={className}>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" style={{ stopColor: 'var(--ghost-top)' }} />
          <stop offset="100%" style={{ stopColor: 'var(--ghost-bottom)' }} />
        </linearGradient>
      </defs>
      <path fill={`url(#${gradientId})`} d={GHOST_PATH} />
      <ellipse className="fill-(--ghost-eye)" cx="9.4" cy="10.4" rx="1.35" ry="1.75" />
      <ellipse className="fill-(--ghost-eye)" cx="14.6" cy="10.4" rx="1.35" ry="1.75" />
    </svg>
  )
}
