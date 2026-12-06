import { isTeamReader } from '@/lib/equipe/access'
import { hasSitoeAdultAccess } from '@/lib/ia/sitoe-access'
import { isVerifiedOwner } from '@/lib/owner-account'
import { clientService } from '@/lib/serverAuth'

export async function verifiedAccount(request: Request) {
  const token = request.headers.get('authorization')
  if (!token?.startsWith('Bearer ')) return null

  const db = clientService()
  const { data, error } = await db.auth.getUser(token.slice(7))
  const email = data.user?.email?.trim().toLowerCase()
  if (error || !data.user?.email_confirmed_at || !email) return null

  return { id: data.user.id, email, owner: isVerifiedOwner(data.user), sitoeAdult: hasSitoeAdultAccess(data.user.app_metadata), db }
}

const limits = { studio: 1, atelier: 1, course: 1, tutor: 3, market: 2, voice: 8, sitoe: 5 } as const

export async function aiQuotaGuard(request: Request, feature: keyof typeof limits) {
  try {
    const account = await verifiedAccount(request)
    if (!account) return Response.json({ error: 'Connectez-vous avec une adresse vérifiée pour utiliser cet outil.' }, { status: 401 })
    if (feature === 'sitoe' && !account.sitoeAdult) return Response.json({ error: "Le chat libre est réservé au pilote avec des adultes dont le compte a été vérifié." }, { status: 403 })
    if (account.owner || await isTeamReader(account)) return null

    const { data, error } = await account.db.rpc('etagia_consume_ai_quota', {
      p_user: account.id, p_feature: feature, p_limit: limits[feature],
    })
    if (error) return Response.json({ error: 'Le service de quotas est momentanément indisponible.' }, { status: 503 })
    if (!data) return Response.json({ error: 'Quota quotidien atteint. Réessayez demain.' }, { status: 429 })

    return null
  } catch {
    return Response.json({ error: 'Impossible de vérifier l’accès à cet outil.' }, { status: 503 })
  }
}
