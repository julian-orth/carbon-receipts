import { describe, expect, it } from 'vitest'
import {
  accountsPerHundredDemoLogins,
  activationRate,
  analysisSuccessRate,
  failureLabel,
  niceMax,
  percent,
  qualityRows,
  shortDay,
} from './admin-logic'

describe('admin logic', () => {
  it('rounds shares and has none without a base', () => {
    expect(percent(1, 3)).toBe(33)
    expect(percent(0, 0)).toBeNull()
  })

  it('computes the success rate of photo analyses only', () => {
    expect(analysisSuccessRate({ photo_ok: 9, photo_failed: 1, manual: 50, total: 60 })).toBe(90)
    expect(analysisSuccessRate({ photo_ok: 0, photo_failed: 0, manual: 3, total: 3 })).toBeNull()
  })

  it('computes the share of accounts with at least one receipt', () => {
    expect(activationRate({ total: 8, new: 2, active: 5, activated: 6 })).toBe(75)
  })

  it('relates new accounts to demo logins as a rough indicator', () => {
    expect(
      accountsPerHundredDemoLogins({ total: 9, new: 3, active: 4, activated: 2 }, { logins: 120 }),
    ).toBe(2.5)
    expect(
      accountsPerHundredDemoLogins({ total: 9, new: 3, active: 4, activated: 2 }, { logins: 0 }),
    ).toBeNull()
  })

  it('names failure codes and keeps unknown ones readable', () => {
    expect(failureLabel('quota')).toBe('Tageskontingent der KI leer')
    expect(failureLabel('something_new')).toBe('something_new')
  })

  it('turns the quality counts into shares of all items', () => {
    const rows = qualityRows({
      items: 20,
      with_co2e: 15,
      estimated: 5,
      from_receipt: 10,
      learned: 2,
      by_user: 3,
      low_confidence: 4,
      reviewed: 20,
      corrections_learned: 1,
    })
    expect(rows.find((row) => row.label === 'Mit CO₂e-Wert')?.share).toBe(75)
    expect(rows.find((row) => row.label === 'Menge geschätzt')?.share).toBe(25)
  })

  it('rounds an axis maximum up to a clean number', () => {
    expect([0, 1, 3, 7, 12, 130, 999].map(niceMax)).toEqual([1, 1, 5, 10, 20, 200, 1000])
  })

  it('formats a day without shifting it', () => {
    expect(shortDay('2026-11-01')).toBe('01.11.')
  })
})
