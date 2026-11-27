import { describe, expect, it } from 'vitest'
import { type LegalConfig, missingLegalFields } from './legal-config'

const full: LegalConfig = {
  name: 'Max Mustermann',
  email: { user: 'max', domain: 'example.com' },
  phone: null,
  hostingRegion: 'Frankfurt (EU)',
}

describe('missingLegalFields', () => {
  it('reports empty and blank fields among the required ones', () => {
    expect(
      missingLegalFields({ ...full, name: null, hostingRegion: '  ' }, [
        'name',
        'hostingRegion',
        'email',
      ]),
    ).toEqual(['name', 'hostingRegion'])
  })

  it('ignores optional fields that are empty', () => {
    expect(missingLegalFields(full, ['name', 'email', 'hostingRegion'])).toEqual([])
  })
})
