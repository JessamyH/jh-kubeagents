export type Theme = 'light' | 'dark'

/** Also read by the pre-paint script in index.html. Keep the two in sync. */
export const THEME_STORAGE_KEY = 'jh-kubeagents-theme'

const listeners = new Set<() => void>()

function systemPrefersDark(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches
}

function readSaved(): Theme | undefined {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)
    return saved === 'light' || saved === 'dark' ? saved : undefined
  } catch {
    return undefined
  }
}

/** Current theme: the saved choice, else the system preference. */
export function getTheme(): Theme {
  return readSaved() ?? (systemPrefersDark() ? 'dark' : 'light')
}

export function applyTheme(theme: Theme): void {
  document.documentElement.setAttribute('data-theme', theme)
}

export function setTheme(theme: Theme): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    // Storage can be blocked. The theme still applies for this visit.
  }
  applyTheme(theme)
  listeners.forEach((listener) => listener())
}

export function subscribeTheme(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
