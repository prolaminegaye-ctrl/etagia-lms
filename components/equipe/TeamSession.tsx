'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase/client'

export function TeamSession({ children }: { children: (id: string) => ReactNode }) {
  const [id, setId] = useState<string | null>(null)
  useEffect(() => {
    if (!isSupabaseConfigured) return
    const { data } = getSupabase().auth.onAuthStateChange((_event, session) => {
      setId(session?.user.id ?? null)
    })
    return () => data.subscription.unsubscribe()
  }, [])
  return id ? children(id) : <p role="status">Vérification de la connexion…</p>
}
