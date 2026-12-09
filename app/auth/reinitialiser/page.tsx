'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { getSupabase } from '@/lib/supabase/client'
import { recoveryRedirectUrl } from '@/lib/auth/recoveryRedirect'

export default function ResetPasswordPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    const client = getSupabase()
    const { data } = client.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || event === 'INITIAL_SESSION') setReady(Boolean(session))
    })
    return () => data.subscription.unsubscribe()
  }, [])

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    const client = getSupabase()
    try {
      if (!ready) {
        const { error } = await client.auth.resetPasswordForEmail(email.trim(), { redirectTo: recoveryRedirectUrl(window.location.origin) })
        if (error) throw error
        setMessage('Si un compte correspond à cette adresse, vérifiez votre boîte e-mail pour ouvrir le lien.')
      } else {
        const { error } = await client.auth.updateUser({ password })
        if (error) throw error
        setPassword('')
        setDone(true)
        setMessage('Votre mot de passe a été enregistré.')
      }
    } catch {
      setMessage(ready ? 'Impossible de modifier le mot de passe. Demandez un nouveau lien si votre session a expiré.' : 'Impossible d’envoyer le lien pour le moment. Réessayez dans quelques minutes.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto max-w-lg space-y-5 px-5 py-12">
      <h1 className="text-2xl font-semibold">Réinitialiser mon mot de passe</h1>
      {!done && <form className="space-y-4 rounded-xl border p-5" onSubmit={submit}>
        <label className="block space-y-2">
          <span>{ready ? 'Nouveau mot de passe' : 'Adresse e-mail du compte'}</span>
          {ready ? <input className="block w-full rounded border p-2" required type="password" minLength={8} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} />
            : <input className="block w-full rounded border p-2" required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} />}
        </label>
        <button className="rounded bg-emerald-800 px-4 py-2 text-white disabled:opacity-50" type="submit" disabled={busy}>{ready ? 'Enregistrer mon mot de passe' : 'Envoyer le lien'}</button>
      </form>}
      {message && <p role="status">{message}</p>}
      <a className="underline" href={done ? '/admin' : '/auth'}>{done ? 'Ouvrir l’administration' : 'Revenir à la connexion'}</a>
    </main>
  )
}
