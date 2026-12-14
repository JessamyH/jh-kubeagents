import type { Step } from '../../domain/steps'

export type StepState = 'pending' | 'active' | 'done'

const STATE_LABEL: Record<StepState, string> = {
  pending: 'pending',
  active: 'in progress',
  done: 'done',
}

function StepIcon({ state }: { state: StepState }) {
  if (state === 'done') {
    return (
      <svg viewBox="0 0 20 20" aria-hidden="true" className="size-5 shrink-0 text-success">
        <circle cx="10" cy="10" r="9" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M6 10.5l2.7 2.7L14 7.8" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className={`size-5 shrink-0 ${state === 'active' ? 'text-warning' : 'text-line'}`}>
      <circle cx="10" cy="10" r="9" fill="none" stroke="currentColor" strokeWidth="1.5" />
      {state === 'active' && <circle cx="10" cy="10" r="4" fill="currentColor" className="motion-safe:animate-pulse" />}
    </svg>
  )
}

interface StepListProps {
  title: string
  steps: readonly Step[]
  stateOf: (index: number) => StepState
}

export function StepList({ title, steps, stateOf }: StepListProps) {
  return (
    <section>
      <h3 className="mb-3 text-xs font-medium tracking-wider text-muted uppercase">{title}</h3>
      <ol className="space-y-3">
        {steps.map((step, index) => {
          const state = stateOf(index)
          return (
            <li key={step.id} className="flex items-center gap-3 text-sm">
              <StepIcon state={state} />
              <span className={state === 'pending' ? 'text-muted' : 'text-fg'}>{step.label}</span>
              <span className="sr-only">({STATE_LABEL[state]})</span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
