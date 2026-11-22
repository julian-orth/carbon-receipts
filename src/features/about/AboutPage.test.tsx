import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { unauthenticated } from '@/test/auth'
import { renderRoutes } from '@/test/render'
import { AboutPage } from './AboutPage'

describe('AboutPage', () => {
  it('explains the pipeline, five decisions with their limits, and the known gaps', () => {
    renderRoutes([{ path: '/', element: <AboutPage /> }], { auth: unauthenticated })

    expect(screen.getByRole('heading', { level: 1, name: 'Über dieses Projekt' })).toBeVisible()
    const flow = screen.getByRole('region', { name: 'Was passiert mit einem Beleg?' })
    expect(within(flow).getAllByRole('heading', { level: 3 })).toHaveLength(6)

    const decisions = screen.getByRole('region', { name: 'Fünf Entscheidungen' })
    expect(within(decisions).getAllByRole('listitem')).toHaveLength(5)
    expect(within(decisions).getAllByText('Grenze')).toHaveLength(5)

    expect(screen.getByText('Die Genauigkeit der KI ist noch nicht gemessen')).toBeVisible()
  })

  it('names the author with a link to his site', () => {
    renderRoutes([{ path: '/', element: <AboutPage /> }], { auth: unauthenticated })
    expect(screen.getByText('Julian Orth')).toBeVisible()
    expect(screen.getByRole('link', { name: /julianorth\.de/ })).toHaveAttribute(
      'href',
      'https://julianorth.de',
    )
  })

  it('links to the repository in a new tab', () => {
    renderRoutes([{ path: '/', element: <AboutPage /> }], { auth: unauthenticated })
    expect(screen.getByRole('link', { name: /Code auf GitHub/ })).toHaveAttribute(
      'href',
      'https://github.com/julian-orth/carbon-receipts',
    )
  })
})
