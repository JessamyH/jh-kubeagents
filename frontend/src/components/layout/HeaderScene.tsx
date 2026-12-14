import { useId } from 'react'

/**
 * Small Halloween scene for the page header: a haunted house with warm windows on a hill,
 * a floating ghost, the moon, one bat and a pumpkin. Inline SVG (about 2 KB), purely decorative.
 * Every colour is a --scene-* token, so it follows the Light and Dark themes.
 */
export function HeaderScene({ className = '' }: { className?: string }) {
  // useId output can contain characters that break url(#...) references, so keep only safe ones.
  const id = useId().replace(/[^\w-]/g, '')
  return (
    <svg viewBox="70 0 165 100" aria-hidden="true" focusable="false" className={className}>
      <defs>
        <linearGradient id={`${id}-hill`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" style={{ stopColor: 'var(--scene-hill)', stopOpacity: 0 }} />
          <stop offset="18%" style={{ stopColor: 'var(--scene-hill)', stopOpacity: 1 }} />
          <stop offset="82%" style={{ stopColor: 'var(--scene-hill)', stopOpacity: 1 }} />
          <stop offset="100%" style={{ stopColor: 'var(--scene-hill)', stopOpacity: 0 }} />
        </linearGradient>
        <radialGradient id={`${id}-halo`}>
          <stop offset="0%" style={{ stopColor: 'var(--scene-moon-halo)', stopOpacity: 1 }} />
          <stop offset="100%" style={{ stopColor: 'var(--scene-moon-halo)', stopOpacity: 0 }} />
        </radialGradient>
      </defs>

      {/* Moon and its soft light */}
      <circle cx="200" cy="26" r="26" fill={`url(#${id}-halo)`} />
      <circle className="fill-(--scene-moon)" cx="200" cy="26" r="13" />

      {/* One bat */}
      <path
        className="fill-(--scene-bat)"
        d="M164 22q3-4 6-1q1.5-2 3 0q1.5-2 3 0q3-3 6 1q-3-.5-4.5 2q-1.5-1.2-3 0q-1.5-1.2-3 0q-1.5-2.5-4.5-2z"
      />

      {/* Rounded hill, fading out at both ends */}
      <path fill={`url(#${id}-hill)`} d="M74 91C96 79 124 73 150 75S210 79 232 90C204 97 102 98 74 91Z" />

      {/* Haunted house: tower, chimney, main house */}
      <rect className="fill-(--scene-house)" x="116" y="42" width="16" height="38" />
      <polygon className="fill-(--scene-roof)" points="113,43 124,21 135,43" />
      <rect className="fill-(--scene-roof)" x="160" y="40" width="4" height="12" />
      <rect className="fill-(--scene-house)" x="130" y="56" width="40" height="24" />
      <polygon className="fill-(--scene-roof)" points="126,57 150,38 174,57" />

      {/* Warm window light */}
      <g className="fill-(--scene-window-glow)">
        <circle cx="124" cy="54" r="7" />
        <circle cx="139.5" cy="66" r="8" />
        <circle cx="160.5" cy="66" r="8" />
      </g>
      <g className="fill-(--scene-window)">
        <rect x="121" y="50" width="6" height="8" rx="3" />
        <circle cx="150" cy="49" r="2.6" />
        <rect x="136" y="62" width="7" height="8" rx="1" />
        <rect x="157" y="62" width="7" height="8" rx="1" />
      </g>
      <path className="fill-(--scene-roof)" d="M147 80v-8.5a3 3 0 0 1 6 0V80z" />

      {/* Ghost, floating just above the hill */}
      <path
        className="fill-(--scene-ghost) stroke-(--scene-ghost-edge)"
        strokeWidth="0.8"
        d="M82 74V61a9 9 0 0 1 18 0V74l-3-2.6-3 2.6-3-2.6-3 2.6-3-2.6-3 2.6z"
      />
      <ellipse className="fill-(--scene-ghost-eye)" cx="88" cy="62" rx="1.3" ry="1.8" />
      <ellipse className="fill-(--scene-ghost-eye)" cx="94" cy="62" rx="1.3" ry="1.8" />

      {/* Pumpkin */}
      <rect className="fill-(--scene-stem)" x="185" y="70.5" width="2" height="3" rx="0.6" />
      <ellipse className="fill-(--scene-pumpkin)" cx="186" cy="78" rx="7.5" ry="5.6" />
      <ellipse className="fill-none stroke-(--scene-pumpkin-line)" strokeWidth="0.8" cx="186" cy="78" rx="3" ry="5.6" />
    </svg>
  )
}
