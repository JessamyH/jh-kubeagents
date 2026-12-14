import { Card } from '../../components/ui/Card'
import { StackStatusBadge } from '../../components/ui/StatusBadges'
import type { StackItem } from '../../types'

export function StackCard({ stack }: { stack: StackItem[] }) {
  return (
    <Card title="Runtime stack" subtitle="Terraform layer 3 · created and destroyed together" stretch className="h-full">
      <ul>
        {stack.map((item) => (
          <li key={item.id} className="flex items-center justify-between gap-3 border-b border-line py-3 last:border-0">
            <div>
              <p className="text-sm font-medium text-fg">{item.name}</p>
              <p className="text-xs text-muted">{item.detail}</p>
            </div>
            <StackStatusBadge status={item.status} />
          </li>
        ))}
      </ul>
      <p className="mt-auto pt-3 text-xs text-muted">Bootstrap and platform layers are permanent and never touched by destroy.</p>
    </Card>
  )
}
