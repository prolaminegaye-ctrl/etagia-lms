'use client'

import Link from 'next/link'
import { useEffect, useState, type FormEvent } from 'react'
import { TeamSession } from '@/components/equipe/TeamSession'
import { authenticatedFetch } from '@/lib/supabase/authenticated-fetch'

type Member = { id: string; name: string; email: string; state: 'pending' | 'active' | 'revoked'; expires_at: string }

export default function TeamPage() {
  return <TeamSession>{id => <TeamManager key={id} />}</TeamSession>
}

function TeamManager() {
  const [members, setMembers] = useState<Member[]>([])
  const [canManage, setCanManage] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [confirmation, setConfirmation] = useState<Member | null>(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    void authenticatedFetch('/api/equipe?gestion=1', { cache: 'no-store', signal: controller.signal }).then(async res => {
      const result = await res.json()
      if (controller.signal.aborted) return
      if (!res.ok) throw new Error(result.error)
      setCanManage(result.access === 'owner')
      setMembers(result.members ?? [])
    }).catch(() => { if (!controller.signal.aborted) setError('La liste de l’équipe est indisponible.') })
      .finally(() => { if (!controller.signal.aborted) setLoaded(true) })
    return () => controller.abort()
  }, [])

  async function submit(body: object, sent: string) {
    if (busy) return
    setBusy(true); setError(''); setMessage('')
    try {
      const res = await authenticatedFetch('/api/equipe', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'La demande a échoué.')
      setMembers(items => [data.member, ...items.filter(m => m.id !== data.member.id)])
      setMessage(sent)
      return true
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'La demande a échoué.'); return false }
    finally { setBusy(false) }
  }

  async function invite(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (await submit({ action: 'inviter', name, email }, 'Invitation créée. Copiez le lien ci-dessous et transmettez-le à cette personne. Aucun e-mail n’a été envoyé.')) {
      setName(''); setEmail('')
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.origin + '/equipe')
      setMessage('Lien copié. Seuls les comptes invités et vérifiés pourront rejoindre l’espace.')
    } catch { setError('Copiez le lien de l’espace lecteur manuellement.') }
  }

  return <section className="mx-auto max-w-5xl space-y-5 px-4 py-6">
    <header>
      <h1 className="text-3xl font-semibold">Mon équipe</h1>
      <p className="mt-2">Gérez les invitations à l’espace de consultation. Le rôle <strong>Lecteur</strong> ne permet pas de modifier les données ni de gérer des accès.</p>
    </header>
    {!loaded && <p role="status">Chargement…</p>}
    {error && <p role="alert" className="text-red-800">{error}</p>}
    {message && <p role="status" className="text-emerald-800">{message}</p>}
    {loaded && !canManage && !error && <p>La gestion de l’équipe est réservée au propriétaire.</p>}
    {canManage && <>
      <form className="grid gap-3 rounded-xl border p-4 sm:grid-cols-2" onSubmit={invite}>
        <label className="grid gap-1 font-semibold">Nom
          <input required maxLength={100} value={name} onChange={e => setName(e.target.value)} />
        </label>
        <label className="grid gap-1 font-semibold">Adresse e-mail de connexion
          <input type="email" required maxLength={254} value={email} onChange={e => setEmail(e.target.value)} />
        </label>
        <div className="flex flex-wrap gap-3 sm:col-span-2">
          <button type="submit" disabled={busy || !name.trim() || !email.trim()} className="rounded-lg bg-[#183B46] px-4 py-2 text-white disabled:opacity-50">Créer l’invitation</button>
          <button type="button" className="rounded-lg border px-4 py-2" onClick={copy}>Copier le lien</button>
          <Link className="self-center underline" href="/equipe">Ouvrir l’espace lecteur</Link>
        </div>
      </form>
      <section aria-labelledby="team-roster" className="rounded-xl border p-4">
        <h2 id="team-roster" className="mb-3 text-xl font-semibold">Membres et invitations</h2>
        {members.length === 0 && <p>Aucun membre ou invitation.</p>}
        <ul className="divide-y">
          {members.map(m => {
            const expired = m.state === 'pending' && Date.parse(m.expires_at) <= Date.now()
            return <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0 break-words"><strong>{m.name}</strong><p>{m.email}</p><p>Lecteur · {m.state === 'active' ? 'Actif' : m.state === 'revoked' ? 'Retiré' : expired ? 'Expirée' : 'Invitation en attente'}</p></div>
              {m.state !== 'revoked' && <button type="button" className="rounded-lg border px-3 py-2" onClick={() => setConfirmation(m)}>Retirer l’accès</button>}
            </li>
          })}
        </ul>
      </section>
      {confirmation && <section aria-label="Confirmer le retrait" className="space-y-3 rounded-xl border p-4">
        <p>Retirer l’invitation ou l’accès de <strong>{confirmation.name}</strong> ? Le compte EtagIA reste intact.</p>
        <div className="flex gap-3">
          <button type="button" className="rounded-lg bg-red-800 px-3 py-2 text-white" disabled={busy} onClick={async () => {
            if (await submit({ action: 'retirer', id: confirmation.id }, 'Accès équipe retiré.')) setConfirmation(null)
          }}>Confirmer le retrait</button>
          <button type="button" className="rounded-lg border px-3 py-2" onClick={() => setConfirmation(null)}>Annuler</button>
        </div>
      </section>}
    </>}
  </section>
}
