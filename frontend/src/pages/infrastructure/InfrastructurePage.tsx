import type { DataAdapter } from '../../adapters/DataAdapter'
import { DataState } from '../../components/ui/DataState'
import { PageHeader } from '../../components/ui/PageHeader'
import { useAdapterQuery } from '../../hooks/useAdapterQuery'
import type { ClusterSession, InfraState, Run } from '../../types'
import { ClusterPanel } from './ClusterPanel'
import { SessionHistory } from './SessionHistory'
import { StackCard } from './StackCard'

interface InfraData {
  infra: InfraState
  runs: Run[]
  sessions: ClusterSession[]
}

async function fetchInfra(adapter: DataAdapter): Promise<InfraData> {
  const [infra, runs, sessions] = await Promise.all([
    adapter.getInfraState(),
    adapter.getRuns(),
    adapter.getSessions(),
  ])
  return { infra, runs, sessions }
}

export function InfrastructurePage() {
  const query = useAdapterQuery(fetchInfra)
  return (
    <>
      <PageHeader
        title="Infrastructure"
        subtitle="The runtime stack exists only while you work. Dashboard, data and history stay on."
      />
      <DataState query={query}>
        {({ infra, runs, sessions }) => (
          <div className="grid grid-cols-12 gap-4">
            <div className="col-span-12 xl:col-span-8">
              <ClusterPanel infra={infra} runs={runs} />
            </div>
            <div className="col-span-12 xl:col-span-4">
              <StackCard stack={infra.stack} />
            </div>
            <div className="col-span-12">
              <SessionHistory sessions={sessions} />
            </div>
          </div>
        )}
      </DataState>
    </>
  )
}
