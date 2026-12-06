import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  verifiedAccount: vi.fn(),
  requestOpenAI: vi.fn(),
  readOpenAIText: vi.fn(),
}))
vi.mock('@/lib/etagia-access', () => ({ verifiedAccount: mocks.verifiedAccount }))
vi.mock('@/lib/ia/openai', () => ({
  requestOpenAI: mocks.requestOpenAI,
  readOpenAIText: mocks.readOpenAIText,
  friendlyOpenAIError: () => 'Service IA indisponible.',
}))

import { POST } from '@/app/api/ai-teacher-tools/route'
import { NextRequest } from 'next/server'

function request(contents: string, origin = 'https://etagia.example') {
  return new NextRequest('https://etagia.example/api/ai-teacher-tools', {
    method: 'POST',
    headers: { origin, host: 'etagia.example', 'Content-Type': 'application/json' },
    body: contents,
  })
}

const valid = JSON.stringify({ tool: 'quiz', subject: 'Les fractions', country: 'Mauritanie' })
const reserve = ['etagia_reserve_atelier_quota', { p_user: 'test-user' }]
const finalize = (p_success: boolean) => ['etagia_finalize_atelier_quota', { p_user: 'test-user', p_token: 'token-1', p_success }]
const rpc = vi.fn()

beforeEach(() => {
  vi.resetAllMocks()
  vi.stubEnv('OPENAI_API_KEY', 'unit-test')
  mocks.verifiedAccount.mockResolvedValue({ id: 'test-user', owner: false, db: { rpc } })
  rpc.mockResolvedValueOnce({ data: 'token-1', error: null }).mockResolvedValue({ data: true, error: null })
  mocks.requestOpenAI.mockResolvedValue(new Response(null))
  mocks.readOpenAIText.mockResolvedValue('Brouillon de quiz')
})
afterEach(() => vi.unstubAllEnvs())

describe('Atelier Baobab : quota de génération', () => {
  it.each(['{', '{"tool":"inconnu"}', '{"tool":"feedback","sourceText":" "}', '{"tool":"quiz","sources":[{}]}'])(
    'ne réserve rien pour une demande invalide (%s)', async (body) => {
      expect((await POST(request(body))).status).toBe(400)
      expect(rpc).not.toHaveBeenCalled()
      expect(mocks.requestOpenAI).not.toHaveBeenCalled()
    },
  )
  it('ne réserve rien si la clé IA manque', async () => {
    vi.stubEnv('OPENAI_API_KEY', '')
    expect((await POST(request(valid))).status).toBe(500)
    expect(rpc).not.toHaveBeenCalled()
  })
  it('rejette une demande externe avant la réservation', async () => {
    expect((await POST(request(valid, 'https://autre.example'))).status).toBe(403)
    expect(rpc).not.toHaveBeenCalled()
  })
  it('bloque un compte non vérifié', async () => {
    mocks.verifiedAccount.mockResolvedValue(null)
    expect((await POST(request(valid))).status).toBe(401)
    expect(rpc).not.toHaveBeenCalled()
    expect(mocks.requestOpenAI).not.toHaveBeenCalled()
  })
  it('n’appelle pas le fournisseur si aucune tentative ne peut être réservée', async () => {
    rpc.mockReset().mockResolvedValue({ data: null, error: null })
    expect((await POST(request(valid))).status).toBe(429)
    expect(rpc.mock.calls).toEqual([reserve])
    expect(mocks.requestOpenAI).not.toHaveBeenCalled()
  })
  it('libère la réservation sur erreur fournisseur', async () => {
    mocks.requestOpenAI.mockResolvedValue(new Response(null, { status: 503 }))
    expect((await POST(request(valid))).status).toBe(503)
    expect(rpc.mock.calls).toEqual([reserve, finalize(false)])
  })
  it('libère la réservation sur exception', async () => {
    mocks.requestOpenAI.mockRejectedValue(new Error('interne'))
    const res = await POST(request(valid))
    expect(res.status).toBe(500)
    expect(await res.text()).not.toContain('interne')
    expect(rpc.mock.calls).toEqual([reserve, finalize(false)])
  })
  it('libère la réservation si la réponse est vide', async () => {
    mocks.readOpenAIText.mockResolvedValue('  ')
    expect((await POST(request(valid))).status).toBe(502)
    expect(rpc.mock.calls).toEqual([reserve, finalize(false)])
  })
  it('ne livre et débite qu’une génération non vide, avec le pays choisi', async () => {
    const res = await POST(request(valid))
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ result: 'Brouillon de quiz' })
    expect(rpc.mock.calls).toEqual([reserve, finalize(true)])
    expect(JSON.stringify(mocks.requestOpenAI.mock.calls[0])).toContain('Mauritanie')
  })

  it('ne réserve ni ne débite une génération pour un lecteur vérifié actif', async () => {
    const member = { select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), maybeSingle: vi.fn().mockResolvedValue({ data: { id: 'membre-équipe' }, error: null }) }
    const from = vi.fn().mockReturnValue(member)
    mocks.verifiedAccount.mockResolvedValue({ id: 'test-user', email: 'member@example.test', owner: false, db: { from, rpc } })
    const res = await POST(request(valid))
    expect(res.status).toBe(200)
    expect(from).toHaveBeenCalledWith('etagia_team_readers')
    expect(rpc).not.toHaveBeenCalled()
    expect(mocks.requestOpenAI).toHaveBeenCalledOnce()
  })
})
