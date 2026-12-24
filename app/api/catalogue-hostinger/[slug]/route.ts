import { createHash } from 'node:crypto'
import { gunzipSync } from 'node:zlib'
import type { NextRequest } from 'next/server'
import { identiteDeLaRequete } from '@/lib/serverAuth'
import { isTeamReader } from '@/lib/equipe/access'
import { isHostingerCatalogueSlug, hostingerCatalogue } from '@/lib/hostinger-catalogue'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
const headers = { 'Cache-Control':'private, no-store, max-age=0', 'X-Robots-Tag':'noindex, nofollow', Vary:'Authorization' }
const fail = (status: number, error: string) => Response.json({error}, {status,headers})
export async function GET(request: NextRequest, { params }: { params: Promise<{slug:string}> }) {
  try {
    const {slug} = await params
    if (!isHostingerCatalogueSlug(slug)) return fail(404, 'Formation inconnue.')
    const identity = await identiteDeLaRequete(request, true)
    if (!identity?.email) return fail(401, 'Connexion requise.')
    if (!identity.owner && !await isTeamReader({id:identity.id,email:identity.email.trim().toLowerCase(),db:identity.client})) {
      const {data,error} = await identity.client.from('etagia_catalogue_access').select('status').eq('user_id',identity.id).maybeSingle()
      if (error) return fail(503, 'Accès momentanément indisponible.')
      if (data?.status !== 'approved') return fail(403, 'Accès au catalogue requis.')
    }
    const {data,error} = await identity.client.functions.invoke('etagia-catalogue-hostinger-v1',{method:'POST',body:{slug},signal:AbortSignal.timeout(20000)})
    if(error || typeof data?.gzip !== 'string' || data.gzip.length>2000000) return fail(503,'Formation momentanément indisponible.')
    const course = hostingerCatalogue[slug]
    const gzip = Buffer.from(data.gzip,'base64')
    const bytes=gunzipSync(gzip,{maxOutputLength:course.bytes})
    if(bytes.length!==course.bytes || createHash('sha256').update(bytes).digest('hex')!==course.sha256) return fail(503,'Formation momentanément indisponible.')
    return new Response(new Uint8Array(gzip),{headers:{...headers,'Content-Type':'text/html; charset=utf-8','Content-Encoding':'gzip','X-Etagia-Storage-Scope':identity.id,'Content-Security-Policy':"default-src 'none'; sandbox"}})
  } catch { return fail(503,'Formation momentanément indisponible.') }
}
