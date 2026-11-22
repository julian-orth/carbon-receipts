import { attentionReasons, type LineItem } from '@/features/review/review-logic'

export type Summary = {
  count: number
  withCo2e: number
  totalKg: number
  attention: number
  learned: number
  estimated: number
}

export function summarize(items: readonly LineItem[]): Summary {
  return {
    count: items.length,
    withCo2e: items.filter((item) => item.co2e_kg !== null).length,
    totalKg: items.reduce((sum, item) => sum + (item.co2e_kg ?? 0), 0),
    attention: items.filter((item) => attentionReasons(item).length > 0).length,
    learned: items.filter((item) => item.quantity_source === 'learned').length,
    estimated: items.filter((item) => item.quantity_source === 'estimated').length,
  }
}

export type Visit = { step: number; at: number }
export type ProviderVisit = { name: string; at: number }
