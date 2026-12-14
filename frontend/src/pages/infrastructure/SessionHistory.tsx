import { Card } from '../../components/ui/Card'
import { ScrollRegion, TD, TH } from '../../components/ui/ScrollRegion'
import type { ClusterSession } from '../../types'
import { formatMinutes, formatSessionStart, formatUsd } from '../../utils/format'

export function SessionHistory({ sessions }: { sessions: ClusterSession[] }) {
  return (
    <Card title="Session history">
      {sessions.length === 0 ? (
        <p className="text-sm text-muted">No sessions yet.</p>
      ) : (
        <ScrollRegion label="Session history">
          <table className="w-full min-w-[640px]">
            <thead>
              <tr className="border-b border-line">
                <th className={TH}>Session</th>
                <th className={TH}>Started</th>
                <th className={TH}>Duration</th>
                <th className={TH}>Ended by</th>
                <th className={TH}>Teardown check</th>
                <th className={`${TH} text-right`}>Est. cost</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((session) => (
                <tr key={session.sessionId} className="border-b border-line last:border-0">
                  <td className={`${TD} font-mono text-accent-soft`}>{session.sessionId}</td>
                  <td className={TD}>{formatSessionStart(session.startedAt)}</td>
                  <td className={TD}>{formatMinutes(session.durationMin)}</td>
                  <td className={TD}>{session.endedBy === 'user' ? 'You' : 'Auto-destroy'}</td>
                  <td className={`${TD} ${session.teardownCheck === 'passed' ? 'text-success' : 'text-danger'}`}>
                    {session.teardownCheck === 'passed' ? 'Passed' : 'Failed'}
                  </td>
                  <td className={`${TD} text-right font-mono`}>{formatUsd(session.estimatedCostUsd)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollRegion>
      )}
    </Card>
  )
}
