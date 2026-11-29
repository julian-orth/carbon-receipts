import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { unauthenticated } from '@/test/auth'
import { renderRoutes } from '@/test/render'
import { LandingPage } from './LandingPage'

function renderLanding() {
  return renderRoutes([{ path: '/', element: <LandingPage /> }], { auth: unauthenticated })
}

describe('LandingPage', () => {
  it('leads with the question and the way into the app', () => {
    renderLanding()
    expect(
      screen.getByRole('heading', { level: 1, name: /Wie viel CO₂ steckt in deinem Einkauf/ }),
    ).toBeVisible()
    expect(screen.getAllByRole('link', { name: 'Anmelden' })[0]).toHaveAttribute('href', '/login')
  })

  it('walks through three steps and shows three views of the app', () => {
    renderLanding()
    const steps = screen.getByRole('region', { name: /Vom Foto zum Fußabdruck/ })
    expect(within(steps).getAllByRole('listitem')).toHaveLength(3)

    const showcase = screen.getByRole('region', { name: /Drei Ansichten/ })
    expect(within(showcase).getAllByRole('img', { hidden: true })).toHaveLength(6)
    expect(
      within(showcase).getAllByAltText(/Die Übersicht der App|Die Prüfansicht|Die Datenbasis/, {
        exact: false,
      }),
    ).not.toHaveLength(0)
  })

  it('states the limits of the numbers', () => {
    renderLanding()
    const honest = screen.getByRole('region', { name: /eine Orientierung, kein Gutachten/ })
    expect(honest).toHaveTextContent('Nur Lebensmittel und Kraftstoff')
    expect(honest).toHaveTextContent('erst an einem Bon gemessen')
    expect(within(honest).getByRole('link', { name: /technisch gebaut/ })).toHaveAttribute(
      'href',
      '/ueber',
    )
  })
})
