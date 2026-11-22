import type { ReceiptTotal } from './api'
import type { Receipt } from './types'

export type ReceiptMonth = {
  /** "2026-11" */
  key: string
  /** "November 2026" */
  label: string
  /** "Dieser Monat", "Letzter Monat" or null. */
  hint: string | null
  receipts: Receipt[]
  /** Sum of the receipts' CO₂e that are already calculated; null if none is. */
  co2eKg: number | null
}

const monthFormatter = new Intl.DateTimeFormat('de-DE', { month: 'long', year: 'numeric' })

/** The day a receipt belongs to: the purchase date, else the upload day (local time). */
function receiptDay(receipt: Receipt): { year: number; month: number; sort: string } {
  if (receipt.purchased_at) {
    // A plain date ("2026-11-07"): read the parts, a `Date` would shift it by the time zone.
    const [year = 0, month = 1] = receipt.purchased_at.split('-').map(Number)
    return { year, month, sort: `${receipt.purchased_at}~${receipt.created_at}` }
  }
  const created = new Date(receipt.created_at)
  return {
    year: created.getFullYear(),
    month: created.getMonth() + 1,
    sort: receipt.created_at,
  }
}

const monthKey = (year: number, month: number) => `${year}-${String(month).padStart(2, '0')}`

/**
 * Groups receipts by month of purchase (newest month first, newest receipt first within it).
 * Receipts without a purchase date count for the month they were uploaded.
 */
export function groupReceiptsByMonth(
  receipts: readonly Receipt[],
  totals: ReadonlyMap<string, ReceiptTotal> | undefined,
  today: Date = new Date(),
): ReceiptMonth[] {
  const days = new Map(receipts.map((receipt) => [receipt.id, receiptDay(receipt)]))
  const byMonth = new Map<string, Receipt[]>()
  for (const receipt of receipts) {
    const day = days.get(receipt.id)
    if (!day) continue
    const key = monthKey(day.year, day.month)
    byMonth.set(key, [...(byMonth.get(key) ?? []), receipt])
  }

  const thisMonth = monthKey(today.getFullYear(), today.getMonth() + 1)
  const lastMonth = monthKey(
    today.getMonth() === 0 ? today.getFullYear() - 1 : today.getFullYear(),
    today.getMonth() === 0 ? 12 : today.getMonth(),
  )

  return [...byMonth]
    .toSorted(([a], [b]) => b.localeCompare(a))
    .map(([key, list]) => {
      const [year = 0, month = 1] = key.split('-').map(Number)
      const calculated = list.flatMap((receipt) => {
        const total = totals?.get(receipt.id)
        return total ? [total.co2eKg] : []
      })
      return {
        key,
        label: monthFormatter.format(new Date(year, month - 1, 1)),
        hint: key === thisMonth ? 'Dieser Monat' : key === lastMonth ? 'Letzter Monat' : null,
        receipts: list.toSorted((a, b) =>
          (days.get(b.id)?.sort ?? '').localeCompare(days.get(a.id)?.sort ?? ''),
        ),
        co2eKg: calculated.length > 0 ? calculated.reduce((sum, kg) => sum + kg, 0) : null,
      }
    })
}

/**
 * Which months start expanded: the current and the previous one, so the list stays short even
 * after a year. A list that is short anyway is shown completely.
 */
export function isMonthOpenByDefault(
  month: ReceiptMonth,
  months: readonly ReceiptMonth[],
): boolean {
  const total = months.reduce((sum, entry) => sum + entry.receipts.length, 0)
  if (total <= 8) return true
  return months.slice(0, 2).some((entry) => entry.key === month.key)
}
