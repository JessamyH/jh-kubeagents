import { useEffect, useSyncExternalStore } from 'react'
import { applyTheme, getTheme, setTheme, subscribeTheme, type Theme } from './themeStore'

export function useTheme(): { theme: Theme; setTheme: (theme: Theme) => void } {
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => 'light' as const)
  useEffect(() => {
    applyTheme(theme)
  }, [theme])
  return { theme, setTheme }
}
