import { NavLink } from 'react-router-dom'
import { GhostLogo } from './GhostLogo'
import { ModeSwitch } from './ModeSwitch'
import { NAV_ITEMS } from './navItems'
import { ThemeSwitch } from './ThemeSwitch'

export function Sidebar() {
  return (
    <aside className="flex flex-col gap-6 border-b border-line bg-sidebar surface-sidebar p-4 md:sticky md:top-0 md:h-screen md:w-56 md:shrink-0 md:border-r md:border-b-0 md:p-5">
      <div className="flex items-start gap-3">
        <GhostLogo className="mt-0.5 size-7 shrink-0" />
        <div>
          <p className="font-heading text-base leading-tight font-semibold text-fg">JH KubeAgents</p>
          <p className="mt-0.5 text-xs text-muted">Build. Run. Observe. Optimise.</p>
        </div>
      </div>

      <nav aria-label="Main">
        <ul className="flex flex-wrap gap-1 md:flex-col">
          {NAV_ITEMS.map(({ to, label, icon: NavIcon }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${
                    isActive
                      ? 'nav-selected bg-nav-active font-medium text-fg'
                      : 'text-muted hover:bg-nav-active hover:text-fg'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <NavIcon className={`size-[18px] ${isActive ? 'text-accent-soft' : ''}`} />
                    {label}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="flex flex-col gap-4 md:mt-auto">
        <ThemeSwitch />
        <ModeSwitch />
      </div>
    </aside>
  )
}
