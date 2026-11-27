import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { routes } from '@/app/routes'
import type { EmissionCategory } from '@/features/categories/categories'
import * as categoriesApi from '@/features/categories/api'
import * as receiptsApi from '@/features/receipts/api'
import { receiptKeys } from '@/features/receipts/query-keys'
import type { useReceiptsRealtime } from '@/features/receipts/realtime'
import { receiptFixture } from '@/features/receipts/test-fixtures'
import type { Receipt } from '@/features/receipts/types'
import { authenticated } from '@/test/auth'
import { renderRoutes } from '@/test/render'
import * as api from './api'
import type { LineItem } from './review-logic'

vi.mock('./api')
vi.mock('@/features/categories/api')
vi.mock('@/features/receipts/api')
vi.mock('@/features/processing/timing', () => ({
  MIN_STEP_MS: 0,
  REVEAL_MS: 0,
  UPLOAD_CREEP_MS: 0,
  CREEP_MS: [0, 0, 0, 0, 0],
}))
vi.mock(import('@/features/receipts/realtime'), async (importOriginal) => ({
  ...(await importOriginal()),
  useReceiptsRealtime: vi.fn<typeof useReceiptsRealtime>(),
}))

const mockedApi = vi.mocked(api)
const receipts = vi.mocked(receiptsApi)

const category = (overrides: Partial<EmissionCategory>): EmissionCategory => ({
  id: 'x',
  slug: 'x',
  label: 'X',
  unit: 'kg',
  co2e_per_unit: 1,
  category_group: 'meat_fish',
  source: 'ifeu 2020',
  source_url: 'https://example.com/ifeu.pdf',
  ...overrides,
})
const categories = [
  category({ id: 'beef', slug: 'ground-beef', label: 'Rinderhackfleisch', co2e_per_unit: 9.2 }),
  category({
    id: 'cheese',
    slug: 'cheese',
    label: 'Käse',
    category_group: 'dairy_eggs',
    co2e_per_unit: 5.7,
  }),
  category({
    id: 'oat',
    slug: 'oat-drink',
    label: 'Haferdrink',
    unit: 'l',
    category_group: 'plant_protein',
    co2e_per_unit: 0.3,
  }),
]

const receipt = receiptFixture({
  id: 'r1',
  status: 'review',
  merchant: 'Beispielmarkt',
  purchased_at: '2026-11-06',
})

function item(overrides: Partial<LineItem>): LineItem {
  return {
    id: crypto.randomUUID(),
    receipt_id: 'r1',
    user_id: 'u',
    position: 1,
    raw_text: 'X',
    normalized_name: 'x',
    quantity: null,
    unit: null,
    price: 1,
    category_id: null,
    confidence: 0,
    reviewed: false,
    quantity_source: null,
    co2e_kg: null,
    created_at: '2026-11-07T10:00:00Z',
    updated_at: '2026-11-07T10:00:00Z',
    ...overrides,
  }
}

const beef = item({
  id: 'i-beef',
  position: 1,
  raw_text: 'Rinderhack 500g',
  normalized_name: 'rinderhack',
  quantity: 0.5,
  unit: 'kg',
  category_id: 'beef',
  confidence: 0.95,
  co2e_kg: 4.6,
})
const gouda = item({
  id: 'i-gouda',
  position: 2,
  raw_text: 'Gouda jung Scheiben',
  normalized_name: 'gouda jung scheiben',
  category_id: 'beef',
  confidence: 0.4,
})

function renderReceipt(current: Receipt = receipt, state: unknown = null) {
  receipts.fetchReceipts.mockResolvedValue([current])
  return renderRoutes(routes, {
    initialPath: `/receipts/${current.id}`,
    initialState: state,
    auth: authenticated,
  })
}

/** The editor of a line (a form named after the receipt text). */
const editor = (name: string) => screen.getByRole('form', { name })
const toggle = (name: RegExp) => screen.getByRole('button', { name, expanded: false })

