import { describe, expect, it } from 'vitest'
import { recoveryRedirectUrl } from '@/lib/auth/recoveryRedirect'

describe('recoveryRedirectUrl', () => {
  it('garde les domaines connus de Supabase', () => {
    expect(recoveryRedirectUrl('https://etagia-academie.com')).toBe('https://etagia-academie.com/auth/reinitialiser')
    expect(recoveryRedirectUrl('https://www.etagia-academie.com')).toBe('https://www.etagia-academie.com/auth/reinitialiser')
    expect(recoveryRedirectUrl('https://etagia-lms-hxy8-lamine-s-projects1.vercel.app')).toBe('https://etagia-lms-hxy8-lamine-s-projects1.vercel.app/auth/reinitialiser')
    expect(recoveryRedirectUrl('https://etagia-git-fix-x-lms-hxy8-lamine-s-projects1.vercel.app')).toBe('https://etagia-git-fix-x-lms-hxy8-lamine-s-projects1.vercel.app/auth/reinitialiser')
  })

  it('retombe sur le domaine officiel pour une adresse inconnue (jamais vers Qualiodit)', () => {
    const officiel = 'https://etagia-academie.com/auth/reinitialiser'
    expect(recoveryRedirectUrl('https://etagia-lms-hxy8.vercel.app')).toBe(officiel)
    expect(recoveryRedirectUrl('http://localhost:3000')).toBe(officiel)
    expect(recoveryRedirectUrl('https://etagia-academie.com.evil.example')).toBe(officiel)
    expect(recoveryRedirectUrl('http://etagia-academie.com')).toBe(officiel)
    expect(recoveryRedirectUrl('n importe quoi')).toBe(officiel)
  })
})
