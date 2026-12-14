import { Route, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { AgentsPage } from './pages/agents/AgentsPage'
import { InfrastructurePage } from './pages/infrastructure/InfrastructurePage'
import { NotFoundPage } from './pages/NotFoundPage'
import { ObservabilityPage } from './pages/observability/ObservabilityPage'
import { OverviewPage } from './pages/overview/OverviewPage'
import { RunHistoryPage } from './pages/runs/RunHistoryPage'
import { UsageCostPage } from './pages/cost/UsageCostPage'

export function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<OverviewPage />} />
        <Route path="agents" element={<AgentsPage />} />
        <Route path="runs" element={<RunHistoryPage />} />
        <Route path="cost" element={<UsageCostPage />} />
        <Route path="infrastructure" element={<InfrastructurePage />} />
        <Route path="observability" element={<ObservabilityPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
