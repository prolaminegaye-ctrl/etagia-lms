import type { NextRequest } from 'next/server'
import { exigerAdmin } from '@/lib/serverAuth'

export async function GET(request: NextRequest) {
  const access = await exigerAdmin(request)
  if ('erreur' in access) return access.erreur
  const db = access.identite.client
  const since = new Date(Date.now() - 5 * 60_000).toISOString()
  const [activity, online] = await Promise.all([
    db.from('activity_log').select('id,user_id,email,event,metadata,user_agent,created_at')
      .order('created_at', { ascending: false }).limit(300),
    db.from('profiles').select('id', { count: 'exact', head: true }).gte('last_active', since),
  ])
  if (activity.error || online.error) return Response.json({ error: 'Le journal est temporairement indisponible.' }, { status: 503 })

  const rows = (activity.data ?? []).map(({ metadata, ...row }) => {
    const country = metadata?.pays_estime
    return { ...row, country: typeof country === 'string' && /^[A-Z]{2}$/.test(country) ? country : null }
  })
  return Response.json({ rows, online: online.count }, { headers: { 'Cache-Control': 'private, no-store' } })
}
