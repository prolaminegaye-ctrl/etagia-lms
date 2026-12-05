'use client'

import Link from 'next/link'
import { useEffect, useState, type ReactNode } from 'react'
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase/client'

type State = 'checking' | 'allowed' | 'sign-in' | 'unavailable'

// Navigation only. Sensitive actions remain protected by their own server-side checks.
export function AccountGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>('checking')

  useEffect(() => {
    if (!isSupabaseConfigured) {
      const timer = window.setTimeout(() => setState('unavailable'), 0)
      return () => window.clearTimeout(timer)
    }
    const auth = getSupabase().auth
    let disposed = false
    let revision = 0

    async function verify() {
      const current = ++revision
      try {
        const { data: sessionData, error: sessionError } = await auth.getSession()
        if (disposed || current !== revision) return
        if (sessionError) { setState('unavailable'); return }
        if (!sessionData.session) { setState('sign-in'); return }
        const { data, error } = await auth.getUser()
        if (disposed || current !== revision) return
        if (error || !data.user?.email_confirmed_at) { setState('sign-in'); return }
        setState('allowed')
      } catch {
        if (!disposed && current === revision) setState('unavailable')
      }
    }

    const { data: subscription } = auth.onAuthStateChange((event, session) => {
      if (event === 'INITIAL_SESSION') return
      if (!session) {
        ++revision
        if (!disposed) setState('sign-in')
      } else {
        window.setTimeout(() => { if (!disposed) void verify() }, 0)
      }
    })
    void verify()

    return () => {
      disposed = true
      subscription.subscription.unsubscribe()
    }
  }, [])

  if (state === 'allowed') return children

  return (
    <main className="min-h-screen bg-[#FAF7F0] px-5 py-12 text-[#14202E]">
      <section className="mx-auto max-w-xl rounded-2xl bg-white p-6 sm:p-8">
        <h1 className="text-2xl font-semibold">Espace réservé aux membres EtagIA</h1>
        {state === 'checking' && <p className="mt-4" role="status">Vérification de votre accès…</p>}
        {state === 'unavailable' && <p className="mt-4" role="status">L’accès n’a pas pu être vérifié. Réessayez dans quelques instants.</p>}
        {state === 'sign-in' && <p className="mt-4">Créez un compte ou connectez-vous avec une adresse e-mail vérifiée pour ouvrir cet espace.</p>}
        <div className="mt-5 flex flex-wrap gap-4 font-semibold text-[#145E63]">
          <Link className="underline underline-offset-4" href="/auth">Se connecter ou créer un compte</Link>
          <Link className="underline underline-offset-4" href="/">Retour à l’accueil</Link>
        </div>
      </section>
    </main>
  )
}
