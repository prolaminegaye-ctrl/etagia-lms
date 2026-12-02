import type { NextRequest } from 'next/server'
import { exigerAdmin } from '@/lib/serverAuth'
import { modules } from '@/lib/catalogue-modules'

export async function GET(request: NextRequest) {
  const access = await exigerAdmin(request)
  if ('erreur' in access) return access.erreur

  const days = Number(request.nextUrl.searchParams.get('jours') ?? '30')
  if (![7, 30, 90].includes(days)) return Response.json({ error: 'Période invalide.' }, { status: 400 })
  const since = new Date(Date.now() - days * 86_400_000).toISOString()
  const db = access.identite.client

  try {
    const rows = await Promise.all(modules.map(async ([module, title]) => {
      const base = () => db.from('etagia_academie_progress')
        .select('module', { count: 'exact', head: true }).eq('module', module).gte('opened_at', since)
      const [opened, completed] = await Promise.all([base(), base().not('completed_at', 'is', null)])
      if (opened.error || completed.error || opened.count === null || completed.count === null) throw Error()
      return { module, title, opened: Math.max(opened.count, completed.count), completed: completed.count }
    }))
    return Response.json({ rows }, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch {
    return Response.json({ error: 'Les données de suivi des formations sont momentanément indisponibles.' }, { status: 503 })
  }
}
