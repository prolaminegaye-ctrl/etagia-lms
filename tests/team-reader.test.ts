import { NextRequest } from 'next/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { verifiedAccount } = vi.hoisted(() => ({ verifiedAccount: vi.fn() }))
vi.mock('@/lib/etagia-access', () => ({ verifiedAccount }))
import { GET, POST } from '@/app/api/equipe/route'
import { GET as GET_CATALOGUE, PATCH as PATCH_CATALOGUE } from '@/app/api/catalogue-access/route'

const host = 'etagia.example'
const origin = 'https://' + host
const id = 'a4d972de-e44e-470f-943f-d6585b4db0b4'
const email = 'reader@example.test'
const teamTable = 'etagia_team_readers'
function request(query = '', body?: unknown, requestOrigin = origin, path = '/api/equipe', method = 'POST') {
  return new NextRequest(origin + path + query, {
    method: body === undefined ? 'GET' : method,
    headers: { origin: requestOrigin, host, 'content-type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
}
function chain() {
  const b = {
    select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), is: vi.fn().mockReturnThis(),
    gt: vi.fn().mockReturnThis(), in: vi.fn().mockReturnThis(), or: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(), update: vi.fn().mockReturnThis(), order: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue({ data: [], error: null }),
    range: vi.fn().mockResolvedValue({ data: [], error: null, count: 0 }),
    single: vi.fn().mockResolvedValue({ data: null, error: null }),
    maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
  }
  return b
}
function account({ reader = false, owner = false } = {}) {
  const team = chain()
  const records = chain()
  if (reader) team.maybeSingle.mockResolvedValue({ data: { id }, error: null })
  const from = vi.fn((table: string) => table === teamTable ? team : records)
  verifiedAccount.mockResolvedValue({ id, email, owner, db: { from } })
  return { team, records, from }
}

beforeEach(() => verifiedAccount.mockReset())

describe('Équipe EtagIA en lecture seule', () => {
  it('refuse la lecture et les écritures sans compte valide', async () => {
    verifiedAccount.mockResolvedValue(null)
    expect((await GET(request('?section=commandes'))).status).toBe(403)
    expect((await POST(request('', { action: 'accepter' }))).status).toBe(403)
  })

  it('refuse la consultation à un membre non invité ou retiré sans lire les données', async () => {
    const { from, team } = account()
    expect((await GET(request('?section=factures'))).status).toBe(403)
    expect(from).toHaveBeenCalledOnce()
    expect(from).toHaveBeenCalledWith(teamTable)
    expect(team.eq.mock.calls).toEqual([['user_id', id], ['email', email], ['state', 'active']])
  })

  it('ne donne que les colonnes d’affichage de la rubrique permise', async () => {
    const { from, records } = account({ reader: true })
    records.range.mockResolvedValue({ data: [{ item_title: 'Formation', amount_fcfa: 100, transaction_ref: 'TEST', payer_phone: 'TEST' }], error: null, count: 36 })
    const response = await GET(request('?section=commandes&page=2'))
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(from).toHaveBeenCalledWith('orders')
    expect(records.range).toHaveBeenCalledWith(30, 59)
    const data = await response.json()
    expect(data.pages).toBe(2)
    expect(data.rows[0]).toMatchObject({ item_title: 'Formation', amount_fcfa: 100 })
    expect(data.rows[0]).not.toHaveProperty('transaction_ref')
    expect(data.rows[0]).not.toHaveProperty('payer_phone')
  })

  it('n’autorise aucune table saisie librement', async () => {
    const { from } = account({ reader: true })
    expect((await GET(request('?section=profiles'))).status).toBe(400)
    expect(from).toHaveBeenCalledOnce()
    expect(from).toHaveBeenCalledWith(teamTable)
  })

  it('réserve la gestion et l’annuaire d’invitations au propriétaire', async () => {
    const { team } = account({ reader: true })
    expect(await (await GET(request('?gestion=1'))).json()).toEqual({ access: 'reader' })
    expect((await POST(request('', { action: 'inviter', name: 'Test', email }))).status).toBe(403)
    expect((await POST(request('', { action: 'retirer', id }))).status).toBe(403)
    expect(team.insert).not.toHaveBeenCalled()
    expect(team.update).not.toHaveBeenCalled()
  })

  it('enregistre une vraie invitation mais sans droit actif ni compte créé', async () => {
    const { team } = account({ owner: true })
    team.single.mockResolvedValue({ data: { id, state: 'pending' }, error: null })
    const req = request('', { action: 'inviter', name: ' Test ', email: 'AUTRE@example.test' })
    expect((await POST(req)).status).toBe(201)
    expect(team.insert).toHaveBeenCalledWith(expect.objectContaining({ email: 'autre@example.test', name: 'Test', state: 'pending', user_id: null }))
  })

  it('lie l’acceptation à l’identité vérifiée et non à une adresse fournie', async () => {
    const { team } = account()
    expect((await POST(request('', { action: 'accepter', email: 'other@example.test' }))).status).toBe(400)
    expect(team.update).not.toHaveBeenCalled()
    team.maybeSingle.mockResolvedValue({ data: { id }, error: null })
    expect(await (await POST(request('', { action: 'accepter' }))).json()).toEqual({ access: 'reader' })
    expect(team.update).toHaveBeenCalledWith(expect.objectContaining({ state: 'active', user_id: id }))
    expect(team.eq.mock.calls).toEqual([['email', email], ['state', 'pending']])
    expect(team.gt).toHaveBeenCalledWith('expires_at', expect.any(String))
  })

  it('permet au propriétaire de révoquer sans supprimer le compte ni donner de rôle Admin', async () => {
    const { team, from } = account({ owner: true })
    team.maybeSingle.mockResolvedValue({ data: { id, state: 'revoked' }, error: null })
    expect((await POST(request('', { action: 'retirer', id }))).status).toBe(200)
    expect(team.update).toHaveBeenCalledWith(expect.objectContaining({ state: 'revoked', user_id: null }))
    expect(from).toHaveBeenCalledOnce()
    expect(from).toHaveBeenCalledWith(teamTable)
  })

  it('ouvre le catalogue en lecture seule sans donner accès à son administration', async () => {
    const { from } = account({ reader: true })
    const response = await GET_CATALOGUE(request('', undefined, origin, '/api/catalogue-access'))
    const body = await response.json()
    expect(body.status).toBe('team_reader')
    expect(body.modules.length).toBeGreaterThan(0)
    expect(body).not.toHaveProperty('requests')
    expect((await PATCH_CATALOGUE(request('', { userId: id, status: 'approved' }, origin, '/api/catalogue-access', 'PATCH'))).status).toBe(403)
    expect(from).toHaveBeenCalledOnce()
    expect(from).toHaveBeenCalledWith(teamTable)
  })

  it('refuse un formulaire provenant d’un autre site avant appel à la base', async () => {
    account({ owner: true })
    expect((await POST(request('', { action: 'retirer', id }, 'https://other.example'))).status).toBe(403)
    expect(verifiedAccount).not.toHaveBeenCalled()
  })
})
