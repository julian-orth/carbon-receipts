/**
 * Details the operator has to fill in before the site goes public (Impressum, privacy notice).
 * `null` renders as a visible placeholder on the page – nothing here is invented.
 * Checklist: docs/deploy.md.
 */
export type LegalConfig = {
  name: string | null
  /** Split so that the address never appears in one piece in the bundle (decision 044). */
  email: { user: string; domain: string } | null
  phone: string | null
  /** Region of the Supabase project, e.g. "Frankfurt (EU)". */
  hostingRegion: string | null
}

export const LEGAL: LegalConfig = {
  name: 'Julian Orth',
  email: { user: 'kontakt', domain: 'julianorth.de' },
  phone: null,
  hostingRegion: 'Frankfurt (EU)',
}

/** Fields still empty – used for the warning on the legal pages. */
export function missingLegalFields(config: LegalConfig, required: (keyof LegalConfig)[]) {
  return required.filter((key) => {
    const value = config[key]
    return typeof value === 'string' ? !value.trim() : !value
  })
}
