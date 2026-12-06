import type { NextRequest } from 'next/server'
import { exigerAdmin } from '@/lib/serverAuth'

/** Toutes les routes d’administration partagent le même contrôle serveur.
 * Ni un rôle d’équipe ni une ancienne clé partagée ne sont des sessions Admin.
 */
export async function estRequeteAdmin(req: NextRequest): Promise<boolean> {
  const result = await exigerAdmin(req)
  return 'identite' in result
}
