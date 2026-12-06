type AccountIdentity = {
  id: string
  email?: string | null
  email_confirmed_at?: string | null
  user_metadata?: Record<string, unknown> | null
}

const profileText = (value: unknown) => typeof value === 'string' ? value.trim().slice(0, 120) : ''

export function verifiedProfileIdentity(user: AccountIdentity | null | undefined) {
  if (!user?.email_confirmed_at || !user.email?.trim()) return null
  const metadata = user.user_metadata ?? {}
  const name = [profileText(metadata.prenom), profileText(metadata.nom)].filter(Boolean).join(' ')
    || profileText(metadata.full_name) || null
  return {
    id: user.id,
    name,
    email: user.email.trim(),
    // Préférence de navigation, jamais une autorisation (et jamais admin).
    space: metadata.statut === 'formateur' ? 'formateur' as const : 'apprenant' as const,
  }
}
