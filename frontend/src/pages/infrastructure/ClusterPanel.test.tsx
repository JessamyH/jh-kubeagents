import { render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { DemoAdapter } from '../../adapters/demo'
import { AdapterProvider } from '../../context/AdapterProvider'
import { CREATE_STEPS, DESTROY_STEPS } from '../../domain/steps'
import type { ClusterStatus, InfraState } from '../../types'
import { ClusterPanel } from './ClusterPanel'

let adapter: DemoAdapter | undefined

afterEach(() => {
  adapter?.dispose()
  adapter = undefined
})

function renderPanel(status: ClusterStatus, currentStep = 0) {
  const busy = status === 'Creating' || status === 'Destroying'
  const infra: InfraState = {
    status,
    currentStep,
    operation: status === 'Creating' ? 'create' : status === 'Destroying' ? 'destroy' : null,
    lock: busy ? { held: true, owner: status === 'Creating' ? 'create-cluster' : 'destroy-cluster' } : { held: false },
    stack: [],
  }
  adapter = new DemoAdapter()
  render(
    <AdapterProvider demoAdapter={adapter}>
      <ClusterPanel infra={infra} runs={[]} />
    </AdapterProvider>,
  )
}

/** Step states read from the visually hidden "(done)" / "(in progress)" / "(pending)" labels. */
function stepStates(title: string): string[] {
  const section = screen.getByRole('heading', { name: title }).closest('section')
  if (!section) throw new Error(`No section for ${title}`)
  return within(section)
    .getAllByRole('listitem')
    .map((item) => /\((done|in progress|pending)\)/.exec(item.textContent ?? '')?.[1] ?? '')
}

describe('ClusterPanel progress list', () => {
  it.each<ClusterStatus>(['Stopped', 'Ready'])('shows only Create progress while %s', (status) => {
    renderPanel(status)
    expect(stepStates('Create progress')).toHaveLength(CREATE_STEPS.length)
    expect(screen.queryByRole('heading', { name: 'Destroy progress' })).toBeNull()
  })

  it('shows only Create progress while Creating, with the current step in progress', () => {
    renderPanel('Creating', 3)
    expect(stepStates('Create progress')).toEqual(['done', 'done', 'done', 'in progress', 'pending', 'pending'])
    expect(screen.queryByRole('heading', { name: 'Destroy progress' })).toBeNull()
  })

  it('shows only Destroy progress while Destroying', () => {
    renderPanel('Destroying', 1)
    expect(stepStates('Destroy progress')).toEqual(['done', 'in progress', 'pending'])
    expect(DESTROY_STEPS).toHaveLength(3)
    expect(screen.queryByRole('heading', { name: 'Create progress' })).toBeNull()
  })
})

describe('ClusterPanel action status line', () => {
  it('replaces the per-button hints with one visible line while Destroying', () => {
    renderPanel('Destroying', 0)
    expect(screen.getByText('Cluster is being destroyed · operation lock held')).toBeTruthy()
    const create = screen.getByRole('button', { name: 'Create cluster' })
    expect(create.getAttribute('title')).toBe('The cluster is being destroyed. The operation lock is held.')
    expect(document.getElementById(create.getAttribute('aria-describedby') ?? '')?.closest('.sr-only')).not.toBeNull()
  })
})
