// Adresse de retour du lien « mot de passe oublié ».
//
// Le projet Supabase est partagé entre plusieurs applications et son « Site URL » est celui de
// Qualiodit. Si l'adresse de retour demandée n'est pas dans la liste « Redirect URLs » de Supabase,
// le lien de l'email renvoie vers ce Site URL, donc vers Qualiodit. On ne demande donc que des
// adresses connues de cette liste, et on retombe sur le domaine officiel d'ETAGIA sinon.

export const RECOVERY_PATH = '/auth/reinitialiser'
export const CANONICAL_ORIGIN = 'https://etagia-academie.com'

const KNOWN_HOSTS = new Set([
  'etagia-academie.com',
  'www.etagia-academie.com',
  'etagia-lms-hxy8-lamine-s-projects1.vercel.app',
])

// Déploiements de prévisualisation Vercel d'ETAGIA (motif présent dans les Redirect URLs de Supabase).
const PREVIEW_HOST = /^etagia-[a-z0-9-]+-lms-hxy8-lamine-s-projects1\.vercel\.app$/

export function recoveryRedirectUrl(origin: string): string {
  try {
    const url = new URL(origin)
    const known = url.protocol === 'https:' && (KNOWN_HOSTS.has(url.hostname) || PREVIEW_HOST.test(url.hostname))
    if (known) return `${url.origin}${RECOVERY_PATH}`
  } catch {
    // origine illisible : on utilise le domaine officiel
  }
  return `${CANONICAL_ORIGIN}${RECOVERY_PATH}`
}
