import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { EmailAddress } from './LegalPage'

describe('EmailAddress', () => {
  it('shows the address only after a click', async () => {
    const { container } = render(<EmailAddress />)
    expect(container.innerHTML).not.toContain('@')
    expect(screen.queryByRole('link')).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'E-Mail-Adresse anzeigen' }))

    const link = screen.getByRole('link', { name: /^kontakt.julianorth\.de$/ })
    expect(link.getAttribute('href')).toMatch(/^mailto:kontakt.julianorth\.de$/)
    expect(link).toHaveFocus()
  })
})
