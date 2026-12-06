'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import Sidebar from '@/components/Sidebar'
import PageHero from '@/components/PageHero'
import { getSupabase } from '@/lib/supabase/client'
import { verifiedProfileIdentity } from './identity'

type State = { kind: 'busy' | 'unavailable' } | { kind: 'ready'; profile: NonNullable<ReturnType<typeof verifiedProfileIdentity>> }

export default function ProfilPage() {
  const [state, setState] = useState<State>({ kind: 'busy' })

  useEffect(() => {
    const auth = getSupabase().auth
    let disposed = false
    let revision = 0

    async function refresh(expectedId?: string) {
      const current = ++revision
      try {
        const { data, error } = await auth.getUser()
        if (disposed || current !== revision) return
        const profile = error ? null : verifiedProfileIdentity(data.user)
        if (!profile || (expectedId && expectedId !== profile.id)) setState({ kind: 'unavailable' })
        else setState({ kind: 'ready', profile })
      } catch {
        if (!disposed && current === revision) setState({ kind: 'unavailable' })
      }
    }

    const { data } = auth.onAuthStateChange((event, session) => {
      if (event === 'INITIAL_SESSION') return
      const current = ++revision
      const id = session?.user.id
      if (!id) { setState({ kind: 'unavailable' }); return }

      setState(previous => previous.kind === 'ready' && previous.profile.id === id ? previous : { kind: 'busy' })
      window.setTimeout(() => {
        if (!disposed && current === revision) void refresh(id)
      }, 0)
    })
    void refresh()
    return () => {
      disposed = true
      data.subscription.unsubscribe()
    }
  }, [])

  const profile = state.kind === 'ready' ? state.profile : null

  return (
    <div className="min-h-screen bg-[var(--canvas)]">
      {profile && <div className="hidden lg:block"><Sidebar key={profile.id} role={profile.space} showAdminSwitch={false} /></div>}
      <main className={`min-w-0 max-w-5xl px-4 py-6 sm:px-8 lg:py-10 ${profile ? 'lg:ml-[240px]' : 'mx-auto'}`}>
        <Link className="mb-4 inline-block text-sm font-semibold text-[var(--ink)] underline underline-offset-4 lg:hidden"
          href={profile?.space === 'formateur' ? '/formateur' : '/dashboard'}>Retour à mon espace</Link>
        <PageHero eyebrow="Compte" title="Mon profil" subtitle="Consultez les informations de votre compte et les options de sécurité." />
        {state.kind === 'busy' && <p role="status">Vérification de votre profil…</p>}
        {state.kind === 'unavailable' && (
          <section aria-label="Profil indisponible" className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6">
            <p role="status">Votre profil n’a pas pu être vérifié. Reconnectez-vous pour réessayer.</p>
            <Link href="/auth" className="mt-3 inline-block font-semibold underline underline-offset-4">Se reconnecter</Link>
          </section>
        )}
        {profile && (
          <div className="space-y-5">
            <section aria-labelledby="profile-identity" className="min-w-0 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6">
              <h2 id="profile-identity" className="mb-5 text-lg font-semibold">Informations du compte</h2>
              <dl className="grid gap-5 sm:grid-cols-2">
                <div className="min-w-0">
                  <dt className="text-sm font-semibold">Nom complet</dt>
                  <dd className="mt-1 break-words">{profile.name ?? 'Non renseigné'}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-sm font-semibold">Adresse e-mail vérifiée</dt>
                  <dd className="mt-1 break-words">{profile.email}</dd>
                </div>
              </dl>
            </section>
            <section aria-labelledby="profile-security" className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6">
              <h2 id="profile-security" className="mb-3 text-lg font-semibold">Sécurité</h2>
              <div className="flex flex-col items-start gap-3">
                <Link href="/auth/reinitialiser" className="font-semibold underline underline-offset-4">Réinitialiser mon mot de passe</Link>
                <Link href="/profil/supprimer" className="font-semibold underline underline-offset-4">Demander la suppression de mon compte</Link>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  )
}
