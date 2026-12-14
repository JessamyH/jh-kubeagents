import { useState } from 'react'
import type { DataAdapter } from '../../adapters/DataAdapter'
import { ActionBar } from '../../components/ui/ActionBar'
import { Card } from '../../components/ui/Card'
import { DataState } from '../../components/ui/DataState'
import { PageHeader } from '../../components/ui/PageHeader'
import { useAdapterQuery } from '../../hooks/useAdapterQuery'
import { useClusterActions } from '../../hooks/useClusterActions'
import type { Agent, InfraState, Run } from '../../types'
import { toAgentYaml } from '../../utils/agentYaml'
import { agentStats } from '../../utils/lookup'
import { AgentDetail } from './AgentDetail'
import { AgentSummaryCard } from './AgentSummaryCard'

interface AgentsData {
  agents: Agent[]
  runs: Run[]
  infra: InfraState
}

async function fetchAgentsPage(adapter: DataAdapter): Promise<AgentsData> {
  const [agents, runs, infra] = await Promise.all([adapter.getAgents(), adapter.getRuns(), adapter.getInfraState()])
  return { agents, runs, infra }
}

const SUBTITLE = 'Registered through config and code. Three agents run in parallel in V1.'

function Agents({ data }: { data: AgentsData }) {
  const { agents, runs, infra } = data
  const [selectedId, setSelectedId] = useState<string>()
  const actions = useClusterActions(infra, runs)
  const selected = agents.find((agent) => agent.agentId === selectedId) ?? agents[0]

  return (
    <>
      <PageHeader
        title="Agents"
        subtitle={SUBTITLE}
        actions={
          <ActionBar
            label="Agent actions"
            error={actions.error}
            actions={[
              { key: 'run-all', label: 'Run all agents', variant: 'primary', availability: actions.availability.run, onClick: actions.runAgents },
            ]}
          />
        }
      />
      {selected && (
        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-12 xl:col-span-8">
            <AgentDetail agent={selected} stats={agentStats(runs, selected.agentId)} />
          </div>
          <Card title="agent.yaml" stretch className="col-span-12 xl:col-span-4">
            <pre
              tabIndex={0}
              aria-label={`agent.yaml for ${selected.name}`}
              className="flex-1 overflow-x-auto rounded-lg border border-line bg-inset p-3 font-mono text-xs leading-relaxed text-fg"
            >
              {toAgentYaml(selected)}
            </pre>
          </Card>
          <ul aria-label="Agents" className="col-span-12 grid gap-4 md:grid-cols-3">
            {agents.map((agent) => (
              <li key={agent.agentId}>
                <AgentSummaryCard
                  agent={agent}
                  runs={agentStats(runs, agent.agentId).runs}
                  selected={agent === selected}
                  onSelect={() => setSelectedId(agent.agentId)}
                />
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  )
}

export function AgentsPage() {
  const query = useAdapterQuery(fetchAgentsPage)
  return (
    <>
      {query.status !== 'success' && <PageHeader title="Agents" subtitle={SUBTITLE} />}
      <DataState query={query}>{(data) => <Agents data={data} />}</DataState>
    </>
  )
}
