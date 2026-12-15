import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { DemoAdapter } from '../adapters/demo'
import { App } from '../App'
import { AdapterProvider } from '../context/AdapterProvider'
import type { AdapterMode } from '../adapters/DataAdapter'

let adapter: DemoAdapter | undefined

afterEach(() => {
  adapter?.dispose()
  adapter = undefined
  localStorage.clear()
  document.documentElement.removeAttribute('data-theme')
})

function renderAt(path: string, mode: AdapterMode = 'demo', stepMs = 10): DemoAdapter {
  const demo = new DemoAdapter({ stepMs, runDurationsMs: [20, 30, 40] })
  adapter = demo
  render(
    <MemoryRouter initialEntries={[path]}>
      <AdapterProvider demoAdapter={demo} initialMode={mode}>
        <App />
      </AdapterProvider>
    </MemoryRouter>,
  )
  return demo
}

const BADGE = 'Demo Mode · simulated data'

describe('page render tests', () => {
  it('Overview shows KPI cards, recent runs, cost by agent and the latest report', async () => {
    renderAt('/')
    expect(await screen.findByRole('heading', { level: 1, name: 'Overview' })).toBeTruthy()
    expect(screen.getByText(BADGE)).toBeTruthy()
    expect(screen.getByText('Cluster status')).toBeTruthy()
    expect(screen.getByText('Calculated model cost (USD)')).toBeTruthy()
    expect(screen.getByText('Estimated infrastructure (USD)')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Recent runs' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'AI cost by agent' })).toBeTruthy()
    expect(screen.getByText('AWS & Kubernetes: the week in review')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Create cluster' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Run agents' })).toBeTruthy()
  })

  it('Agents shows three agents, limits, stats, agent.yaml and Run all agents', async () => {
    renderAt('/agents')
    expect(await screen.findByRole('heading', { level: 1, name: 'Agents' })).toBeTruthy()
    expect(screen.getByText(BADGE)).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Tech Briefing' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Show Film agent details' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Show Events agent details' })).toBeTruthy()
    for (const label of ['Max model calls', 'Max output tokens / call', 'Timeout', 'Budget', 'Success rate']) {
      expect(screen.getAllByText(label).length).toBeGreaterThan(0)
    }
    expect(screen.getByLabelText('agent.yaml for Tech Briefing').textContent).toContain('name: tech-briefing')
    expect(screen.getByRole('button', { name: 'Run all agents' })).toBeTruthy()

    expect(screen.getByRole('button', { name: 'Show Tech Briefing details' }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: 'Show Film agent details' }))
    expect(screen.getByLabelText('agent.yaml for Film agent').textContent).toContain('name: film-agent')
    expect(screen.getByRole('button', { name: 'Show Film agent details' }).getAttribute('aria-pressed')).toBe('true')
  })

  it('Run History filters runs and shows the selected run detail', async () => {
    renderAt('/runs')
    expect(await screen.findByRole('heading', { level: 1, name: 'Run History' })).toBeTruthy()
    expect(screen.getByText(BADGE)).toBeTruthy()
    for (const name of ['All', 'Succeeded', 'Running', 'Failed']) {
      expect(screen.getByRole('button', { name })).toBeTruthy()
    }
    expect(await screen.findByText('Calculated model cost vs run budget')).toBeTruthy()
    expect(screen.getByLabelText('Execution log').textContent).toContain('pod/tech-briefing-0c3f')

    fireEvent.click(screen.getByRole('button', { name: 'Failed' }))
    await waitFor(() => expect(screen.getByText('Failure message')).toBeTruthy())
    expect(screen.getAllByRole('button', { name: /Show details for run-/ })).toHaveLength(2)

    fireEvent.click(screen.getByRole('button', { name: 'Running' }))
    expect(await screen.findByText('No running runs to show.')).toBeTruthy()
  })

  it('Usage & Cost shows three separate figures, budget, chart and the example-rates note', async () => {
    renderAt('/cost')
    expect(await screen.findByRole('heading', { level: 1, name: 'Usage & Cost' })).toBeTruthy()
    expect(screen.getByText(BADGE)).toBeTruthy()
    expect(screen.getByText('Calculated model cost')).toBeTruthy()
    expect(screen.getByText('Estimated infrastructure')).toBeTruthy()
    expect(screen.getByText('Actual AWS bill')).toBeTruthy()
    expect(screen.getByText(/1 day behind/)).toBeTruthy()
    expect(screen.getByRole('progressbar', { name: /monthly budget/ })).toBeTruthy()
    expect(screen.getByRole('img', { name: /daily model and infrastructure cost/ })).toBeTruthy()
    const table = screen.getByRole('table', { name: '' })
    expect(within(table).getByText('Claude Sonnet')).toBeTruthy()
    expect(screen.getByText(/example rates/)).toBeTruthy()
  })

  it('Infrastructure runs the create, run and destroy simulation with reasons for disabled buttons', async () => {
    renderAt('/infrastructure')
    expect(await screen.findByRole('heading', { level: 1, name: 'Infrastructure' })).toBeTruthy()
    expect(screen.getByText(BADGE)).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Runtime stack' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Session history' })).toBeTruthy()
    expect(screen.getByText('Create progress')).toBeTruthy()
    expect(screen.queryByText('Destroy progress')).toBeNull()
    expect(screen.getByText('Armed · 4 h limit')).toBeTruthy()

    const create = screen.getByRole('button', { name: 'Create cluster' })
    const run = screen.getByRole('button', { name: 'Run agents' })
    const destroy = screen.getByRole('button', { name: 'Destroy cluster' })
    expect(create.getAttribute('aria-disabled')).toBeNull()
    expect(run.getAttribute('aria-disabled')).toBe('true')
    expect(run.getAttribute('title')).toMatch(/Create the cluster first/)
    expect(destroy.getAttribute('aria-disabled')).toBe('true')

    fireEvent.click(create)
    await waitFor(() => expect(screen.getAllByText('Creating').length).toBeGreaterThan(0))
    expect(screen.getByText(/Held by create-cluster/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Create cluster' }).getAttribute('aria-disabled')).toBe('true')

    expect(await screen.findByText('Ready', { selector: 'span' })).toBeTruthy()
    expect(screen.getByText('Free')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Run agents' }))
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Destroy cluster' }).getAttribute('title')).toMatch(/still active/),
    )
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Destroy cluster' }).getAttribute('aria-disabled')).toBeNull(),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Destroy cluster' }))
    expect(await screen.findByText('Stopped', { selector: 'span' })).toBeTruthy()
    expect(await screen.findByText('ses-015')).toBeTruthy()
  })

  it('Infrastructure shows one status line for disabled buttons and keeps per-button reasons as tooltips', async () => {
    renderAt('/infrastructure', 'demo', 5_000)
    await screen.findByRole('heading', { level: 1, name: 'Infrastructure' })
    expect(screen.getByText('Cluster is stopped · create it to run agents')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Create cluster' }))
    expect(await screen.findByText('Cluster is being created · operation lock held')).toBeTruthy()

    for (const name of ['Create cluster', 'Run agents', 'Destroy cluster']) {
      const button = screen.getByRole('button', { name })
      expect(button.getAttribute('aria-disabled')).toBe('true')
      expect(button.getAttribute('title')).toMatch(/being created/)
      // The reason is still announced, but its text is visually hidden.
      const hint = document.getElementById(button.getAttribute('aria-describedby') ?? '')
      expect(hint?.textContent).toContain(name)
      expect(hint?.closest('.sr-only')).not.toBeNull()
    }
    expect(screen.getAllByText(/operation lock held/)).toHaveLength(1)
  })

  it('Observability shows the stopped banner, three groups with Prometheus names and the node chart', async () => {
    renderAt('/observability')
    expect(await screen.findByRole('heading', { level: 1, name: 'Observability' })).toBeTruthy()
    expect(screen.getByText(BADGE)).toBeTruthy()
    expect(screen.getByRole('status').textContent).toMatch(/Cluster is stopped\. Showing the summary saved from the last session/)
    for (const title of ['Infrastructure', 'Agent', 'AI']) {
      expect(screen.getByRole('heading', { name: title })).toBeTruthy()
    }
    for (const metric of ['kube_node_status_condition', 'agent_runs_total', 'llm_calls_total']) {
      expect(screen.getByText(metric)).toBeTruthy()
    }
    expect(screen.getByRole('img', { name: /node CPU and memory/ })).toBeTruthy()
  })
})

