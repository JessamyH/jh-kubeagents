import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'

// Recharts' ResponsiveContainer needs ResizeObserver, which jsdom lacks.
class ResizeObserverStub {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
globalThis.ResizeObserver = ResizeObserverStub

afterEach(() => {
  cleanup()
})
