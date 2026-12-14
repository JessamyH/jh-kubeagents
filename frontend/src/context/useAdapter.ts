import { useContext } from 'react'
import { AdapterContext, type AdapterContextValue } from './AdapterContext'

export function useAdapter(): AdapterContextValue {
  const value = useContext(AdapterContext)
  if (!value) throw new Error('useAdapter must be used inside <AdapterProvider>')
  return value
}
