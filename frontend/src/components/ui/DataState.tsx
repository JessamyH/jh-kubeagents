import type { ReactNode } from 'react'
import type { QueryResult } from '../../hooks/useAdapterQuery'
import { useAdapter } from '../../context/useAdapter'

interface DataStateProps<T> {
  query: QueryResult<T>
  children: (data: T) => ReactNode
}

/** Renders loading and error states, then the page body once data has arrived. */
export function DataState<T>({ query, children }: DataStateProps<T>) {
  const { mode, setMode } = useAdapter()

  if (query.status === 'loading') {
    return (
      <p role="status" className="text-sm text-muted">
        Loading…
      </p>
    )
  }

  if (query.status === 'error') {
    return (
      <div role="alert" className="rounded-xl border border-danger bg-card surface-card p-5">
        <p className="font-heading text-base font-semibold text-danger">Could not load data</p>
        <p className="mt-1 text-sm text-fg">{query.error.message}</p>
        {mode === 'live' && (
          <button
            type="button"
            onClick={() => setMode('demo')}
            className="mt-3 rounded-lg border border-line px-3 py-1.5 text-sm text-fg hover:bg-nav-active"
          >
            Switch to Demo Mode
          </button>
        )}
      </div>
    )
  }

  return <>{children(query.data)}</>
}
