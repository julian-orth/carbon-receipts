import { describe, expect, it } from 'vitest'
import { groupReceiptsByMonth, isMonthOpenByDefault } from './grouping'
import { receiptFixture } from './test-fixtures'

const today = new Date(2026, 10, 21) // 21 Nov 2026

const receipt = (purchased: string | null, created = '2026-11-01T10:00:00Z') =>
  receiptFixture({ purchased_at: purchased, created_at: created, status: 'done' })

describe('groupReceiptsByMonth', () => {
  it('groups by purchase month, newest month and newest receipt first', () => {
    const a = receipt('2026-11-02')
    const b = receipt('2026-11-18')
    const c = receipt('2026-10-30')
    const months = groupReceiptsByMonth([a, c, b], undefined, today)

    expect(months.map((m) => m.key)).toEqual(['2026-11', '2026-10'])
    expect(months[0]?.receipts.map((r) => r.id)).toEqual([b.id, a.id])
    expect(months[0]?.label).toBe('November 2026')
  })

  it('uses the upload day for receipts without a purchase date', () => {
    const months = groupReceiptsByMonth([receipt(null, '2026-09-15T12:00:00')], undefined, today)
    expect(months.map((m) => m.key)).toEqual(['2026-09'])
  })

  it('does not shift a plain purchase date by the time zone', () => {
    const months = groupReceiptsByMonth([receipt('2026-10-01')], undefined, today)
    expect(months.map((m) => m.key)).toEqual(['2026-10'])
  })

  it('names the current and the previous month, also across New Year', () => {
    const months = groupReceiptsByMonth(
      [receipt('2026-01-10'), receipt('2025-12-24'), receipt('2025-11-01')],
      undefined,
      new Date(2026, 0, 5),
    )
    expect(months.map((m) => m.hint)).toEqual(['Dieser Monat', 'Letzter Monat', null])
  })

  it('sums the calculated CO2e per month and leaves it empty when nothing is calculated', () => {
    const a = receipt('2026-11-02')
    const b = receipt('2026-11-03')
    const c = receipt('2026-10-03')
    const totals = new Map([
      [a.id, { itemCount: 3, co2eKg: 1.5 }],
      [b.id, { itemCount: 2, co2eKg: 2 }],
    ])
    const months = groupReceiptsByMonth([a, b, c], totals, today)
    expect(months[0]?.co2eKg).toBe(3.5)
    expect(months[1]?.co2eKg).toBeNull()
  })
})

describe('isMonthOpenByDefault', () => {
  const many = Array.from({ length: 12 }, (_, i) =>
    receipt(`2026-${String(11 - (i % 6)).padStart(2, '0')}-05`),
  )

  it('opens only the two newest months once the list is long', () => {
    const months = groupReceiptsByMonth(many, undefined, today)
    expect(months.map((m) => isMonthOpenByDefault(m, months))).toEqual([
      true,
      true,
      false,
      false,
      false,
      false,
    ])
  })

  it('shows a short list completely', () => {
    const months = groupReceiptsByMonth(many.slice(0, 5), undefined, today)
    expect(months.every((m) => isMonthOpenByDefault(m, months))).toBe(true)
  })
})
