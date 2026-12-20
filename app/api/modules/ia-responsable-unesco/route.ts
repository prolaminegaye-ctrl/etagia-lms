import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import type { NextRequest } from 'next/server'
import { identiteDeLaRequete } from '@/lib/serverAuth'
import { isTeamReader } from '@/lib/equipe/access'
import { UNESCO_TITLE } from '@/lib/modules/unesco-v5'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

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

    const { data: file, error } = await identity.client.storage.from('etagia-private-modules').download('ia-responsable-v5.html')
    if (error || !file || file.size !== 4611253) return unavailable()
    const bytes = Buffer.from(await file.arrayBuffer())
    if (createHash('sha256').update(bytes).digest('hex') !== '0c4c3cac468ddddf9b44a979304608fa07623315777751243190640a3a85e52d') return unavailable()
    const label = mode === 'ens' ? 'Formateur' : 'Apprenant'
    const html = bytes.toString('utf8')
      .replace(/<title>[^<]*<\/title>/, '<title>' + UNESCO_TITLE + ' · ' + label + '</title>')
      .replace(/^const MOD=.*$/m, 'const MOD='+JSON.stringify(mode)+';')
      .replace(/document.title=CFG.mod.replace\([^;]+;/, 'document.title='+JSON.stringify(UNESCO_TITLE+' · '+label)+';')
      .replace('Module de formation · EtagIA Académie</p><h1>${CFG.title}</h1>', 'Module de formation · EtagIA Académie · '+label+'</p><h1>'+UNESCO_TITLE+'</h1>')
    return new Response(new Uint8Array(gzipSync(html)), {
      headers: {
        ...privateHeaders,
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Encoding': 'gzip',
        'X-Etagia-Storage-Scope': identity.id,
        'Content-Security-Policy': "default-src 'none'; sandbox",
      },
    })
  } catch { return unavailable() }
}
