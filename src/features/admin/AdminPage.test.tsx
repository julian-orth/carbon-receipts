import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { authenticated } from '@/test/auth'
import { renderRoutes } from '@/test/render'
import * as api from './api'
import { AdminPage } from './AdminPage'
import type { AdminDashboard } from './schema'

vi.mock('./api')
const mockedApi = vi.mocked(api)

const day = (iso: string, extra: Partial<AdminDashboard['daily'][number]> = {}) => ({
  day: iso,
  new_accounts: 0,
  active_accounts: 0,
  demo_logins: 0,
  done: 0,
  review: 0,
  failed: 0,
  in_progress: 0,
  demo_receipts: 0,
  ai_requests: 0,
  ...extra,
})

/** Value (dd) next to a key-figure label (dt). */
const stat = (term: string) => screen.getByText(term, { selector: 'dt' }).nextElementSibling

function dashboard(overrides: Partial<AdminDashboard> = {}): AdminDashboard {
  return {
    generated_at: '2026-11-22T10:00:00Z',
    window_days: 30,
    from: '2026-10-24',
    min_group_size: 5,
    accounts: { total: 12, new: 4, active: 6, activated: 9 },
    demo: { logins: 80 },
    analyses: { photo_ok: 18, photo_failed: 2, manual: 3, total: 23 },
    daily: [
      day('2026-11-20', { demo_logins: 30, done: 5, failed: 1 }),
      day('2026-11-21', { demo_logins: 50, done: 13, review: 2, failed: 1, new_accounts: 4 }),
    ],
    failure_codes: [
      { code: 'quota', n: 1 },
      { code: 'unreadable', n: 1 },
    ],
    providers: [{ provider: 'gemini', n: 14 }],
    provider_state: [{ provider: 'gemini', exhausted_until: '2026-11-22T23:00:00Z' }],
    quality: {
      items: 100,
      with_co2e: 80,
      estimated: 20,
      from_receipt: 50,
      learned: 10,
      by_user: 20,
      low_confidence: 15,
      reviewed: 70,
      corrections_learned: 6,
    },
    categories: [{ label: 'Milch', n: 30 }],
    categories_other: 7,
    cohorts: [
      { week: '2026-11-09', accounts: null, activated: null, hidden: true },
      { week: '2026-11-16', accounts: 8, activated: 6, hidden: false },
    ],
    receipts_per_account: [
      { label: '0 Belege', accounts: null, hidden: true },
      { label: '1 Beleg', accounts: 6, hidden: false },
    ],
    ...overrides,
  }
}

const renderPage = () =>
  renderRoutes([{ path: '/', element: <AdminPage /> }], { auth: authenticated })

