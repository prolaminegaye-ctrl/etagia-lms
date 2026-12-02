import type { NextRequest } from 'next/server'
import { exigerAdmin } from '@/lib/serverAuth'

export async function GET(request: NextRequest) {
  const access = await exigerAdmin(request)
  if ('erreur' in access) return access.erreur
  return Response.json({ authorized: true }, { headers: { 'Cache-Control': 'private, no-store' } })
}
