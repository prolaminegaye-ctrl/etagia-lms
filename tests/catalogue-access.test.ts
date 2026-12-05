import { NextRequest } from 'next/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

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
