import { useMemo, useState, type ReactNode } from 'react'
import type { AdapterMode, DataAdapter } from '../adapters/DataAdapter'
import { DemoAdapter } from '../adapters/demo'
import { LiveAdapter } from '../adapters/live'
import { AdapterContext, type AdapterContextValue } from './AdapterContext'

interface AdapterProviderProps {
  children: ReactNode
  /** Inject adapters, for tests. Defaults to a fresh DemoAdapter and the LiveAdapter stub. */
  demoAdapter?: DataAdapter
  liveAdapter?: DataAdapter
  initialMode?: AdapterMode
}

/** Picks the active adapter from the Demo/Live switch. Both adapters live as long as the provider. */
export function AdapterProvider({
  children,
  demoAdapter,
  liveAdapter,
  initialMode = 'demo',
}: AdapterProviderProps) {
  const [mode, setMode] = useState<AdapterMode>(initialMode)
  const [demo] = useState<DataAdapter>(() => demoAdapter ?? new DemoAdapter())
  const [live] = useState<DataAdapter>(() => liveAdapter ?? new LiveAdapter())

  const value = useMemo<AdapterContextValue>(
    () => ({ adapter: mode === 'demo' ? demo : live, mode, setMode }),
    [mode, demo, live],
  )

  return <AdapterContext.Provider value={value}>{children}</AdapterContext.Provider>
}
