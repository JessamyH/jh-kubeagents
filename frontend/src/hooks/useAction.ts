import { useCallback, useState } from 'react'
import type { DataAdapter } from '../adapters/DataAdapter'
import { useAdapter } from '../context/useAdapter'

/** Runs an adapter action and keeps its failure message for display. */
export function useAction(): {
  run: (action: (adapter: DataAdapter) => Promise<unknown>) => Promise<void>
  error: string | undefined
} {
  const { adapter } = useAdapter()
  const [error, setError] = useState<string>()

  const run = useCallback(
    async (action: (adapter: DataAdapter) => Promise<unknown>) => {
      setError(undefined)
      try {
        await action(adapter)
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : String(caught))
      }
    },
    [adapter],
  )

  return { run, error }
}
