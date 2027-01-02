import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { gzipSync, gunzipSync } from 'node:zlib'
let GET: typeof import('@/app/api/modules/ia-responsable-unesco/route').GET
import { buildUnescoFrame } from '@/lib/modules/unesco-v5-frame'

const { identify, isReader, digest } = vi.hoisted(() => ({ identify: vi.fn(), isReader: vi.fn(), digest: vi.fn() }))
vi.mock('@/lib/serverAuth', () => ({ identiteDeLaRequete: identify }))
vi.mock('@/lib/equipe/access', () => ({ isTeamReader: isReader }))
vi.mock('node:crypto', () => ({ createHash: () => ({ update: () => ({ digest }) }) }))

const doc = '<!DOCTYPE html><html><head><title>Ancien titre</title></head><body>\nconst MOD=oldValue;\n</body></html>'
const sample = gzipSync(doc.padEnd(32718821))
const request = (mode = 'app') => new NextRequest('https://etagia-academie.com/api/modules/ia-responsable-unesco?mode=' + mode)
const stored = vi.fn()
function account(status?: string, owner = false) {
  const download = vi.fn(async (start: number) => ({
    data: Array.from({ length: 10 }, (_, j) => ({
      part: start + j, payload: start + j === 0 ? sample.toString('base64') : '',
    })), error: null,
  }))
  identify.mockResolvedValue({
    id: '550e8400-e29b-41d4-a716-446655440000', owner, email: 'personne@example.com',
    client: { storage: { from: () => ({ download: stored }) }, from: vi.fn((name: string) => name === 'etagia_unesco_v55_parts' ? { select: () => ({ order: () => ({ range: download }) }) } : ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: status ? { status } : null, error: null }) }) }),
    })) },
  })
  return download
}
beforeEach(async () => {
  vi.resetModules()
  GET = (await import('@/app/api/modules/ia-responsable-unesco/route')).GET
  vi.clearAllMocks()
  stored.mockResolvedValue({ data: null, error: { message: 'Object not found' } })
  identify.mockResolvedValue(null)
  isReader.mockResolvedValue(false)
  digest.mockReturnValue('62f8c27de49732ac74a4ec8f298087533a62119c54f1a17c309f80a4aee7336f')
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
    expect(download).toHaveBeenCalledTimes(6)
    expect(result.headers.get('x-etagia-module-version')).toBe('5.5')
    const html = gunzipSync(Buffer.from(await result.arrayBuffer())).toString()
    expect(html).toContain('Initiation à l’utilisation responsable de l’IA : le référentiel UNESCO')
    expect(html).toContain('const MOD="'+mode+'";')
    const repeat = await GET(request(mode))
    expect(repeat.status).toBe(200)
    await repeat.body?.cancel()
    expect(download).toHaveBeenCalledTimes(6)
    account('denied', false)
    expect((await GET(request(mode))).status).toBe(403)
    expect(result.headers.get('cache-control')).toContain('no-store')
  })
  it('autorise un lecteur de l’équipe, mais refuse un fichier sans intégrité vérifiée', async () => {
    account()
    isReader.mockResolvedValue(true)
    digest.mockReturnValueOnce('unexpected')
    expect((await GET(request())).status).toBe(503)
    expect((await GET(request())).status).toBe(200)
  })
  it('sert la V5.6 privée sans lire la V5.5, et seulement après autorisation', async () => {
    const v56 = gzipSync(doc.padEnd(34525789))
    stored.mockResolvedValue({ data: new Blob([new Uint8Array(v56)]), error: null })
    account('pending')
    expect((await GET(request())).status).toBe(403)
    expect(stored).not.toHaveBeenCalled()
    digest.mockReturnValue('6b997c7380e15440545c75b7c5ecadd3c168f5f8a5e012dd32932ff8de992d72')
    const parts = account('approved')
    const result = await GET(request('ens'))
    expect(result.status).toBe(200)
    expect(result.headers.get('x-etagia-module-version')).toBe('5.6')
    expect(parts).not.toHaveBeenCalled()
    expect(gunzipSync(Buffer.from(await result.arrayBuffer())).toString()).toContain('const MOD="ens";')
  })
  it('revient à la V5.5 si la V5.6 est altérée, puis la retente', async () => {
    stored.mockResolvedValue({ data: new Blob(['altéré']), error: null })
    account('approved')
    const result = await GET(request())
    expect(result.headers.get('x-etagia-module-version')).toBe('5.5')
    await result.body?.cancel()
    await (await GET(request())).body?.cancel()
    expect(stored).toHaveBeenCalledTimes(1)
    const now = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 6 * 60 * 1000)
    await (await GET(request())).body?.cancel()
    expect(stored).toHaveBeenCalledTimes(2)
    now.mockRestore()
  })
  it('isole la reprise du cours et protège le contenu HTML contre une date ou note saisie', () => {
    const frame = buildUnescoFrame(doc, 'test-key', '{"notes":"</script>$&"}', 'channel')
    expect(frame).toContain("connect-src 'none'")
    expect(frame).toContain('\\u003c/script>$&')
    expect(frame.match(/<head>/g)).toHaveLength(1)
  })
})
