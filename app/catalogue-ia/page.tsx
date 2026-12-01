'use client'

import { useEffect, useState } from 'react'
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase/client'

const origin = 'https://academie.edpedago.com'
const modules = [
  ['formations/comprendre-ia', 'Comprendre l’IA et savoir lui parler', '96 min · 7 étapes'],
  ['formations/collaborer-ia', 'Collaborer avec l’IA', '90 min · 7 étapes'],
  ['formations/ingenierie-pedagogique', 'Ingénierie pédagogique et supports', '96 min · 7 étapes'],
  ['formations/evaluer-ia', 'Évaluer à l’ère de l’IA', '85 min · 7 étapes'],
  ['formations/gouvernance-charte', 'Gouvernance et charte IA', '97 min · 7 étapes'],
  ['formations/ia-responsable-5h', 'IA responsable', '5 h · 6 séquences'],
  ['formations/ia-au-travail', 'L’IA au travail', '6 h 30 · 8 modules'],
  ['formations/apprendre-avec-ia', 'Apprendre avec l’IA, sans perdre son jugement', '2 h · 5 étapes'],
  ['formations/enseigner-avec-ia', 'Enseigner avec l’IA, en gardant la main', '2 h · 5 étapes'],
  ['parcours-ia-2h', 'Compétences IA UNESCO, le parcours complet', '2 h · 6 modules'],
  ['masterclass-ia', 'Masterclass IA en formation', '45 min · 15 modules'],
  ['defi-ia', 'Défi IA', '20 min · 15 questions'],
] as const

type Progress = { module: string; opened_at: string; completed_at: string | null }

export default function CatalogueIA() {
  const [account, setAccount] = useState('')
  const [progress, setProgress] = useState<Record<string, Progress>>({})
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState<string | null>(null)
  const [available, setAvailable] = useState(false)
  const [query, setQuery] = useState('')

  useEffect(() => {
    if (!isSupabaseConfigured) return
    const db = getSupabase()
    let active = true
    let revision = 0
    const { data } = db.auth.onAuthStateChange((_event, session) => {
      const current = ++revision
      const id = session?.user.id ?? ''
      setAccount(id)
      setProgress({})
      setAvailable(false)
      if (!id) return
      window.setTimeout(async () => {
        if (!active || current !== revision) return
        const result = await db.from('etagia_academie_progress').select('module,opened_at,completed_at').eq('user_id', id)
        if (!active || current !== revision) return
        if (result.error) setMessage('Le suivi par compte est momentanément indisponible.')
        else {
          setMessage('')
          setAvailable(true)
          setProgress(Object.fromEntries((result.data as Progress[]).map(row => [row.module, row])))
        }
      }, 0)
    })
    return () => { active = false; data.subscription.unsubscribe() }
  }, [])

  async function save(module: string, complete: boolean) {
    if (!account || !available || pending) return
    setPending(module)
    const db = getSupabase()
    try {
      const created = await db.from('etagia_academie_progress').upsert({ user_id: account, module }, { onConflict: 'user_id,module', ignoreDuplicates: true })
      if (created.error) throw created.error
      const patch = complete
        ? db.from('etagia_academie_progress').update({ completed_at: new Date().toISOString() }).eq('user_id', account).eq('module', module).is('completed_at', null)
        : null
      if (patch && (await patch).error) throw new Error('Non enregistré')
      const result = await db.from('etagia_academie_progress').select('module,opened_at,completed_at').eq('user_id', account).eq('module', module).single()
      if (result.error) throw result.error
      const row = result.data as Progress
      setProgress(prev => ({ ...prev, [module]: row }))
      setMessage(complete ? 'Fin du module enregistrée.' : '')
    } catch { setMessage('Le suivi n’a pas pu être enregistré. Réessayez depuis le catalogue.') }
    finally { setPending(null) }
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-8">
      <a href="/" className="text-sm underline">Retour à ETAGIA</a>
      <header className="space-y-3 rounded-3xl bg-[#10382a] p-6 text-white sm:p-9">
        <h1 className="text-3xl font-semibold">Catalogue formation IA</h1>
        <p>Douze formations de l’Académie EdPedago, avec exercices, vidéos et quiz selon le parcours.</p>
        {account && available ? <p>{Object.values(progress).filter(row => row.completed_at).length} / {modules.length} formations déclarées terminées</p>
          : !account && <a className="inline-block rounded bg-white px-3 py-2 text-[#10382a]" href="/auth">Se connecter pour suivre mes formations</a>}
      </header>
      <label className="block max-w-lg">Rechercher une formation
        <input type="search" className="mt-1 block w-full rounded border px-3 py-2" value={query} onChange={event => setQuery(event.target.value)} />
      </label>
      {account && available && <p className="text-sm">Les modules s’ouvrent chez EdPedago. Revenez ici pour déclarer une formation terminée.</p>}
      {message && <p role="status">{message}</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {modules.filter(([, title]) => title.toLocaleLowerCase('fr').includes(query.trim().toLocaleLowerCase('fr'))).map(([module, title, duration]) => {
          const row = progress[module]
          return <article className="flex flex-col gap-3 rounded-2xl border bg-white p-5 text-[#163124]" key={module}>
            <p className="text-sm">{duration}</p>
            <h2 className="text-xl font-semibold">{title}</h2>
            {account && available && <p className="text-sm">{row?.completed_at ? 'Fin déclarée' : row ? 'Ouvert' : 'À découvrir'}</p>}
            <a className="mt-auto inline-block py-1 font-semibold underline" href={origin + '/' + module + '/'} target="_blank" rel="noopener noreferrer" onClick={() => { void save(module, false) }}>Ouvrir la formation ↗</a>
            {available && row && !row.completed_at && <button className="self-start rounded border px-3 py-2 text-sm" disabled={pending !== null} onClick={() => void save(module, true)}>Déclarer terminée</button>}
          </article>
        })}
      </div>
    </main>
  )
}
