import { describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { estRequeteAdmin } from '@/lib/adminAuth'
import { verifiedProfileIdentity } from '@/app/profil/identity'

describe('Identité dans le profil EtagIA', () => {
  const account = { id: 'membre-fictif', email: 'membre@example.test', email_confirmed_at: '2026-01-01' }

  it('n’affiche que les informations du compte vérifié qui est présenté', () => {
    const first = verifiedProfileIdentity({ ...account, user_metadata: { prenom: ' Fatou ', nom: ' Diallo ' } })
    const second = verifiedProfileIdentity({ ...account, id: 'autre-membre', email: 'autre@example.test' })
    expect(first).toEqual({ id: account.id, email: account.email, name: 'Fatou Diallo', space: 'apprenant' })
    expect(second).toEqual({ id: 'autre-membre', email: 'autre@example.test', name: null, space: 'apprenant' })
  })

  it('ne déduit aucun statut d’administration de données modifiables par le membre', () => {
    const profile = verifiedProfileIdentity({ ...account, user_metadata: { role: 'admin', statut: 'admin' } })
    expect(profile?.space).toBe('apprenant')
  })

  it('préserve la navigation formateur comme préférence d’affichage', () => {
    const profile = verifiedProfileIdentity({ ...account, user_metadata: { statut: 'formateur', full_name: 'Membre test' } })
    expect(profile?.space).toBe('formateur')
    expect(profile?.name).toBe('Membre test')
  })

  it('ne renvoie pas d’identité à partir d’un compte absent ou non vérifié', () => {
    expect(verifiedProfileIdentity(null)).toBeNull()
    expect(verifiedProfileIdentity({ ...account, email_confirmed_at: null })).toBeNull()
    expect(verifiedProfileIdentity({ ...account, email: '' })).toBeNull()
  })
})

const sessionFixture = vi.hoisted(() => ({ getUser: vi.fn(), memberById: vi.fn() }))
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    auth: { getUser: sessionFixture.getUser },
    from: () => ({ select: () => ({ eq: sessionFixture.memberById }) }),
  }),
}))

describe('Autorisation administrative indépendante du profil affiché', () => {
  const request = new NextRequest('https://etagia.example.test/api/admin/users', {
    headers: { authorization: 'Bearer session-de-test' },
  })

  it('refuse la session d’un membre ordinaire même si un rôle admin est affiché dans ses métadonnées', async () => {
    sessionFixture.getUser.mockResolvedValue({
      data: { user: { id: 'membre-fictif', email: 'membre@example.test', email_confirmed_at: '2026-01-01', user_metadata: { statut: 'admin' } } },
      error: null,
    })
    sessionFixture.memberById.mockReturnValue({ maybeSingle: async () => ({ data: { role: 'learner' } }) })
    expect(await estRequeteAdmin(request)).toBe(false)
    expect(sessionFixture.memberById).toHaveBeenCalledWith('id', 'membre-fictif')
  })
})