describe('theme switch', () => {
  it('sits above the mode switch, toggles Light and Dark, sets data-theme and saves the choice', async () => {
    renderAt('/')
    await screen.findByRole('heading', { level: 1, name: 'Overview' })

    const themeGroup = screen.getByRole('group', { name: 'Theme' })
    const modeGroup = screen.getByRole('group', { name: 'Mode' })
    expect(themeGroup.compareDocumentPosition(modeGroup) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()

    fireEvent.click(within(themeGroup).getByRole('button', { name: 'Dark' }))
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
    expect(within(themeGroup).getByRole('button', { name: 'Dark' }).getAttribute('aria-pressed')).toBe('true')
    expect(localStorage.getItem('jh-kubeagents-theme')).toBe('dark')

    fireEvent.click(within(themeGroup).getByRole('button', { name: 'Light' }))
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
    expect(localStorage.getItem('jh-kubeagents-theme')).toBe('light')
  })

  it('restores the saved theme on load', async () => {
    localStorage.setItem('jh-kubeagents-theme', 'dark')
    renderAt('/')
    await screen.findByRole('heading', { level: 1, name: 'Overview' })
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
    expect(screen.getByRole('button', { name: 'Dark' }).getAttribute('aria-pressed')).toBe('true')
  })
})

describe('mode switch', () => {
  it('shows every nav link and switches to Live Mode with a clear error and no demo badge', async () => {
    renderAt('/agents')
    await screen.findByRole('heading', { level: 1, name: 'Agents' })
    const nav = screen.getByRole('navigation', { name: 'Main' })
    for (const name of ['Overview', 'Agents', 'Run History', 'Usage & Cost', 'Infrastructure', 'Observability']) {
      expect(within(nav).getByRole('link', { name })).toBeTruthy()
    }
    expect(screen.getByText('JH KubeAgents')).toBeTruthy()
    expect(screen.getByText('Build. Run. Observe. Optimise.')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Live' }))
    expect((await screen.findByRole('alert')).textContent).toContain('Live Mode not connected yet')
    expect(screen.queryByText(BADGE)).toBeNull()
    expect(screen.getByRole('button', { name: 'Live' }).getAttribute('aria-pressed')).toBe('true')

    fireEvent.click(screen.getByRole('button', { name: 'Demo' }))
    expect(await screen.findByRole('heading', { name: 'Tech Briefing' })).toBeTruthy()
    expect(screen.getByText(BADGE)).toBeTruthy()
  })

  it('can start in Live Mode on every page without crashing', async () => {
    for (const path of ['/', '/agents', '/runs', '/cost', '/infrastructure', '/observability']) {
      const { unmount } = render(
        <MemoryRouter initialEntries={[path]}>
          <AdapterProvider initialMode="live">
            <App />
          </AdapterProvider>
        </MemoryRouter>,
      )
      expect((await screen.findByRole('alert')).textContent).toContain('Live Mode not connected yet')
      unmount()
    }
  })
})
