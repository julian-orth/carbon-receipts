import type { AdminDashboard } from './schema'

export const RANGES = [7, 30, 90] as const
export type AdminRange = (typeof RANGES)[number]

/** Percent as a whole number, or null when there is nothing to divide by. */
export function percent(part: number, whole: number): number | null {
  return whole > 0 ? Math.round((part / whole) * 100) : null
}

export const formatPercent = (value: number | null) => (value === null ? '–' : `${value} %`)

/** Share of photo analyses that ended in a result instead of an error. */
export function analysisSuccessRate(analyses: AdminDashboard['analyses']): number | null {
  return percent(analyses.photo_ok, analyses.photo_ok + analyses.photo_failed)
}

/** Share of the accounts that uploaded or typed in at least one receipt. */
export function activationRate(accounts: AdminDashboard['accounts']): number | null {
  return percent(accounts.activated, accounts.total)
}

/** Rough indicator only: new accounts per 100 demo logins. The two are never linked per person. */
export function accountsPerHundredDemoLogins(
  accounts: AdminDashboard['accounts'],
  demo: AdminDashboard['demo'],
): number | null {
  return demo.logins > 0 ? Math.round((accounts.new / demo.logins) * 1000) / 10 : null
}

const FAILURE_LABEL: Record<string, string> = {
  not_a_receipt: 'Kein Kassenbon erkannt',
  unreadable: 'Nicht lesbar',
  cut_off: 'Bon abgeschnitten',
  no_items: 'Keine Positionen gefunden',
  non_food: 'Keine Lebensmittel',
  quota: 'Tageskontingent der KI leer',
  ai_unavailable: 'KI nicht erreichbar',
  no_file: 'Datei fehlt',
  unknown: 'Unbekannter Fehler',
}

export const failureLabel = (code: string) => FAILURE_LABEL[code] ?? code

/** Quality figures as shares of all recognised items. */
export function qualityRows(quality: AdminDashboard['quality']) {
  const share = (n: number) => percent(n, quality.items)
  return [
    { label: 'Mit CO₂e-Wert', n: quality.with_co2e, share: share(quality.with_co2e) },
    {
      label: 'Menge steht auf dem Bon',
      n: quality.from_receipt,
      share: share(quality.from_receipt),
    },
    {
      label: 'Menge aus früheren Korrekturen gelernt',
      n: quality.learned,
      share: share(quality.learned),
    },
    { label: 'Menge geschätzt', n: quality.estimated, share: share(quality.estimated) },
    { label: 'Menge vom Nutzer eingegeben', n: quality.by_user, share: share(quality.by_user) },
    {
      label: 'Unsicher erkannt (unter 70 %)',
      n: quality.low_confidence,
      share: share(quality.low_confidence),
    },
    { label: 'Vom Nutzer geprüft', n: quality.reviewed, share: share(quality.reviewed) },
  ]
}

const dayFormatter = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit' })
const longDayFormatter = new Intl.DateTimeFormat('de-DE', {
  weekday: 'short',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

/** "21.11." from "2026-11-21". Noon avoids a shift by the time zone. */
export const shortDay = (iso: string) => dayFormatter.format(new Date(`${iso}T12:00:00`))
export const longDay = (iso: string) => longDayFormatter.format(new Date(`${iso}T12:00:00`))

export const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0)

/** Rounds a maximum up to 1, 2, 5 or 10 times a power of ten, so the axis ticks are clean. */
export function niceMax(value: number): number {
  if (value <= 1) return 1
  const power = 10 ** Math.floor(Math.log10(value))
  return [1, 2, 5, 10].map((step) => step * power).find((candidate) => candidate >= value) ?? value
}

const PROVIDER_NAME: Record<string, string> = { gemini: 'Gemini', groq: 'Groq', mock: 'Test' }

/** "groq:qwen/qwen3" → provider "Groq", model "qwen/qwen3"; null when no AI was asked. */
export function splitProvider(value: string | null): { provider: string; model: string } | null {
  if (!value) return null
  const [name = '', ...rest] = value.split(':')
  return { provider: PROVIDER_NAME[name] ?? name, model: rest.join(':') }
}
