export function isVerifiedOwner(user: { email?: string | null; email_confirmed_at?: string | null }) {
  const email = user.email?.trim().toLowerCase()
  if (!email || !user.email_confirmed_at) return false

  const configured = (process.env.ETAGIA_OWNER_EMAILS ?? '').split(',').map(value => value.trim().toLowerCase())
  return email === 'prolaminegaye@gmail.com' || configured.includes(email)
}