describe('AdminPage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    mockedApi.fetchAdminUploads.mockResolvedValue([])
  })

  it('shows the not-found page to everyone who is not an admin', async () => {
    mockedApi.fetchIsAdmin.mockResolvedValue(false)
    renderPage()
    expect(await screen.findByRole('heading', { name: 'Seite nicht gefunden' })).toBeVisible()
    expect(mockedApi.fetchAdminDashboard).not.toHaveBeenCalled()
  })

  it('shows key figures, the failure reasons and the state of the AI providers', async () => {
    mockedApi.fetchIsAdmin.mockResolvedValue(true)
    mockedApi.fetchAdminDashboard.mockResolvedValue(dashboard())
    renderPage()

    expect(await screen.findByRole('heading', { level: 1, name: 'Admin' })).toBeVisible()
    await userEvent.click(await screen.findByText('Weitere Statistiken'))
    expect(stat('Konten')).toHaveTextContent('12')
    expect(stat('Mit mindestens einem Beleg')).toHaveTextContent('75 %')
    expect(stat('Erfolgsquote Foto-Analysen')).toHaveTextContent('90 %')
    expect(stat('Demo-Anmeldungen (30 Tage)')).toHaveTextContent('80')

    const failures = screen.getByRole('list', { name: 'Fehlerarten' })
    expect(within(failures).getByText('Tageskontingent der KI leer')).toBeVisible()
    expect(screen.getByText(/gemini gesperrt bis/)).toBeVisible()
  })

  it('lists each upload with its outcome, AI and number of lines', async () => {
    mockedApi.fetchIsAdmin.mockResolvedValue(true)
    mockedApi.fetchAdminDashboard.mockResolvedValue(dashboard())
    const upload = {
      created_at: '2026-11-22T09:00:00Z',
      source_type: 'photo',
      is_demo: false,
    }
    mockedApi.fetchAdminUploads.mockResolvedValue([
      {
        ...upload,
        status: 'review',
        error_code: null,
        ai_provider: 'groq:qwen/test',
        items: 30,
        with_co2e: 17,
      },
      {
        ...upload,
        status: 'failed',
        error_code: 'ai_unavailable',
        ai_provider: 'gemini:flash',
        items: 0,
        with_co2e: 0,
      },
    ])
    renderPage()

    const list = await screen.findByRole('list', { name: 'Letzte Uploads' })
    const [worked, failed] = within(list).getAllByRole('listitem')
    expect(worked).toHaveTextContent(/Geklappt.*Groq qwen\/test.*30.*17 mit CO₂e/)
    expect(failed).toHaveTextContent(/FehlgeschlagenKI nicht erreichbar.*Gemini flash/)
  })

  it('leaves out small groups instead of showing their numbers', async () => {
    mockedApi.fetchIsAdmin.mockResolvedValue(true)
    mockedApi.fetchAdminDashboard.mockResolvedValue(dashboard())
    renderPage()

    await userEvent.click(await screen.findByText('Weitere Statistiken'))
    const cohorts = await screen.findByRole('table', { name: /Neue Konten pro Anmeldewoche/ })
    expect(within(cohorts).getAllByText('unter 5')).toHaveLength(2)
    const distribution = screen.getByRole('list', { name: 'Belege pro Konto' })
    expect(within(distribution).getByText('unter 5')).toBeVisible()
  })

  it('says so when a chart has no data in the range', async () => {
    mockedApi.fetchIsAdmin.mockResolvedValue(true)
    mockedApi.fetchAdminDashboard.mockResolvedValue(
      dashboard({
        daily: [
          {
            day: '2026-11-21',
            new_accounts: 0,
            active_accounts: 0,
            demo_logins: 0,
            done: 0,
            review: 0,
            failed: 0,
            in_progress: 0,
            demo_receipts: 0,
            ai_requests: 0,
          },
        ],
        failure_codes: [],
      }),
    )
    renderPage()
    await userEvent.click(await screen.findByText('Weitere Statistiken'))
    expect((await screen.findAllByText('Keine Daten im Zeitraum')).length).toBeGreaterThan(0)
    expect(screen.getByText('Keine fehlgeschlagenen Analysen im Zeitraum')).toBeVisible()
  })

  it('reloads for another range', async () => {
    mockedApi.fetchIsAdmin.mockResolvedValue(true)
    mockedApi.fetchAdminDashboard.mockResolvedValue(dashboard())
    const user = userEvent.setup()
    renderPage()
    await screen.findByRole('heading', { level: 1, name: 'Admin' })
    await user.click(screen.getByRole('button', { name: '90 Tage' }))
    expect(mockedApi.fetchAdminDashboard).toHaveBeenCalledWith(90)
  })

  it('shows an error with a retry', async () => {
    mockedApi.fetchIsAdmin.mockResolvedValue(true)
    mockedApi.fetchAdminDashboard.mockRejectedValueOnce(new Error('offline'))
    mockedApi.fetchAdminDashboard.mockResolvedValue(dashboard())
    const user = userEvent.setup()
    renderPage()
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Auswertung konnte nicht geladen werden')
    await user.click(within(alert).getByRole('button', { name: 'Erneut versuchen' }))
    expect(await screen.findByText('Weitere Statistiken')).toBeVisible()
  })
})
