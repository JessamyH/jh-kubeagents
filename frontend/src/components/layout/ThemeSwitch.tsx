import { SegmentedControl, type SegmentOption } from '../ui/SegmentedControl'
import { MoonIcon, SunIcon } from '../ui/icons'
import { useTheme } from '../../theme/useTheme'
import type { Theme } from '../../theme/themeStore'

const OPTIONS: readonly SegmentOption<Theme>[] = [
  { value: 'light', label: 'Light', icon: <SunIcon /> },
  { value: 'dark', label: 'Dark', icon: <MoonIcon /> },
]

export function ThemeSwitch() {
  const { theme, setTheme } = useTheme()
  return <SegmentedControl label="Theme" options={OPTIONS} value={theme} onChange={setTheme} />
}
