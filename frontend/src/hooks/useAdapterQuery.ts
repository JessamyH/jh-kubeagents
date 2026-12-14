import { useEffect, useState } from 'react'
import type { DataAdapter } from '../adapters/DataAdapter'
import { useAdapter } from '../context/useAdapter'

export type QueryResult<T> =
  | { status: 'loading' }
  | { status: 'error'; error: Error }
  | { status: 'success'; data: T }

export type Fetcher<T> = (adapter: DataAdapter) => Promise<T>

type Settled<T> = { adapter: DataAdapter; fetcher: Fetcher<T> } & (
  | { status: 'error'; error: Error }
  | { status: 'success'; data: T }
)

function toError(value: unknown): Error {
  return value instanceof Error ? value : new Error(String(value))
}

/**
 * Loads data from the active adapter and reloads whenever the adapter reports a change.
 * `fetcher` must be stable (a module-level function or a `useCallback`).
 */
export function useAdapterQuery<T>(fetcher: Fetcher<T>): QueryResult<T> {
  const { adapter } = useAdapter()
  const [settled, setSettled] = useState<Settled<T> | null>(null)

  useEffect(() => {
    let active = true
    const load = () => {
      Promise.resolve()
        .then(() => fetcher(adapter))
        .then(
          (data) => {
            if (active) setSettled({ adapter, fetcher, status: 'success', data })
          },
          (error: unknown) => {
            if (active) setSettled({ adapter, fetcher, status: 'error', error: toError(error) })
          },
        )
    }
    load()
    const unsubscribe = adapter.subscribe(load)
    return () => {
      active = false
      unsubscribe()
    }
  }, [adapter, fetcher])

  if (!settled || settled.adapter !== adapter || settled.fetcher !== fetcher) return { status: 'loading' }
  if (settled.status === 'error') return { status: 'error', error: settled.error }
  return { status: 'success', data: settled.data }
}
