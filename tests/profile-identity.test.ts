import { afterEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { exigerAdmin } from '@/lib/serverAuth'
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

  afterEach(() => vi.unstubAllEnvs())
  function roleFixture(role: string, verified = true, email = 'personne@example.test') {
    sessionFixture.getUser.mockResolvedValue({
      data: { user: { id: 'membre-fictif', email, email_confirmed_at: verified ? '2026-01-01' : null } }, error: null,
    })
    sessionFixture.memberById.mockReturnValue({ maybeSingle: async () => ({ data: { role } }) })
  }

  it('autorise un administrateur confirmé par le serveur', async () => {
    roleFixture('admin')
    expect(await estRequeteAdmin(request)).toBe(true)
    expect(await exigerAdmin(request)).toHaveProperty('identite')
  })

  it('ne reconnaît pas un libellé super_admin non attribué comme propriétaire', async () => {
    roleFixture('super_admin')
    expect(await estRequeteAdmin(request)).toBe(false)
  })

  it('conserve le propriétaire vérifié et ne reconnaît pas un ancien e-mail de secours seul', async () => {
    vi.stubEnv('ETAGIA_OWNER_EMAILS', 'owner@example.test')
    roleFixture('apprenant', true, 'owner@example.test')
    expect(await estRequeteAdmin(request)).toBe(true)
    roleFixture('lecteur', true, 'admin@etagia-academie.com')
    expect(await estRequeteAdmin(request)).toBe(false)
  })

  it('refuse un rôle admin non vérifié et les anciennes clés hors session', async () => {
    roleFixture('admin', false)
    expect(await estRequeteAdmin(request)).toBe(false)
    vi.stubEnv('ADMIN_TOKEN', 'cle-de-recette')
    const legacy = new NextRequest('https://etagia.example.test/api/admin/factures', {
      headers: { 'x-admin-token': 'cle-de-recette' },
    })
    expect(await estRequeteAdmin(legacy)).toBe(false)
  })
})
