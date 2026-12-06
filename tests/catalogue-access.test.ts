import { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { verifiedAccount } = vi.hoisted(() => ({ verifiedAccount: vi.fn() }))
vi.mock('@/lib/etagia-access', () => ({ verifiedAccount }))
import { GET, POST, PATCH } from '@/app/api/catalogue-access/route'

const url = 'https://etagia-academie.com/api/catalogue-access'
function request(method = 'GET', body?: unknown) {
  return new NextRequest(url, {
    method,
    headers: { origin: new URL(url).origin, host: new URL(url).host, 'content-type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
}

function member(status?: 'pending' | 'denied' | 'approved') {
  const account = { id: 'test-member', email: 'member@example.test', owner: false, db: { from: vi.fn() } }
  const filters = { eq: vi.fn().mockReturnThis(), maybeSingle: vi.fn().mockResolvedValue({ data: status ? { status } : null, error: null }) }
  account.db.from.mockReturnValue({ select: vi.fn().mockReturnValue(filters) })
  verifiedAccount.mockResolvedValue(account)
  return account
}

beforeEach(() => verifiedAccount.mockReset())

describe('catalogue IA : compte et approbation', () => {
  it('refuse la lecture et les demandes anonymes', async () => {
    verifiedAccount.mockResolvedValue(null)
    for (const response of [await GET(request()), await POST(request('POST'))]) {
      expect(response.status).toBe(403)
      expect(Object.keys(await response.json())).toEqual(['error'])
    }
  })

  it.each([undefined, 'pending', 'denied'] as const)('ne divulgue aucun cours pour le statut %s', async (status) => {
    member(status)
    const response = await GET(request())
    expect(await response.json()).toEqual({ status: status ?? 'new' })
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  })

  it('communique les cours à un membre approuvé', async () => {
    member('approved')
    const response = await GET(request())
    const body = await response.json()
    expect(body.status).toBe('approved')
    expect(body.modules.length).toBeGreaterThan(0)
    expect(body).not.toHaveProperty('requests')
  })

  it('refuse une décision même si le membre possède déjà un accès', async () => {
    const account = member('approved')
    const response = await PATCH(request('PATCH', { userId: 'target-user', status: 'approved' }))
    expect(response.status).toBe(403)
    expect(verifiedAccount).toHaveBeenCalledOnce()
    expect(account.db.from).not.toHaveBeenCalled()
  })

  it('laisse un propriétaire validé statuer sur la demande', async () => {
    const maybeSingle = vi.fn().mockResolvedValue({ data: { status: 'approved' }, error: null })
    const query = { update: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), select: vi.fn().mockReturnThis(), maybeSingle }
    verifiedAccount.mockResolvedValue({ id: 'test-owner', owner: true, db: { from: vi.fn().mockReturnValue(query) } })
    const response = await PATCH(request('PATCH', { userId: 'target-user', status: 'approved' }))
    expect(response.status).toBe(200)
    expect(query.eq).toHaveBeenCalledWith('user_id', 'target-user')
    expect(await response.json()).toEqual({ status: 'approved' })
  })
})

describe('catalogue IA : extrait temporaire sans droit supplémentaire', () => {
  const startsAt = '2029-01-02T10:00:00Z'
  const startMs = Date.parse(startsAt)
  const endMs = startMs + 48 * 60 * 60 * 1000
  beforeEach(() => {
    vi.stubEnv('ETAGIA_CATALOGUE_PILOT_EXCERPT_202612', JSON.stringify({
      opensAt: startsAt, formation: 'Formation test', title: 'Extrait test', objective: 'Vérifier une hypothèse',
      concepts: [{ term: 'Test', lesson: 'Une explication' }], case: 'Cas fictif', question: 'Que conclure ?', solution: 'Un corrigé',
    }))
  })
  afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks() })

  it('ne révèle rien aux visiteurs anonymes même pendant la fenêtre', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(startMs)
    verifiedAccount.mockResolvedValue(null)
    const result = await GET(request())
    expect(result.status).toBe(403)
    expect(await result.json()).toEqual({ error: 'Accès non autorisé.' })
  })
  it.each([startMs, endMs - 1])('montre uniquement les fiches et l’extrait pendant la fenêtre (%s)', async now => {
    vi.spyOn(Date, 'now').mockReturnValue(now)
    member('pending')
    const result = await GET(request())
    const body = await result.json()
    expect(result.headers.get('cache-control')).toBe('private, no-store')
    expect(body.status).toBe('pending')
    expect(body.preview.closesAt).toBe(endMs)
    expect(body.preview.cards).toHaveLength(13)
    expect(Object.keys(body.preview.cards[0]).sort()).toEqual(['duration', 'objective', 'theme', 'title']
    )
    expect(body.preview.cards.every((card: { objective: string }) => card.objective.length > 0)).toBe(true)
    expect(body.preview.sample.solution).toBe('Un corrigé')
    expect(body).not.toHaveProperty('links')
    expect(body).not.toHaveProperty('modules')
    expect(body).not.toHaveProperty('requests')
  })
  it.each([startMs - 1, endMs, endMs + 1])('restaure l’accès habituel hors fenêtre (%s)', async now => {
    vi.spyOn(Date, 'now').mockReturnValue(now)
    member()
    expect(await (await GET(request())).json()).toEqual({ status: 'new' })
  })
  it('charge l’extrait du service privé sans transmettre l’identité du membre', async () => {
    const sample = JSON.parse(process.env.ETAGIA_CATALOGUE_PILOT_EXCERPT_202612 ?? '')
    vi.stubEnv('ETAGIA_CATALOGUE_PILOT_EXCERPT_202612', '')
    vi.spyOn(Date, 'now').mockReturnValue(startMs)
    const account = member()
    const invoke = vi.fn().mockResolvedValue({ data: sample, error: null })
    verifiedAccount.mockResolvedValue({ ...account, db: { ...account.db, functions: { invoke } } })
    const body = await (await GET(request())).json()
    expect(body.preview.sample.solution).toBe('Un corrigé')
    expect(body).not.toHaveProperty('links')
    expect(invoke).toHaveBeenCalledWith('etagia-catalogue-pilote', {
      method: 'GET', signal: expect.any(AbortSignal),
    })
  })
  it('garde le catalogue fermé en cas de configuration absente', async () => {
    vi.stubEnv('ETAGIA_CATALOGUE_PILOT_EXCERPT_202612', '')
    member()
    expect(await (await GET(request())).json()).toEqual({ status: 'new' })
  })
})
