import { describe, expect, it } from 'vitest'
import { gaChoice, publicLocation, publicReferrer } from './ga4-public-policy'

const origin = 'https://etagia-academie.com'
describe('GA4 opt-in policy', () => {
  it('does not send if absent, refused, private or unconfigured', () => {
    expect(gaChoice(false, 'accepted', true)).toBe(false)
    expect(gaChoice(true, null, true)).toBe(false)
    expect(gaChoice(true, 'refused', true)).toBe(false)
    expect(gaChoice(true, 'accepted', false)).toBe(false)
    expect(gaChoice(true, 'accepted', true)).toBe(true)
  })
  it('accepts official clean public URLs only', () => {
    for (const path of ['/', '/demo-atelier-baobab', '/formation-ia-enseignants-senegal']) {
      expect(publicLocation(origin + path, path)).toBe(origin + path)
    }
    for (const path of ['/admin', '/catalogue-ia', '/profil', '/app/auth', '/studio', '/apprenant/sitoe', '/tutor', '/api/visites']) {
      expect(publicLocation(origin + path, path)).toBeNull()
    }
    for (const suffix of ['?token=redacted', '#recovery']) {
      expect(publicLocation(origin + '/' + suffix, '/')).toBeNull()
    }
    expect(publicLocation(origin + '/', '/admin')).toBeNull()
    expect(publicLocation('https://preview.vercel.app/', '/')).toBeNull()
  })
  it('accepts HTTPS source origins only, never full referrers', () => {
    expect(publicReferrer('https://www.google.com/')).toBe('https://www.google.com/')
    expect(publicReferrer(origin + '/admin')).toBe('')
    expect(publicReferrer('https://www.google.com/search?q=personal')).toBe('')
    expect(publicReferrer('https://www.google.com/#user')).toBe('')
  })
})
