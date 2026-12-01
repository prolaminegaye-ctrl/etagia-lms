'use client'

import { ArrowLeft, ArrowUpRight, Clock3 } from 'lucide-react'
import styles from './catalogue.module.css'
import { useEffect, useState } from 'react'
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase/client'

const origin = 'https://academie.edpedago.com'
const modules = [
  ['formations/comprendre-ia', 'Comprendre l’IA et savoir lui parler', '96 min · 7 étapes', 'Fondamentaux'],
  ['formations/collaborer-ia', 'Collaborer avec l’IA', '90 min · 7 étapes', 'Fondamentaux'],
  ['formations/ingenierie-pedagogique', 'Ingénierie pédagogique et supports', '96 min · 7 étapes', 'Pédagogie'],
  ['formations/evaluer-ia', 'Évaluer à l’ère de l’IA', '85 min · 7 étapes', 'Pédagogie'],
  ['formations/gouvernance-charte', 'Gouvernance et charte IA', '97 min · 7 étapes', 'Responsabilité et gouvernance'],
  ['formations/ia-responsable-5h', 'IA responsable', '5 h · 6 séquences', 'Responsabilité et gouvernance'],
  ['formations/ia-au-travail', 'L’IA au travail', '6 h 30 · 8 modules', 'Pratique professionnelle'],
  ['formations/apprendre-avec-ia', 'Apprendre avec l’IA, sans perdre son jugement', '2 h · 5 étapes', 'Fondamentaux'],
  ['formations/enseigner-avec-ia', 'Enseigner avec l’IA, en gardant la main', '2 h · 5 étapes', 'Pédagogie'],
  ['parcours-ia-2h', 'Compétences IA UNESCO, le parcours complet', '2 h · 6 modules', 'Pédagogie'],
  ['masterclass-ia', 'Masterclass IA en formation', '45 min · 15 modules', 'Pédagogie'],
  ['defi-ia', 'Défi IA', '20 min · 15 questions', 'Fondamentaux'],
] as const

type Progress = { module: string; opened_at: string; completed_at: string | null }

export default function CatalogueIA() {
  const [account, setAccount] = useState('')
  const [progress, setProgress] = useState<Record<string, Progress>>({})
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState<string | null>(null)
  const [available, setAvailable] = useState(false)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')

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

  const normalize = (value: string) => value.toLocaleLowerCase('fr').normalize('NFD').replace(/\p{Diacritic}/gu, '')
  const results = modules.filter(([, title, , theme]) =>
    (!category || theme === category) && normalize(title).includes(normalize(query.trim()))
  )

  return (
    <main className={styles.page}>
      <a href="/" className={styles.back}><ArrowLeft size={16} aria-hidden /> Retour à ETAGIA</a>
      <header className={styles.hero}>
        <p className={styles.brand}>ETAGIA Académie · EdPedago</p>
        <h1>Catalogue formation IA</h1>
        <p className={styles.intro}>Explorez les formations de l’Académie EdPedago pour apprendre, enseigner et travailler avec l’IA. Selon le parcours, retrouvez des exercices, des vidéos et des quiz.</p>
        {account && available ? <p className={styles.progress}>{Object.values(progress).filter(row => row.completed_at).length} / {modules.length} formations déclarées terminées</p>
          : !account && <a className={styles.heroLink} href="/auth">Se connecter pour suivre mes formations</a>}
      </header>
      <div className={styles.toolbar}>
        <label className={styles.field}>Rechercher une formation
          <input type="search" placeholder="Titre de la formation" value={query} onChange={event => setQuery(event.target.value)} />
        </label>
        <label className={styles.field}>Thématique
          <select value={category} onChange={event => setCategory(event.target.value)}>
            <option value="">Toutes les thématiques</option>
            {[...new Set(modules.map(entry => entry[3]))].map(theme => <option key={theme}>{theme}</option>)}
          </select>
        </label>
      </div>
      {account && available && <p className={styles.status}>Les modules s’ouvrent chez EdPedago. Revenez ici pour déclarer une formation terminée.</p>}
      {message && <p className={styles.status} role="status">{message}</p>}
      <p className={styles.count} aria-live="polite">{results.length === 0 ? 'Aucune formation ne correspond à votre recherche.' : `${results.length} formation${results.length > 1 ? 's' : ''}`}</p>
      <div className={styles.grid}>
        {results.map(([module, title, duration, theme]) => {
          const row = progress[module]
          return <article className={styles.course} key={module}>
            <span className={styles.tag}>{theme}</span>
            <h2>{title}</h2>
            <p className={styles.meta}><Clock3 size={16} aria-hidden /> {duration}</p>
            {account && available && <p className={styles.progress}>{row?.completed_at ? 'Fin déclarée' : row ? 'Ouvert' : 'À découvrir'}</p>}
            <div className={styles.actions}>
              <a className={styles.open} href={origin + '/' + module + '/'} target="_blank" rel="noopener noreferrer" aria-label={`Ouvrir la formation ${title} (nouvel onglet)`} onClick={() => { void save(module, false) }}>Ouvrir la formation <ArrowUpRight size={16} aria-hidden /></a>
              {available && row && !row.completed_at && <button className={styles.complete} disabled={pending !== null} onClick={() => void save(module, true)}>Déclarer terminée</button>}
            </div>
          </article>
        })}
      </div>
    </main>
  )
}