describe('ReviewPage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(categoriesApi.fetchCategories).mockResolvedValue(categories)
    receipts.fetchReceiptTotals.mockResolvedValue(new Map())
    mockedApi.fetchLineItems.mockResolvedValue([beef, gouda])
    mockedApi.fetchImageUrl.mockResolvedValue('https://example.com/signed.jpg')
    mockedApi.saveLineItem.mockResolvedValue({ appliedTo: 0 })
    mockedApi.confirmReceipt.mockResolvedValue()
    mockedApi.fetchDuplicateReceipts.mockResolvedValue([])
    mockedApi.addLineItem.mockResolvedValue()
    mockedApi.deleteLineItem.mockResolvedValue()
    mockedApi.updateReceiptDetails.mockResolvedValue()
    receipts.startManualEntry.mockResolvedValue()
  })

  it('shows the receipt, its progress and opens the first line that needs a look', async () => {
    renderReceipt()

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Beispielmarkt' }),
    ).toBeInTheDocument()
    expect(await screen.findByText('1 von 2 geprüft')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Zu prüfen 1/ })).toBeInTheDocument()

    // Gouda (uncertain, no amount) is open, the plausible beef line is collapsed.
    const goudaEditor = editor('Gouda jung Scheiben')
    expect(within(goudaEditor).getByText('Kategorie unsicher')).toBeInTheDocument()
    expect(within(goudaEditor).getByText('Kein CO₂-Wert: Menge fehlt')).toBeInTheDocument()
    expect(toggle(/Rinderhack 500g/)).toHaveTextContent(/Rinderhackfleisch.*0,5 kg.*Plausibel/)
    expect(await screen.findByRole('img', { name: 'Foto des Kassenbons' })).toHaveAttribute(
      'src',
      'https://example.com/signed.jpg',
    )
  })

  it('picks a category from the suggestions, previews CO2e and saves the correction', async () => {
    const user = userEvent.setup()
    renderReceipt()
    const goudaEditor = await screen.findByRole('form', { name: 'Gouda jung Scheiben' })

    await user.click(within(goudaEditor).getByRole('button', { name: /Kategorie/ }))
    const suggestions = screen.getByRole('group', { name: 'Passend zu „Gouda jung Scheiben“' })
    // current (uncertain) choice first, then the keyword match "Gouda" → Käse
    expect(
      within(suggestions)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual([expect.stringContaining('Rinderhackfleisch'), expect.stringContaining('Käse')])
    await user.click(within(suggestions).getByRole('option', { name: /Käse/ }))

    await user.type(within(goudaEditor).getByLabelText('Menge'), '0,2')
    // the category's unit was preselected because the line had no amount
    expect(within(goudaEditor).getByRole('radio', { name: 'kg' })).toBeChecked()
    expect(within(goudaEditor).getByText('1,14 kg CO₂e')).toBeInTheDocument()
    expect(within(goudaEditor).getByText(/0,2 kg × 5,7 kg CO₂e\/kg/)).toBeInTheDocument()

    await user.click(within(goudaEditor).getByRole('button', { name: /Speichern/ }))
    expect(mockedApi.saveLineItem).toHaveBeenCalledWith(
      {
        id: 'i-gouda',
        normalizedName: 'gouda jung scheiben',
        categoryId: 'cheese',
        quantity: 0.2,
        unit: 'kg',
        co2eKg: 1.14,
        category: expect.objectContaining({ id: 'cheese', co2e_per_unit: 5.7 }),
      },
      expect.anything(),
    )
  })

  it('searches categories by keyboard', async () => {
    const user = userEvent.setup()
    renderReceipt()
    const goudaEditor = await screen.findByRole('form', { name: 'Gouda jung Scheiben' })

    await user.click(within(goudaEditor).getByRole('button', { name: /Kategorie/ }))
    const search = screen.getByRole('combobox', { name: 'Kategorie suchen' })
    expect(search).toHaveFocus()
    await user.type(search, 'hafer')
    expect(search).toHaveAttribute(
      'aria-activedescendant',
      screen.getByRole('option', { name: /Haferdrink/ }).id,
    )
    await user.keyboard('{Enter}')

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(within(goudaEditor).getByRole('button', { name: /Kategorie/ })).toHaveTextContent(
      'Haferdrink',
    )
    expect(within(goudaEditor).getByRole('radio', { name: 'Liter' })).toBeChecked()
  })

  it('offers to fix a unit that does not fit the category', async () => {
    mockedApi.fetchLineItems.mockResolvedValue([
      { ...gouda, category_id: 'oat', quantity: 1, unit: 'piece', confidence: 0.4 },
    ])
    const user = userEvent.setup()
    renderReceipt()
    const goudaEditor = await screen.findByRole('form', { name: 'Gouda jung Scheiben' })

    await user.click(within(goudaEditor).getByRole('button', { name: 'Einheit auf Liter stellen' }))
    expect(within(goudaEditor).getByRole('radio', { name: 'Liter' })).toBeChecked()
    expect(within(goudaEditor).getByText('300 g CO₂e')).toBeInTheDocument()
  })

  it('confirms an unchanged line and moves on to the next open one', async () => {
    mockedApi.saveLineItem.mockResolvedValue({ appliedTo: 2 })
    const user = userEvent.setup()
    renderReceipt()
    await screen.findByRole('form', { name: 'Gouda jung Scheiben' })

    await user.click(toggle(/Rinderhack 500g/))
    const beefEditor = editor('Rinderhack 500g')
    await user.click(within(beefEditor).getByRole('button', { name: /Passt so/ }))

    expect(mockedApi.saveLineItem).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'i-beef', categoryId: 'beef', co2eKg: 4.6 }),
      expect.anything(),
    )
    expect(
      await screen.findByText(
        'Rinderhack 500g gespeichert, auch bei 2 weiteren offenen Positionen übernommen.',
      ),
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Gouda jung Scheiben/ })).toHaveAttribute(
        'aria-expanded',
        'true',
      ),
    )
    expect(screen.getByRole('button', { name: /Gouda jung Scheiben/ })).toHaveFocus()
  })

  it('filters the lines that still need a look', async () => {
    const user = userEvent.setup()
    renderReceipt()
    await screen.findByRole('form', { name: 'Gouda jung Scheiben' })

    await user.click(screen.getByRole('button', { name: /Zu prüfen/ }))
    expect(screen.queryByRole('button', { name: /Rinderhack 500g/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Gouda jung Scheiben/ })).toBeInTheDocument()
  })

  it('flags estimated amounts and explains where they come from', async () => {
    mockedApi.fetchLineItems.mockResolvedValue([
      {
        ...gouda,
        quantity: 0.15,
        unit: 'kg',
        quantity_source: 'estimated',
        category_id: 'cheese',
        confidence: 0.9,
        co2e_kg: 0.855,
      },
    ])
    renderReceipt()
    const goudaEditor = await screen.findByRole('form', { name: 'Gouda jung Scheiben' })

    expect(within(goudaEditor).getByText('Menge geschätzt')).toBeInTheDocument()
    expect(within(goudaEditor).getByText(/von der KI geschätzt/)).toBeInTheDocument()
    expect(within(goudaEditor).getByLabelText('Menge')).toHaveValue('0,15')
  })

  it('rejects an invalid quantity', async () => {
    const user = userEvent.setup()
    renderReceipt()
    const goudaEditor = await screen.findByRole('form', { name: 'Gouda jung Scheiben' })

    await user.type(within(goudaEditor).getByLabelText('Menge'), 'viel')
    await user.click(within(goudaEditor).getByRole('button', { name: /Speichern/ }))

    expect(within(goudaEditor).getByLabelText('Menge')).toHaveAccessibleDescription(
      'Bitte eine positive Zahl eingeben, z. B. 0,5',
    )
    expect(mockedApi.saveLineItem).not.toHaveBeenCalled()
  })

  it('confirms the whole receipt', async () => {
    const user = userEvent.setup()
    renderReceipt()

    expect(await screen.findByText(/1 Position ist noch offen/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Beleg bestätigen' }))

    expect(mockedApi.confirmReceipt).toHaveBeenCalledTimes(1)
  })

  it('deletes the receipt after asking and returns to the list', async () => {
    receipts.deleteReceipt.mockImplementation(async () => {
      receipts.fetchReceipts.mockResolvedValue([])
    })
    const user = userEvent.setup()
    const { router } = renderReceipt()

    await user.click(await screen.findByRole('button', { name: 'Beleg löschen' }))
    const dialog = screen.getByRole('alertdialog')
    expect(receipts.deleteReceipt).not.toHaveBeenCalled()
    await user.click(within(dialog).getByRole('button', { name: 'Löschen' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/receipts'))
  })

  it('says a receipt is unconfirmed once every line is checked', async () => {
    mockedApi.fetchLineItems.mockResolvedValue([beef])
    renderReceipt()

    expect(await screen.findByText('Noch nicht bestätigt')).toBeInTheDocument()
    expect(screen.queryByText('Bitte prüfen')).not.toBeInTheDocument()
  })

  it('shows a checked line as done instead of asking to confirm it again', async () => {
    mockedApi.fetchLineItems.mockResolvedValue([{ ...beef, reviewed: true }])
    const user = userEvent.setup()
    renderReceipt()

    await user.click(await screen.findByRole('button', { name: /Rinderhack 500g/ }))
    const form = editor('Rinderhack 500g')
    expect(within(form).getByRole('button', { name: 'Geprüft' })).toBeDisabled()
    expect(within(form).queryByRole('button', { name: /Passt so/ })).not.toBeInTheDocument()
  })

  it('drops the change and closes the line on discard', async () => {
    const user = userEvent.setup()
    renderReceipt()

    await user.click(await screen.findByRole('button', { name: /Rinderhack 500g/ }))
    const form = editor('Rinderhack 500g')
    const amount = within(form).getByLabelText('Menge')
    await user.clear(amount)
    await user.type(amount, '2')
    await user.click(within(form).getByRole('button', { name: 'Verwerfen' }))

    expect(toggle(/Rinderhack 500g/)).not.toHaveTextContent('Ungespeichert')
    await user.click(toggle(/Rinderhack 500g/))
    expect(within(editor('Rinderhack 500g')).getByLabelText('Menge')).toHaveValue('0,5')
    expect(mockedApi.saveLineItem).not.toHaveBeenCalled()
  })

  it('shows a not-found state', async () => {
    receipts.fetchReceipts.mockResolvedValue([])
    renderRoutes(routes, { initialPath: '/receipts/unknown', auth: authenticated })
    expect(await screen.findByRole('heading', { name: 'Beleg nicht gefunden' })).toBeInTheDocument()
  })

  it('shows an error state with retry', async () => {
    mockedApi.fetchLineItems.mockRejectedValueOnce(new Error('offline'))
    const user = userEvent.setup()
    renderReceipt()

    const alert = await screen.findByRole('alert')
    await user.click(within(alert).getByRole('button', { name: 'Erneut versuchen' }))
    expect(await screen.findByRole('form', { name: 'Gouda jung Scheiben' })).toBeInTheDocument()
  })
})

describe('ReviewPage editing', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(categoriesApi.fetchCategories).mockResolvedValue(categories)
    receipts.fetchReceiptTotals.mockResolvedValue(new Map())
    mockedApi.fetchLineItems.mockResolvedValue([beef])
    mockedApi.fetchImageUrl.mockResolvedValue('https://example.com/signed.jpg')
    mockedApi.fetchDuplicateReceipts.mockResolvedValue([])
    mockedApi.addLineItem.mockResolvedValue()
    mockedApi.deleteLineItem.mockResolvedValue()
    mockedApi.updateReceiptDetails.mockResolvedValue()
    receipts.startManualEntry.mockResolvedValue()
    receipts.deleteReceipt.mockResolvedValue()
  })

  it('warns about a receipt that looks like one already in the list', async () => {
    mockedApi.fetchDuplicateReceipts.mockResolvedValue([
      {
        id: 'other',
        merchant: 'Beispielmarkt',
        purchased_at: '2026-11-06',
        status: 'done',
        item_count: 1,
      },
    ])
    const user = userEvent.setup()
    renderReceipt()

    const notice = await screen.findByLabelText('Möglicherweise doppelter Beleg')
    expect(notice).toHaveTextContent('Beispielmarkt am 06.11.2026 mit 1 Position')
    expect(within(notice).getByRole('link', { name: 'Anderen Beleg ansehen' })).toHaveAttribute(
      'href',
      '/receipts/other',
    )
    await user.click(within(notice).getByRole('button', { name: 'Trotzdem behalten' }))
    expect(screen.queryByLabelText('Möglicherweise doppelter Beleg')).toBeNull()
  })

  it('does not ask about duplicates once the receipt is confirmed', async () => {
    renderReceipt(receiptFixture({ ...receipt, status: 'done' }))
    await screen.findByRole('heading', { name: 'Positionen' })
    expect(mockedApi.fetchDuplicateReceipts).not.toHaveBeenCalled()
  })

  it('adds a line with a calculated value and keeps the form for the next one', async () => {
    const user = userEvent.setup()
    renderReceipt()
    await screen.findByRole('heading', { name: 'Positionen' })

    await user.click(screen.getByRole('button', { name: 'Position hinzufügen' }))
    const form = screen.getByRole('form', { name: 'Position hinzufügen' })
    await user.type(within(form).getByLabelText('Name auf dem Bon'), 'Haferdrink')
    await user.click(within(form).getByRole('button', { name: /Kategorie/ }))
    const [firstOption] = screen.getAllByRole('option', { name: /Haferdrink/ })
    if (!firstOption) throw new Error('no option')
    await user.click(firstOption)
    await user.type(within(form).getByLabelText('Menge'), '1')
    expect(within(form).getByText('300 g CO₂e')).toBeInTheDocument()
    await user.click(within(form).getByRole('button', { name: 'Hinzufügen' }))

    expect(mockedApi.addLineItem).toHaveBeenCalledWith('r1', {
      raw_text: 'Haferdrink',
      normalized_name: 'haferdrink',
      category_id: 'oat',
      quantity: 1,
      unit: 'l',
      quantity_source: 'user',
      price: null,
      co2e_kg: 0.3,
      position: 2,
      reviewed: true,
    })
    expect(await within(form).findByText('Haferdrink hinzugefügt.')).toBeInTheDocument()
    expect(within(form).getByLabelText('Name auf dem Bon')).toHaveValue('')
  })

  it('needs a name and a category before adding', async () => {
    const user = userEvent.setup()
    renderReceipt()
    await screen.findByRole('heading', { name: 'Positionen' })
    await user.click(screen.getByRole('button', { name: 'Position hinzufügen' }))
    const form = screen.getByRole('form', { name: 'Position hinzufügen' })
    await user.click(within(form).getByRole('button', { name: 'Hinzufügen' }))

    expect(await within(form).findByText(/Bitte einen Namen/)).toBeInTheDocument()
    expect(within(form).getByText('Bitte eine Kategorie wählen')).toBeInTheDocument()
    expect(mockedApi.addLineItem).not.toHaveBeenCalled()
  })

  it('removes a line', async () => {
    const user = userEvent.setup()
    renderReceipt()
    await user.click(await screen.findByRole('button', { name: /Rinderhack 500g/ }))
    await user.click(
      within(screen.getByRole('form', { name: 'Rinderhack 500g' })).getByRole('button', {
        name: 'Entfernen',
      }),
    )
    expect(mockedApi.deleteLineItem).toHaveBeenCalledWith('i-beef', expect.anything())
  })

  it('changes merchant and date', async () => {
    const user = userEvent.setup()
    renderReceipt()
    await user.click(await screen.findByRole('button', { name: 'Händler und Datum ändern' }))
    const form = screen.getByRole('form', { name: 'Händler und Datum ändern' })
    const merchant = within(form).getByLabelText('Händler')
    await user.clear(merchant)
    await user.type(merchant, 'Edeka')
    await user.click(within(form).getByRole('button', { name: 'Speichern' }))

    expect(mockedApi.updateReceiptDetails).toHaveBeenCalledWith(
      { id: 'r1', merchant: 'Edeka', purchasedAt: '2026-11-06' },
      expect.anything(),
    )
  })

  it('shows a receipt entered by hand without a photo and starts the form open', async () => {
    mockedApi.fetchLineItems.mockResolvedValue([])
    renderReceipt(
      receiptFixture({
        id: 'm1',
        status: 'review',
        source_type: 'manual',
        file_path: null,
        original_filename: null,
      }),
    )

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Von Hand erfasst' }),
    ).toBeInTheDocument()
    expect(
      await screen.findByText('Noch keine Positionen. Füge unten die erste hinzu.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('form', { name: 'Position hinzufügen' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Foto des Belegs')).toBeNull()
  })

  it('lets a failed receipt be typed in by hand', async () => {
    const failed = receiptFixture({
      id: 'f1',
      status: 'failed',
      error: 'Der Bon ist auf dem Foto abgeschnitten.',
      error_code: 'cut_off',
    })
    const user = userEvent.setup()
    renderReceipt(failed)
    await user.click(await screen.findByRole('button', { name: 'Von Hand erfassen' }))
    expect(receipts.startManualEntry).toHaveBeenCalledWith('f1', expect.anything())
  })
})

