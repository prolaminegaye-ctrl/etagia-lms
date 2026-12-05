const learnerPaths = ['/dashboard', '/apprenant', '/cours', '/tutor']

export function showSitoeOnPath(pathname: string | null) {
  if (!pathname || pathname === '/apprenant/sitoe' || pathname === '/apprenant/sitoe/') return false
  return learnerPaths.some(base => pathname === base || pathname.startsWith(base + '/'))
}
