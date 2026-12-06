import type { NextRequest } from 'next/server'
import { z } from 'zod'
import { verifiedAccount } from '@/lib/etagia-access'
import { TEAM_FIELDS, TEAM_TABLE, isTeamReader } from '@/lib/equipe/access'
import { TEAM_VIEWS, isTeamView, visibleTeamValue } from '@/lib/equipe/views'
import { sameOriginOnly } from '@/lib/security'

const actions = z.discriminatedUnion('action', [
  z.object({ action: z.literal('inviter'), name: z.string().trim().min(1).max(100), email: z.string().trim().max(254).email().transform(s => s.toLowerCase()) }).strict(),
  z.object({ action: z.literal('accepter') }).strict(),
  z.object({ action: z.literal('retirer'), id: z.uuid() }).strict(),
])
const noStore = { 'Cache-Control': 'private, no-store' }
const reply = (data: unknown, status = 200) => Response.json(data, { status, headers: noStore })
const denied = () => reply({ error: 'Accès non autorisé.' }, 403)
const unavailable = () => reply({ error: 'Espace équipe momentanément indisponible.' }, 503)
const PAGE_SIZE = 30

export async function GET(req: NextRequest) {
  try {
    const account = await verifiedAccount(req)
    if (!account) return denied()
    const { db } = account
    const section = req.nextUrl.searchParams.get('section')

    if (section !== null) {
      if (!account.owner && !await isTeamReader(account)) return denied()
      if (!isTeamView(section)) return reply({ error: 'Rubrique inconnue.' }, 400)
      const rawPage = req.nextUrl.searchParams.get('page') ?? '1'
      const page = Number(rawPage)
      if (!/^\d{1,5}$/.test(rawPage) || !Number.isSafeInteger(page) || page < 1) return reply({ error: 'Page invalide.' }, 400)
      const view = TEAM_VIEWS[section]
      const keys = Object.keys(view.columns)
      const start = (page - 1) * PAGE_SIZE
      const query = db.from(view.table).select(keys.join(','), { count: 'exact' })
      if (section === 'comptes') query.is('deleted_at', null)
      const { data, error, count } = await query.order(view.sort, { ascending: false }).order('id').range(start, start + PAGE_SIZE - 1)
      if (error) return unavailable()
      const rows = (data ?? []).map(row => Object.fromEntries(keys.map(key =>
        [key, visibleTeamValue(key, (row as unknown as Record<string, unknown>)[key])],
      )))
      return reply({ rows, page, pages: Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE)), total: count ?? 0 })
    }

    if (account.owner && req.nextUrl.searchParams.get('gestion') === '1') {
      const { data, error } = await db.from(TEAM_TABLE).select(TEAM_FIELDS)
        .order('invited_at', { ascending: false }).limit(200)
      if (error) return unavailable()
      return reply({ access: 'owner', members: data ?? [] })
    }

    if (account.owner || await isTeamReader(account)) return reply({ access: 'reader' })
    const { data, error } = await db.from(TEAM_TABLE).select('state,expires_at')
      .eq('email', account.email).eq('state', 'pending').maybeSingle()
    if (error) return unavailable()
    if (data && Date.parse(data.expires_at) > Date.now()) return reply({ access: 'pending', expiresAt: data.expires_at })
    return reply({ access: 'none' })
  } catch { return unavailable() }
}

export async function POST(req: NextRequest) {
  const originError = sameOriginOnly(req)
  if (originError) return originError
  try {
    const account = await verifiedAccount(req)
    if (!account) return denied()
    const parsed = actions.safeParse(await req.json().catch(() => null))
    if (!parsed.success) return reply({ error: 'Demande invalide.' }, 400)
    const body = parsed.data
    const { db } = account
    const now = new Date()
    const iso = now.toISOString()

    if (body.action === 'accepter') {
      const { data, error } = await db.from(TEAM_TABLE)
        .update({ state: 'active', user_id: account.id, accepted_at: iso })
        .eq('email', account.email).eq('state', 'pending').gt('expires_at', iso).select('id').maybeSingle()
      if (error) return unavailable()
      if (!data && !await isTeamReader(account)) return reply({ error: 'Invitation absente ou expirée.' }, 404)
      return reply({ access: 'reader' })
    }

    if (!account.owner) return denied()
    if (body.action === 'retirer') {
      const { data, error } = await db.from(TEAM_TABLE)
        .update({ state: 'revoked', user_id: null, revoked_at: iso })
        .eq('id', body.id).in('state', ['pending', 'active']).select(TEAM_FIELDS).maybeSingle()
      if (error) return unavailable()
      return data ? reply({ member: data }) : reply({ error: 'Invitation ou membre introuvable.' }, 404)
    }

    if (body.email === account.email) return reply({ error: 'Votre compte dispose déjà des droits propriétaire.' }, 409)
    const invitation = {
      email: body.email, name: body.name, state: 'pending', user_id: null,
      invited_by: account.id, invited_at: iso, expires_at: new Date(now.getTime() + 7 * 86400000).toISOString(),
      accepted_at: null, revoked_at: null,
    }
    const created = await db.from(TEAM_TABLE).insert(invitation).select(TEAM_FIELDS).single()
    if (!created.error) return reply({ member: created.data }, 201)
    if (created.error.code !== '23505') return unavailable()
    const renewed = await db.from(TEAM_TABLE).update(invitation).eq('email', body.email)
      .or('state.eq.revoked,and(state.eq.pending,expires_at.lte.' + iso + ')').select(TEAM_FIELDS).maybeSingle()
    if (renewed.error) return unavailable()
    return renewed.data ? reply({ member: renewed.data }) : reply({ error: 'Cette personne dispose déjà d’une invitation valide ou d’un accès actif.' }, 409)
  } catch { return unavailable() }
}
