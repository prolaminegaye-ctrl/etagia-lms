import { createHash } from 'node:crypto'
import { gzipSync, gunzipSync } from 'node:zlib'
import type { NextRequest } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { identiteDeLaRequete } from '@/lib/serverAuth'
import { isTeamReader } from '@/lib/equipe/access'
import { UNESCO_TITLE } from '@/lib/modules/unesco-v5'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Bounded to two versions per server instance, invalidated on redeploy.
type Course = { bytes: Buffer; version: '5.6' | '5.5'; until: number }
const courses = new Map<'app' | 'ens', Promise<Course>>()

// V5.6 (Awa filmée sur tout le module) : fichier unique d'un bucket PRIVÉ, lu par le client
// serveur après contrôle d'accès. Absent, illisible ou altéré : la V5.5 reste servie.
const V56 = {
  bucket: 'etagia-modules',
  path: 'ia-responsable-unesco-v5.6.gz',
  sha256: '6b997c7380e15440545c75b7c5ecadd3c168f5f8a5e012dd32932ff8de992d72',
  bytes: 34525789,
}
const FALLBACK_TTL = 5 * 60 * 1000

const privateHeaders = {
  'Cache-Control': 'private, no-store, max-age=0',
  'X-Robots-Tag': 'noindex, nofollow',
  Vary: 'Authorization',
}

const text = (error: string, status: number) => Response.json({ error }, { status, headers: privateHeaders })
const deny = () => text('Accès au catalogue requis.', 403)
const unavailable = () => text('Le module est momentanément indisponible.', 503)

async function readV56(client: SupabaseClient): Promise<Buffer | null> {
  try {
    const { data, error } = await client.storage.from(V56.bucket).download(V56.path)
    if (error || !data) return null
    const packed = Buffer.from(await data.arrayBuffer())
    if (createHash('sha256').update(packed).digest('hex') !== V56.sha256) return null
    const bytes = gunzipSync(packed, { maxOutputLength: V56.bytes })
    return bytes.length === V56.bytes ? bytes : null
  } catch { return null }
}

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
    if (pending && (await pending).until < Date.now()) pending = undefined
    if (!pending) {
      const prepare = async () => {
        // Only the service client can read the parts, after catalogue authorization.
        const v56 = await readV56(identity.client)
        const groups = v56 ? [] : await Promise.all(Array.from({ length: 6 }, async (_, i) => {
          const { data, error } = await identity.client.from('etagia_unesco_v55_parts')
            .select('part,payload').order('part').range(i * 10, i * 10 + 9)
          if (error || !data || data.length !== 10) throw new Error('Parties manquantes')
          return data.map((row, j) => {
            if (row.part !== i * 10 + j) throw new Error('Ordre incorrect')
            return Buffer.from(row.payload, 'base64')
          })
        }))
        const packed = Buffer.concat(groups.flat())
        if (!v56 && createHash('sha256').update(packed).digest('hex') !== '62f8c27de49732ac74a4ec8f298087533a62119c54f1a17c309f80a4aee7336f') throw new Error('Module invalide')
        const bytes = v56 ?? gunzipSync(packed, { maxOutputLength: 32718821 })
        if (!v56 && bytes.length !== 32718821) throw new Error('Module invalide')
        const label = mode === 'ens' ? 'Formateur' : 'Apprenant'
        const html = bytes.toString('utf8')
          .replace(/<title>[^<]*<\/title>/, '<title>' + UNESCO_TITLE + ' · ' + label + '</title>')
          .replace(/^const MOD=.*$/m, 'const MOD='+JSON.stringify(mode)+';')
          .replace(/document.title=CFG.mod.replace\([^;]+;/, 'document.title='+JSON.stringify(UNESCO_TITLE+' · '+label)+';')
          .replace('Module de formation · EtagIA Académie</p><h1>${CFG.title}</h1>', 'Module de formation · EtagIA Académie · '+label+'</p><h1>'+UNESCO_TITLE+'</h1>')
        return {
          bytes: gzipSync(html, { level: 1 }),
          version: v56 ? '5.6' as const : '5.5' as const,
          // En secours, on retente la V5.6 après quelques minutes.
          until: v56 ? Infinity : Date.now() + FALLBACK_TTL,
        }
      }
      pending = prepare().catch(error => {
        courses.delete(mode)
        throw error
      })
      courses.set(mode, pending)
    }
    const { bytes: compressed, version } = await pending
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
        'X-Etagia-Module-Version': version,
        'X-Etagia-Storage-Scope': identity.id,
        'Content-Security-Policy': "default-src 'none'; sandbox",
      },
    })
  } catch { return unavailable() }
}
