import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { gunzipSync } from 'node:zlib'
import { GET } from '@/app/api/modules/ia-responsable-unesco/route'
import { buildUnescoFrame } from '@/lib/modules/unesco-v5-frame'

const { identify, isReader, digest } = vi.hoisted(() => ({ identify: vi.fn(), isReader: vi.fn(), digest: vi.fn() }))
vi.mock('@/lib/serverAuth', () => ({ identiteDeLaRequete: identify }))
vi.mock('@/lib/equipe/access', () => ({ isTeamReader: isReader }))
vi.mock('node:crypto', () => ({ createHash: () => ({ update: () => ({ digest }) }) }))

const doc = '<!DOCTYPE html><html><head><title>Ancien titre</title></head><body>\nconst MOD=oldValue;\n</body></html>'
const sample = new Blob([doc.padEnd(4611253)])
const request = (mode = 'app') => new NextRequest('https://etagia-academie.com/api/modules/ia-responsable-unesco?mode=' + mode)
function account(status?: string, owner = false) {
  const download = vi.fn().mockResolvedValue({ data: sample, error: null })
  identify.mockResolvedValue({
    id: '550e8400-e29b-41d4-a716-446655440000', owner, email: 'personne@example.com',
    client: { storage: { from: vi.fn(() => ({ download })) }, from: vi.fn(() => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: status ? { status } : null, error: null }) }) }),
    })) },
  })
  return download
}
beforeEach(() => {
  vi.clearAllMocks()
  identify.mockResolvedValue(null)
  isReader.mockResolvedValue(false)
  digest.mockReturnValue('0c4c3cac468ddddf9b44a979304608fa07623315777751243190640a3a85e52d')
})
describe('V5 privée', () => {
  it('refuse une session absente et un parcours invalide', async () => {
    const denied = await GET(request())
    expect(denied.status).toBe(401)
    expect(denied.headers.get('cache-control')).toContain('no-store')
    expect((await GET(request('other'))).status).toBe(400)
  })
  it.each([undefined, 'pending', 'denied'])('ne lit pas le fichier pour le statut %s', async (status) => {
    const download = account(status)
    expect((await GET(request())).status).toBe(403)
    expect(download).not.toHaveBeenCalled()
  })
  it.each([['app', 'approved', false], ['ens', undefined, true]] as const)('sert un seul parcours %s aux comptes autorisés', async (mode, status, owner) => {
    const download = account(status, owner)
    const result = await GET(request(mode))
    expect(result.status).toBe(200)
    expect(download).toHaveBeenCalledWith('ia-responsable-v5.html')
    const html = gunzipSync(Buffer.from(await result.arrayBuffer())).toString()
    expect(html).toContain('Initiation à l’utilisation responsable de l’IA : le référentiel UNESCO')
    expect(html).toContain('const MOD="'+mode+'";')
    expect(result.headers.get('cache-control')).toContain('no-store')
  })
  it('autorise un lecteur de l’équipe, mais refuse un fichier sans intégrité vérifiée', async () => {
    account()
    isReader.mockResolvedValue(true)
    digest.mockReturnValueOnce('unexpected')
    expect((await GET(request())).status).toBe(503)
    expect((await GET(request())).status).toBe(200)
  })
  it('isole la reprise du cours et protège le contenu HTML contre une date ou note saisie', () => {
    const frame = buildUnescoFrame(doc, 'test-key', '{"notes":"</script>$&"}', 'channel')
    expect(frame).toContain("connect-src 'none'")
    expect(frame).toContain('\\u003c/script>$&')
    expect(frame.match(/<head>/g)).toHaveLength(1)
  })
})
