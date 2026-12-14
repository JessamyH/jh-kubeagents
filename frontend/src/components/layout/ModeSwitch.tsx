import type { AdapterMode } from '../../adapters/DataAdapter'
import { useAdapter } from '../../context/useAdapter'
import { SegmentedControl, type SegmentOption } from '../ui/SegmentedControl'

/** Status dot: hollow for simulated data, filled green for a live connection. */
function ModeDot({ live }: { live: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block size-2 shrink-0 rounded-full ${live ? 'bg-success' : 'border-[1.5px] border-accent'}`}
    />
  )
}

const OPTIONS: readonly SegmentOption<AdapterMode>[] = [
  { value: 'demo', label: 'Demo', icon: <ModeDot live={false} /> },
  { value: 'live', label: 'Live', icon: <ModeDot live /> },
]

export function ModeSwitch() {
  const { mode, setMode } = useAdapter()
  return <SegmentedControl label="Mode" options={OPTIONS} value={mode} onChange={setMode} />
}