describe('ReviewPage while the receipt is analysed', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(categoriesApi.fetchCategories).mockResolvedValue(categories)
    receipts.fetchReceiptTotals.mockResolvedValue(new Map())
    mockedApi.fetchImageUrl.mockResolvedValue('https://example.test/bon.jpg')
  })

  it('follows the analysis on the page and then shows the lines in its place', async () => {
    const running = receiptFixture({
      original_filename: 'wochenmarkt.jpg',
      status: 'processing',
      processing_step: 'reading',
      ai_provider: 'gemini',
      updated_at: new Date().toISOString(),
    })
    const user = userEvent.setup()
    const { queryClient } = renderReceipt(running, { fromUpload: true })

    // No dialog: the progress runs where the lines will appear, the photo beside it.
    const analysis = await screen.findByRole('region', { name: 'Bon wird gelesen …' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(within(analysis).getByText('Foto hochladen: erledigt')).toBeInTheDocument()
    expect(within(analysis).getByText('Bon lesen: läuft')).toBeInTheDocument()
    // Plain language for users: no provider names, no "KI/Code" labels.
    expect(analysis).not.toHaveTextContent(/Gemini|Groq|\bCode\b/)
    expect(await screen.findByRole('img', { name: 'Foto des Kassenbons' })).toBeInTheDocument()

    // The edge function falls back to Groq, then finishes (Realtime → cache).
    act(() => {
      queryClient.setQueryData<Receipt[]>(receiptKeys.list(), [{ ...running, ai_provider: 'groq' }])
    })
    expect(await within(analysis).findByText(/Dauert gerade etwas länger/)).toBeInTheDocument()

    mockedApi.fetchLineItems.mockResolvedValue([
      { ...beef, receipt_id: running.id },
      { ...gouda, receipt_id: running.id },
    ])
    act(() => {
      queryClient.setQueryData<Receipt[]>(receiptKeys.list(), [
        {
          ...running,
          ai_provider: 'groq',
          status: 'review',
          merchant: 'Wochenmarkt',
          processing_step: null,
        },
      ])
    })

    // All steps done, then the lines take the progress's place on the same page.
    expect(await screen.findByRole('heading', { name: 'Positionen' })).toBeInTheDocument()
    // The verdict once above the lines (plus once in the screen reader's live region); the
    // first line that needs a look is already open.
    expect(screen.getAllByText('Fertig! 1 Position braucht deinen Blick.')).toHaveLength(2)
    expect(screen.queryByRole('region', { name: /Bon wird gelesen/ })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Wochenmarkt' })).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /Gouda jung Scheiben/, expanded: true }),
    ).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Beleg bestätigen' }))
    expect(mockedApi.confirmReceipt).toHaveBeenCalled()
  })

  it('shows the photo large in a viewer when it is clicked', async () => {
    mockedApi.fetchLineItems.mockResolvedValue([beef])
    const user = userEvent.setup()
    renderReceipt()

    await user.click(await screen.findByRole('button', { name: 'Foto groß anzeigen' }))
    const viewer = await screen.findByRole('dialog', { name: 'Foto des Belegs' })
    expect(within(viewer).getByRole('img', { name: /vergrößert/ })).toHaveAttribute(
      'src',
      'https://example.test/bon.jpg',
    )
    expect(within(viewer).getByRole('link', { name: 'In neuem Tab öffnen' })).toHaveAttribute(
      'href',
      'https://example.test/bon.jpg',
    )
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('shows where a run failed and retries it', async () => {
    const failed = receiptFixture({
      status: 'failed',
      processing_step: 'reading',
      error: 'Die KI-Dienste sind gerade nicht erreichbar.',
    })
    receipts.retryReceipt.mockResolvedValue()
    const user = userEvent.setup()
    renderReceipt(failed)

    const analysis = await screen.findByRole('region', { name: 'Das hat leider nicht geklappt' })
    expect(within(analysis).getByText('Bon lesen: fehlgeschlagen')).toBeInTheDocument()
    expect(analysis).toHaveTextContent('Die KI-Dienste sind gerade nicht erreichbar.')

    await user.click(within(analysis).getByRole('button', { name: 'Erneut versuchen' }))
    expect(receipts.retryReceipt).toHaveBeenCalledWith(failed.id, expect.anything())
  })

  it('explains a photo that is not a receipt and offers a new photo instead of a retry', async () => {
    const failed = receiptFixture({
      status: 'failed',
      processing_step: 'reading',
      error: 'Das sieht nicht nach einem Kassenbon aus.',
      error_code: 'not_a_receipt',
    })
    renderReceipt(failed)

    const analysis = await screen.findByRole('region', { name: 'Das ist kein Kassenbon' })
    expect(analysis).toHaveTextContent('Das sieht nicht nach einem Kassenbon aus.')
    expect(analysis).toHaveTextContent(/Fotografiere den Kassenbon/)
    expect(within(analysis).getByRole('button', { name: 'Neues Foto' })).toBeInTheDocument()
    // The same photo would fail the same way: no pointless retry.
    expect(within(analysis).queryByRole('button', { name: 'Erneut versuchen' })).toBeNull()
  })

  it('lists what was noticed while reading a receipt that worked', async () => {
    mockedApi.fetchLineItems.mockResolvedValue([beef])
    renderReceipt(receiptFixture({ status: 'review', notes: ['cut_off', 'foreign_currency'] }))

    const notes = await screen.findByLabelText('Hinweise zur Analyse')
    expect(notes).toHaveTextContent('Der Bon wirkt abgeschnitten.')
    expect(notes).toHaveTextContent('Der Bon ist nicht in Euro.')
    expect(notes).toHaveTextContent('Die Preise wurden nicht übernommen')
  })

  it('shows no notes box for a clean receipt', async () => {
    mockedApi.fetchLineItems.mockResolvedValue([beef])
    renderReceipt(receiptFixture({ status: 'review', notes: [] }))
    await screen.findByRole('heading', { name: 'Positionen' })
    expect(screen.queryByLabelText('Hinweise zur Analyse')).toBeNull()
  })

  it('offers to start a receipt that is still pending', async () => {
    const pending = receiptFixture({ status: 'pending', updated_at: new Date().toISOString() })
    receipts.startProcessing.mockResolvedValue()
    const user = userEvent.setup()
    renderReceipt(pending, { fromUpload: true })

    const analysis = await screen.findByRole('region', { name: 'Wartet auf den Start' })
    await user.click(within(analysis).getByRole('button', { name: 'Analyse starten' }))
    expect(receipts.startProcessing).toHaveBeenCalledWith(pending.id, expect.anything())
  })

  it('opens a receipt finished earlier straight at its lines, without a replay', async () => {
    mockedApi.fetchLineItems.mockResolvedValue([beef])
    renderReceipt()
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Beispielmarkt' }),
    ).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Positionen' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: /Bon|Fertig/ })).not.toBeInTheDocument()
    expect(screen.queryByText(/^Fertig!/)).not.toBeInTheDocument()
  })
})
