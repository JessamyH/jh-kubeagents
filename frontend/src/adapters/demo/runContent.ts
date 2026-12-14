import type { Agent } from '../../types'

export interface ReportContent {
  title: string
  preview: string
}

const REPORTS: Readonly<Record<string, ReportContent[]>> = {
  'tech-briefing': [
    {
      title: 'AWS & Kubernetes: the week in review',
      preview: [
        '1. EKS adds a new managed add-on version',
        '2. Argo CD minor release with sync fixes',
        '3. Bedrock model availability update for Sydney',
      ].join('\n'),
    },
    {
      title: 'CNCF updates worth reading',
      preview: [
        '1. Prometheus releases a new minor version',
        '2. Kubernetes patch releases fix a scheduler edge case',
        '3. Argo Workflows improves retry reporting',
      ].join('\n'),
    },
  ],
  'film-agent': [
    {
      title: 'Films for the week',
      preview: [
        '1. Harbour Lights: tense thriller, strong reviews',
        '2. The Long Weekend: light comedy, good for a group',
        '3. Salt Road: slow drama with striking photography',
      ].join('\n'),
    },
  ],
  'events-agent': [
    {
      title: 'Sydney events this week',
      preview: [
        '1. Cloud Native Sydney meetup, Thu 18:00',
        '2. Observability night, Wed 18:30',
        '3. Open-air film night, Sat 19:30',
      ].join('\n'),
    },
  ],
}

const SOURCE_LINE: Readonly<Record<string, string>> = {
  'tech-briefing': 'fetched and deduplicated sources',
  'film-agent': 'fetched film listings from the film API',
  'events-agent': 'fetched upcoming events from the events API',
}

export function pickReport(agentId: string, seq: number): ReportContent {
  const options = REPORTS[agentId] ?? []
  const report = options[seq % Math.max(options.length, 1)]
  if (!report) return { title: 'Report', preview: '' }
  return report
}

/** Short run id, e.g. "run-0c3f" -> "0c3f". */
function shortId(runId: string): string {
  return runId.replace(/^run-/, '')
}

export function startLog(agent: Pick<Agent, 'agentId'>, runId: string): string[] {
  return [`pod/${agent.agentId}-${shortId(runId)} started on ip-10-0-12-44`]
}

export function successLog(
  agent: Pick<Agent, 'agentId' | 'limits'>,
  runId: string,
  modelCalls: number,
): string[] {
  return [
    ...startLog(agent, runId),
    SOURCE_LINE[agent.agentId] ?? 'fetched inputs',
    `bedrock call ${modelCalls}/${agent.limits.maxModelCalls} · budget check ok`,
    `report.md written to s3://…/runs/${runId}/`,
    'usage record saved to DynamoDB',
  ]
}

export function failureLog(
  agent: Pick<Agent, 'agentId' | 'limits'>,
  runId: string,
  modelCalls: number,
  error: string,
): string[] {
  return [
    ...startLog(agent, runId),
    SOURCE_LINE[agent.agentId] ?? 'fetched inputs',
    `bedrock call ${modelCalls}/${agent.limits.maxModelCalls} · budget check ok`,
    `error: ${error}`,
    'run marked Failed · partial usage record saved to DynamoDB',
  ]
}
