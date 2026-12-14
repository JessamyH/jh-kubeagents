import { createContext } from 'react'
import type { AdapterMode, DataAdapter } from '../adapters/DataAdapter'

export interface AdapterContextValue {
  adapter: DataAdapter
  mode: AdapterMode
  setMode: (mode: AdapterMode) => void
}

export const AdapterContext = createContext<AdapterContextValue | null>(null)
