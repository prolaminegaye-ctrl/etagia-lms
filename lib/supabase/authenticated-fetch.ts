import { getSupabase, isSupabaseConfigured } from './client'

export async function authenticatedFetch(input: string, init?: RequestInit) {
  const headers = new Headers(init?.headers)
  if (isSupabaseConfigured) {
    const { data } = await getSupabase().auth.getSession()
    if (data.session) headers.set('Authorization', 'Bearer ' + data.session.access_token)
  }
  return fetch(input, { ...init, headers })
}
