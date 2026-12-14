import { Outlet } from 'react-router-dom'
import { PageWave } from './PageWave'
import { Sidebar } from './Sidebar'

export function AppShell() {
  return (
    <div className="min-h-screen md:flex">
      <a
        href="#main"
        className="sr-only rounded-lg bg-primary px-4 py-2 text-primary-fg focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50"
      >
        Skip to content
      </a>
      <Sidebar />
      <main id="main" className="relative isolate min-w-0 flex-1 p-4 md:px-8 md:py-7">
        <PageWave />
        <Outlet />
      </main>
    </div>
  )
}
