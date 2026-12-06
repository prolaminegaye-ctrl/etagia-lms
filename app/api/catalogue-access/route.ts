import type { NextRequest } from 'next/server'
import { verifiedAccount } from '@/lib/etagia-access'
import { modules, externalLinks } from '@/lib/catalogue-modules'
import { activeCataloguePilot } from '@/lib/catalogue-pilot'
import { isTeamReader } from '@/lib/equipe/access'
import { sameOriginOnly } from '@/lib/security'

function reply(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

const denied = () => reply({ error: 'Accès non autorisé.' }, 403)
const unavailable = () => reply({ error: 'Service indisponible.' }, 503)

function catalogue() {
  const links = Object.fromEntries(modules.map(([path]) => [path, externalLinks[path] ?? 'https://academie.edpedago.com/' + path + '/']))
  return { modules, links }
}

export async function GET(request: NextRequest) {
  try {
    const account = await verifiedAccount(request)
    if (!account) return denied()
    const preview = await activeCataloguePilot(async () => {
      const { data, error } = await account.db.functions.invoke('etagia-catalogue-pilote', {
        method: 'GET', signal: AbortSignal.timeout(2200),
      })
      return error ? null : data
    })
    const extra = preview ? { preview } : {}
    if (account.owner) {
      const { data, error } = await account.db.from('etagia_catalogue_access')
        .select('user_id,email,status').order('requested_at', { ascending: false }).limit(200)
      return reply({ status: 'owner', ...catalogue(), requests: data ?? [], requestsUnavailable: Boolean(error), ...extra })
    }
    if (await isTeamReader(account)) return reply({ status: 'team_reader', ...catalogue(), ...extra })
    const { data, error } = await account.db.from('etagia_catalogue_access').select('status').eq('user_id', account.id).maybeSingle()
    if (error) return unavailable()
    if (data?.status === 'approved') return reply({ status: 'approved', ...catalogue(), ...extra })
    return reply({ status: data?.status ?? 'new', ...extra })
  } catch { return unavailable() }
}

export async function POST(request: NextRequest) {
  const guard = sameOriginOnly(request)
  if (guard) return guard
  try {
    const account = await verifiedAccount(request)
    if (!account) return denied()
    if (account.owner) return reply({ status: 'owner' })
    if (await isTeamReader(account)) return reply({ status: 'team_reader' })
    const { error } = await account.db.from('etagia_catalogue_access')
      .upsert({ user_id: account.id, email: account.email }, { onConflict: 'user_id', ignoreDuplicates: true })
    if (error) return unavailable()
    const { data, error: readError } = await account.db.from('etagia_catalogue_access').select('status').eq('user_id', account.id).single()
    if (readError) return unavailable()
    return reply({ status: data.status })
  } catch { return unavailable() }
}

export async function PATCH(request: NextRequest) {
  const guard = sameOriginOnly(request)
  if (guard) return guard
  try {
    const account = await verifiedAccount(request)
    if (!account?.owner) return denied()
    const body = await request.json().catch(() => null)
    if (typeof body?.userId !== 'string' || (body?.status !== 'approved' && body?.status !== 'denied')) {
      return reply({ error: 'Décision invalide.' }, 400)
    }
    const { data, error } = await account.db.from('etagia_catalogue_access').update({ status: body.status })
      .eq('user_id', body.userId).select('status').maybeSingle()
    if (error) return unavailable()
    return data ? reply(data) : reply({ error: 'Demande introuvable.' }, 404)
  } catch { return unavailable() }
}
