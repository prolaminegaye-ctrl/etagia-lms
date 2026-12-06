import { isTeamReader } from '@/lib/equipe/access'
import { verifiedAccount } from '@/lib/etagia-access'

type Hold = { finish(success: boolean): Promise<boolean> }

export async function reserveAtelierQuota(request: Request): Promise<Response | Hold> {
  const unavailable = () => Response.json({ error: 'Le service de quotas est momentanément indisponible.' }, { status: 503 })
  try {
    const account = await verifiedAccount(request)
    if (!account) return Response.json({ error: 'Connectez-vous avec une adresse vérifiée pour utiliser cet outil.' }, { status: 401 })
    if (account.owner || await isTeamReader(account)) return { finish: async () => true }

    const { data: token, error } = await account.db.rpc('etagia_reserve_atelier_quota', { p_user: account.id })
    if (error) return unavailable()
    if (!token) {
      return Response.json({ error: 'Limite de l’Atelier atteinte ou génération déjà en cours. Si une demande est en cours, attendez son résultat avant de réessayer.' }, { status: 429 })
    }
    return {
      async finish(success: boolean) {
        try {
          const outcome = await account.db.rpc('etagia_finalize_atelier_quota', {
            p_user: account.id, p_token: token, p_success: success,
          })
          return !outcome.error && outcome.data === true
        } catch { return false }
      },
    }
  } catch { return unavailable() }
}
