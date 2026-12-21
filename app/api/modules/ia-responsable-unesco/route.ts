import { createHash } from 'node:crypto'
import { gzipSync, gunzipSync } from 'node:zlib'
import type { NextRequest } from 'next/server'
import { identiteDeLaRequete } from '@/lib/serverAuth'
import { isTeamReader } from '@/lib/equipe/access'
import { UNESCO_TITLE } from '@/lib/modules/unesco-v5'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Bounded to two versions per server instance, invalidated on redeploy.
const courses = new Map<'app' | 'ens', Promise<Buffer>>()

const privateHeaders = {
  'Cache-Control': 'private, no-store, max-age=0',
  'X-Robots-Tag': 'noindex, nofollow',
  Vary: 'Authorization',
}

const text = (error: string, status: number) => Response.json({ error }, { status, headers: privateHeaders })
const deny = () => text('Accès au catalogue requis.', 403)
const unavailable = () => text('Le module est momentanément indisponible.', 503)

export async function GET(request: NextRequest) {
  const mode = request.nextUrl.searchParams.get('mode')
  if (mode !== 'app' && mode !== 'ens') return text('Parcours inconnu.', 400)
  try {
    const identity = await identiteDeLaRequete(request, true)
    if (!identity?.email) return text('Connexion avec une adresse vérifiée requise.', 401)

    if (!identity.owner && !await isTeamReader({ id: identity.id, email: identity.email.trim().toLowerCase(), db: identity.client })) {
      const { data, error } = await identity.client.from('etagia_catalogue_access')
        .select('status').eq('user_id', identity.id).maybeSingle()
      if (error) return unavailable()
      if (data?.status !== 'approved') return deny()
    }

    // Only immutable course bytes are shared. Access and scope are checked for every request.
    let pending = courses.get(mode)
    if (!pending) {
      const prepare = async () => {
        // Only the service client can read the parts, after catalogue authorization.
        const groups = await Promise.all(Array.from({ length: 6 }, async (_, i) => {
          const { data, error } = await identity.client.from('etagia_unesco_v55_parts')
            .select('part,payload').order('part').range(i * 10, i * 10 + 9)
          if (error || !data || data.length !== 10) throw new Error('Parties manquantes')
          return data.map((row, j) => {
            if (row.part !== i * 10 + j) throw new Error('Ordre incorrect')
            return Buffer.from(row.payload, 'base64')
          })
        }))
        const packed = Buffer.concat(groups.flat())
        if (createHash('sha256').update(packed).digest('hex') !== '62f8c27de49732ac74a4ec8f298087533a62119c54f1a17c309f80a4aee7336f') throw new Error('Module invalide')
        const bytes = gunzipSync(packed, { maxOutputLength: 32718821 })
        if (bytes.length !== 32718821) throw new Error('Module invalide')
        const label = mode === 'ens' ? 'Formateur' : 'Apprenant'
        const html = bytes.toString('utf8')
          .replace(/<title>[^<]*<\/title>/, '<title>' + UNESCO_TITLE + ' · ' + label + '</title>')
          .replace(/^const MOD=.*$/m, 'const MOD='+JSON.stringify(mode)+';')
          .replace(/document.title=CFG.mod.replace\([^;]+;/, 'document.title='+JSON.stringify(UNESCO_TITLE+' · '+label)+';')
          .replace('Module de formation · EtagIA Académie</p><h1>${CFG.title}</h1>', 'Module de formation · EtagIA Académie · '+label+'</p><h1>'+UNESCO_TITLE+'</h1>')
        return gzipSync(html, { level: 1 })
      }
      pending = prepare().catch(error => {
        courses.delete(mode)
        throw error
      })
      courses.set(mode, pending)
    }
    const compressed = await pending
    let offset = 0
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        const chunk = compressed.subarray(offset, offset + 65536)
        controller.enqueue(new Uint8Array(chunk))
        offset += chunk.length
        if (offset >= compressed.length) controller.close()
      },
    })
    return new Response(stream, {
      headers: {
        ...privateHeaders,
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Encoding': 'gzip',
        'X-Etagia-Module-Version': '5.5',
        'X-Etagia-Storage-Scope': identity.id,
        'Content-Security-Policy': "default-src 'none'; sandbox",
      },
    })
  } catch { return unavailable() }
}
