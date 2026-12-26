const ORIGIN = 'https://etagia-academie.com'
const PUBLIC = new Set(['/', '/landing', '/blog', '/guide', '/formation-ia-enseignants-senegal', '/revision-eleves-etudiants', '/outils-ia-formateurs', '/demo-atelier-baobab'])

export function publicLocation(raw: string, pathname: string | null) {
  try {
    const url = new URL(raw)
    if (url.origin !== ORIGIN || url.pathname !== pathname || !PUBLIC.has(url.pathname)) return null
    if (url.search || url.hash) return null // no sensitive address in GA's own browser context
    return ORIGIN + url.pathname
  } catch { return null }
}

export function publicReferrer(raw: string) {
  try {
    const url = new URL(raw)
    return url.protocol === 'https:' && url.origin !== ORIGIN && url.pathname === '/' &&
      !url.search && !url.hash && !url.username && !url.password ? url.origin + '/' : ''
  } catch { return '' }
}

export function gaChoice(configured: boolean, current: string | null, validPage: boolean) {
  return configured && current === 'accepted' && validPage
}
