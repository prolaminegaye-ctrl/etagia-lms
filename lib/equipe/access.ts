import type { verifiedAccount } from '@/lib/etagia-access'

export type VerifiedTeamAccount = NonNullable<Awaited<ReturnType<typeof verifiedAccount>>>
export const TEAM_TABLE = 'etagia_team_readers'
export const TEAM_FIELDS = 'id,name,email,state,invited_at,expires_at,accepted_at,revoked_at'

export async function isTeamReader(account: Pick<VerifiedTeamAccount, 'db' | 'id' | 'email'>): Promise<boolean> {
  try {
    const { data, error } = await account.db.from(TEAM_TABLE)
      .select('id').eq('user_id', account.id).eq('email', account.email).eq('state', 'active').maybeSingle()
    return !error && typeof data?.id === 'string' && data.id.length > 0
  } catch { return false }
}
