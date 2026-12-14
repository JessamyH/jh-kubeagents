import { useId } from 'react'

/**
 * Soft wave band behind the page header. Colours come from the --wave-back / --wave-front tokens,
 * so it adapts to both themes. Purely decorative.
 */
export function PageWave() {
  // useId output can contain characters that break url(#...) references, so keep only safe ones.
  const id = useId().replace(/[^\w-]/g, '')
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 1200 160"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-36 w-full"
    >
      <defs>
        <linearGradient id={`${id}-back`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" style={{ stopColor: 'var(--wave-back)', stopOpacity: 0.15 }} />
          <stop offset="55%" style={{ stopColor: 'var(--wave-back)', stopOpacity: 1 }} />
          <stop offset="100%" style={{ stopColor: 'var(--wave-back)', stopOpacity: 0.6 }} />
        </linearGradient>
        <linearGradient id={`${id}-front`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" style={{ stopColor: 'var(--wave-front)', stopOpacity: 0 }} />
          <stop offset="70%" style={{ stopColor: 'var(--wave-front)', stopOpacity: 1 }} />
          <stop offset="100%" style={{ stopColor: 'var(--wave-front)', stopOpacity: 0.8 }} />
        </linearGradient>
      </defs>
      <path fill={`url(#${id}-back)`} d="M0 0H1200V70C1080 110 960 40 820 62C680 84 600 128 440 104C300 83 180 40 0 72Z" />
      <path fill={`url(#${id}-front)`} d="M0 0H1200V44C1100 80 990 22 860 40C730 58 650 96 500 80C360 66 220 24 0 50Z" />
    </svg>
  )
}
