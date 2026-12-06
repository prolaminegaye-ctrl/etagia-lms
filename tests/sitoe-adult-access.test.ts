import { beforeEach, describe, expect, it, vi } from 'vitest'

const { getUser, rpc, isVerifiedOwner, from } = vi.hoisted(() => ({ getUser: vi.fn(), rpc: vi.fn(), isVerifiedOwner: vi.fn(), from: vi.fn() }))
vi.mock('@/lib/serverAuth', () => ({ clientService: () => ({ auth: { getUser }, rpc, from }) }))
vi.mock('@/lib/owner-account', () => ({ isVerifiedOwner }))
import { aiQuotaGuard } from '@/lib/etagia-access'

const ask = new Request('https://etagia.example/api/sitoe', { headers: { authorization: 'Bearer fixture' } })
const mockAccount = (app_metadata: Record<string, unknown> = {}, user_metadata: Record<string, unknown> = {}) => {
  getUser.mockResolvedValue({
    data: { user: { id: 'fixture', email: 'fixture@example.test', email_confirmed_at: 'fixture', app_metadata, user_metadata } }, error: null,
  })
}

beforeEach(() => {
  getUser.mockReset()
  from.mockReset()
  rpc.mockReset().mockResolvedValue({ data: true, error: null })
  isVerifiedOwner.mockReset().mockReturnValue(false)
})

describe('Sitoë : majorité contrôlée par le serveur', () => {
  it.each([undefined, false, 'true', 1])('refuse la valeur %s même si déclarée par le membre', async value => {
    mockAccount({ sitoe_adult_verified: value }, { sitoe_adult_verified: true })
    expect((await aiQuotaGuard(ask, 'sitoe'))?.status).toBe(403)
    expect(rpc).not.toHaveBeenCalled()
  })
  it('ne traite pas un compte propriétaire comme adulte sans contrôle', async () => {
    isVerifiedOwner.mockReturnValue(true)
    mockAccount()
    expect((await aiQuotaGuard(ask, 'sitoe'))?.status).toBe(403)
  })
  it('applique le quota Sitoë à un compte adulte vérifié', async () => {
    mockAccount({ sitoe_adult_verified: true })
    expect(await aiQuotaGuard(ask, 'sitoe')).toBeNull()
    expect(rpc).toHaveBeenCalledWith('etagia_consume_ai_quota', { p_user: 'fixture', p_feature: 'sitoe', p_limit: 5 })
  })
  it('ne modifie pas l’accès à Kocc Barma', async () => {
    mockAccount()
    expect(await aiQuotaGuard(ask, 'tutor')).toBeNull()
  })
})

describe('Exemption d’équipe pour le quota quotidien', () => {
  function membership(data: unknown, error: unknown = null) {
    const query = { select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), maybeSingle: vi.fn().mockResolvedValue({ data, error }) }
    from.mockReturnValue(query)
    return query
  }
  it.each(['studio', 'course', 'tutor', 'market', 'voice', 'sitoe'] as const)('ne débite pas le quota %s pour un lecteur actif', async feature => {
    mockAccount({ sitoe_adult_verified: true })
    const lookup = membership({ id: 'membre-équipe' })
    expect(await aiQuotaGuard(ask, feature)).toBeNull()
    expect(from).toHaveBeenCalledWith('etagia_team_readers')
    expect(lookup.eq.mock.calls).toEqual([['user_id', 'fixture'], ['email', 'fixture@example.test'], ['state', 'active']])
    expect(rpc).not.toHaveBeenCalled()
  })
  it('ne substitue pas les droits d’équipe à la vérification adulte de Sitoë', async () => {
    mockAccount()
    membership({ id: 'membre-équipe' })
    expect((await aiQuotaGuard(ask, 'sitoe'))?.status).toBe(403)
    expect(from).not.toHaveBeenCalled()
    expect(rpc).not.toHaveBeenCalled()
  })
  it('garde le quota d’un compte sans accès équipe valide', async () => {
    mockAccount({}, { team_reader: true })
    membership(null)
    rpc.mockResolvedValue({ data: false, error: null })
    expect((await aiQuotaGuard(ask, 'studio'))?.status).toBe(429)
    expect(rpc).toHaveBeenCalledOnce()
  })
})
