'use client'

import { ArrowLeft, ArrowUpRight, Clock3 } from 'lucide-react'
import styles from './catalogue.module.css'
import WelcomeGate from '@/components/catalogue/WelcomeGate'
import { authenticatedFetch } from '@/lib/supabase/authenticated-fetch'
import type { modules as catalogueModules } from '@/lib/catalogue-modules'
import type { CataloguePilot } from '@/lib/catalogue-pilot'
import { useEffect, useState } from 'react'
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase/client'

const origin = 'https://academie.edpedago.com'
type Progress = { module: string; opened_at: string; completed_at: string | null }

export default function CatalogueIA() {
  const [moduleLinks, setModuleLinks] = useState<Record<string, string>>({})
  const [modules, setModules] = useState<typeof catalogueModules | []>([])
  const [pilot, setPilot] = useState<{ account: string; content: CataloguePilot } | null>(null)
  const [access, setAccess] = useState('loading')
  const [requests, setRequests] = useState<{ user_id: string; email: string; status: string }[]>([])
  const [catalogueError, setCatalogueError] = useState('')
  const [busy, setBusy] = useState(false)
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

  useEffect(() => {
    let active = true
    setAccess('loading')
    setPilot(null)
    setModules([])
    setRequests([])
    setCatalogueError('')
    if (!account) { setAccess('anonymous'); return }
    void authenticatedFetch('/api/catalogue-access', { cache: 'no-store' }).then(async response => {
      if (!response.ok) throw new Error()
      const result = await response.json()
      if (!active) return
      setAccess(result.status)
      setPilot(result.preview ? { account, content: result.preview } : null)
      setModules(result.modules ?? [])
      setModuleLinks(result.links ?? {})
      setRequests(result.requests ?? [])
      if (result.requestsUnavailable) setCatalogueError('Les demandes d’accès sont momentanément indisponibles.')
    }).catch(() => { if (active) setAccess('unavailable') })
    return () => { active = false }
  }, [account])

  useEffect(() => {
    if (!pilot) return
    const hideExpired = () => {
      if (Date.now() >= pilot.content.closesAt) setPilot(null)
    }
    const timer = window.setTimeout(hideExpired, Math.max(0, pilot.content.closesAt - Date.now()))
    document.addEventListener('visibilitychange', hideExpired)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', hideExpired)
    }
  }, [pilot])

  async function updateAccess(userId?: string, status?: 'approved' | 'denied') {
    setBusy(true)
    setCatalogueError('')
    try {
      const response = await authenticatedFetch('/api/catalogue-access', userId
        ? { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId, status }) }
        : { method: 'POST' })
      if (!response.ok) throw new Error()
      const result = await response.json()
      if (userId) setRequests(rows => rows.map(row => row.user_id === userId ? { ...row, status: result.status } : row))
      else setAccess(result.status)
    } catch { setCatalogueError('La mise à jour a échoué. Réessayez.') }
    finally { setBusy(false) }
  }

  async function save(module: string, complete: boolean) {
    if (!account || !available || pending || access === 'team_reader') return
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

  const shell = (children: React.ReactNode) => <main className={styles.page}>
    <div className={styles.topbar}><div className={`${styles.inner}`}>
      <a href="/" className={styles.back}><ArrowLeft size={16} aria-hidden /> Retour à ETAGIA</a>
      <span className={styles.org}>ETAGIA Académie</span>
    </div></div>
    <WelcomeGate>{children}</WelcomeGate>
  </main>

  const preview = pilot?.account === account ? pilot.content : null
  if (access !== 'approved' && access !== 'owner' && access !== 'team_reader') {
    return shell(<><header className={styles.hero}><div className={styles.inner}>
      <p className={styles.brand}>ETAGIA Académie · EdPedago</p>
      <h1>Catalogue des enseignements</h1>
      <p className={styles.intro}>Un compte ne donne pas accès aux cours. L’accès aux enseignements est accordé après validation de votre demande.</p>
      {access === 'anonymous' && <a className={styles.heroLink} href="/auth">Se connecter ou créer un compte</a>}
      {access === 'new' && <button className={styles.heroLink} disabled={busy} onClick={() => void updateAccess()}>Demander l’accès</button>}
      {access === 'loading' && <p className={styles.progress} role="status">Vérification de l’accès…</p>}
      {access === 'pending' && <p className={styles.progress}>Votre demande est en attente de validation.</p>}
      {access === 'denied' && <p className={styles.progress}>Votre demande d’accès a été refusée.</p>}
      {access === 'unavailable' && <p className={styles.progress}>L’accès au catalogue n’a pas pu être vérifié.</p>}
      {catalogueError && <p className={styles.progress} role="status">{catalogueError}</p>}
    </div></header>
    {preview && <CataloguePreview preview={preview} />}
    </>)
  }

  const canTrack = access !== 'team_reader' && account && available
  const normalize = (value: string) => value.toLocaleLowerCase('fr').normalize('NFD').replace(/\p{Diacritic}/gu, '')
  const themes = [...new Set(modules.map(entry => entry[3]))]
  const results = modules.filter(([, title, , theme]) =>
    (!category || theme === category) && normalize(title).includes(normalize(query.trim()))
  )
  const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']
  const departments = themes
    .map(theme => ({ theme, entries: results.filter(entry => entry[3] === theme) }))
    .filter(department => department.entries.length > 0)

  return shell(<>
    <header className={styles.hero}><div className={`${styles.inner} ${styles.grid2}`}>
      <div>
        <p className={styles.brand}>ETAGIA Académie · EdPedago</p>
        <h1>Catalogue des enseignements</h1>
        {access === 'team_reader' && <p className={styles.progress}>Accès équipe · lecture seule</p>}
        <p className={styles.intro}>Intelligence artificielle et éducation : des enseignements pour comprendre, concevoir, évaluer et gouverner. Selon l’enseignement, des exercices, des vidéos et des quiz accompagnent la progression.</p>
        {canTrack ? <p className={styles.progress}>{Object.values(progress).filter(row => row.completed_at).length} sur {modules.length} enseignements déclarés terminés</p>
          : !account && <a className={styles.heroLink} href="/auth">Se connecter pour suivre ma progression</a>}
      </div>
      <dl className={styles.facts} aria-label="L’offre en chiffres">
        <div><dt>Enseignements</dt><dd>{modules.length}</dd></div>
        <div><dt>Disciplines</dt><dd>{themes.length}</dd></div>
      </dl>
    </div></header>
    {preview && <CataloguePreview preview={preview} />}
    <div className={styles.inner}>
      {access === 'owner' && <section className={styles.requests} aria-label="Demandes d’accès au catalogue">
        <h2>Demandes d’accès</h2>
        {catalogueError && <p role="status">{catalogueError}</p>}
        {requests.length === 0 && <p>Aucune demande pour le moment.</p>}
        {requests.map(row => <article className={styles.request} key={row.user_id}>
          <p>{row.email} · {row.status === 'approved' ? 'Autorisé' : row.status === 'denied' ? 'Refusé' : 'En attente'}</p>
          {row.status !== 'approved' && <button disabled={busy} className={styles.complete} onClick={() => void updateAccess(row.user_id, 'approved')}>Autoriser</button>}
          {row.status !== 'denied' && <button disabled={busy} className={styles.complete} onClick={() => void updateAccess(row.user_id, 'denied')}>{row.status === 'approved' ? 'Retirer l’accès' : 'Refuser'}</button>}
        </article>)}
      </section>}
      <div className={styles.toolbar}>
        <label className={styles.field}>Rechercher un enseignement
          <input type="search" placeholder="Intitulé de l’enseignement" value={query} onChange={event => setQuery(event.target.value)} />
        </label>
        <ul className={styles.themes} aria-label="Disciplines">
          <li><button type="button" aria-pressed={category === ''} onClick={() => setCategory('')}>Toutes</button></li>
          {themes.map(theme => <li key={theme}><button type="button" aria-pressed={category === theme} onClick={() => setCategory(theme)}>{theme}</button></li>)}
        </ul>
      </div>
      {canTrack && <p className={styles.status}>Les enseignements s’ouvrent chez EdPedago. Revenez ici pour déclarer un enseignement terminé.</p>}
      {message && <p className={styles.status} role="status">{message}</p>}
      <p className={styles.count} aria-live="polite">{results.length === 0 ? 'Aucun enseignement ne correspond à votre recherche.' : `${results.length} enseignement${results.length > 1 ? 's' : ''}`}</p>
      {departments.map(({ theme, entries }) => <section className={styles.dept} key={theme} aria-labelledby={`dept-${themes.indexOf(theme)}`}>
        <div className={styles.deptHead}>
          <span className={styles.roman} aria-hidden>{roman[themes.indexOf(theme)] ?? themes.indexOf(theme) + 1}.</span>
          <h2 id={`dept-${themes.indexOf(theme)}`}>{theme}</h2>
          <span className={styles.deptCount}>{entries.length}</span>
        </div>
        <ol className={styles.list}>
          {entries.map(([module, title, duration]) => {
            const row = progress[module]
            const ref = String(modules.findIndex(entry => entry[0] === module) + 1).padStart(2, '0')
            return <li className={styles.course} key={module}>
              <span className={styles.ref} aria-hidden>{ref}</span>
              <div>
                <h3>{title}</h3>
                <p className={styles.meta}><Clock3 size={16} aria-hidden /> {duration}</p>
                {canTrack && <p className={styles.progress}><span className={styles.state} data-on={row?.completed_at ? 'done' : row ? 'open' : 'none'} aria-hidden />{row?.completed_at ? 'Fin déclarée' : row ? 'Ouvert' : 'À découvrir'}</p>}
              </div>
              <div className={styles.actions}>
                <a className={styles.open} href={moduleLinks[module]} target="_blank" rel="noopener noreferrer" aria-label={`Ouvrir l’enseignement ${title} (nouvel onglet)`} onClick={() => { void save(module, false) }}>Ouvrir l’enseignement <ArrowUpRight size={16} aria-hidden /></a>
                {canTrack && row && !row.completed_at && <button className={styles.complete} disabled={pending !== null} onClick={() => void save(module, true)}>Déclarer terminé</button>}
              </div>
            </li>
          })}
        </ol>
      </section>)}
    </div>
  </>)
}

function CataloguePreview({ preview }: { preview: CataloguePilot }) {
  return (
    <section className={styles.inner} aria-labelledby="aperçu-catalogue">
      <div className={styles.dept}>
        <div className={styles.deptHead}><h2 id="aperçu-catalogue">Aperçu temporaire du catalogue</h2></div>
        <p className={styles.status}>Les fiches et l’extrait ci-dessous sont consultables jusqu’au{' '}
          <time dateTime={new Date(preview.closesAt).toISOString()}>
            {new Intl.DateTimeFormat('fr', { dateStyle: 'long', timeStyle: 'short' }).format(preview.closesAt)}
          </time>. Les formations complètes restent sur demande.</p>
        <article className={styles.pilotSample} aria-labelledby="extrait-catalogue">
          <p>Extrait de la formation « {preview.sample.formation} »</p>
          <h3 id="extrait-catalogue">{preview.sample.title}</h3>
          <p><strong>Objectif :</strong> {preview.sample.objective}</p>
          <h4>Deux repères pour aborder le cas</h4>
          <dl>{preview.sample.concepts.map(({ term, lesson }) => <div key={term}><dt>{term}</dt><dd>{lesson}</dd></div>)}</dl>
          <h4>À vous de jouer</h4>
          <p>{preview.sample.case}</p>
          <p><strong>{preview.sample.question}</strong></p>
          <details><summary>Voir le corrigé</summary><p>{preview.sample.solution}</p></details>
        </article>
        <ul className={styles.pilotCards} aria-label="Fiches du catalogue">
          {preview.cards.map(card => <li key={card.title}>
            <h3>{card.title}</h3>
            <p>{card.theme} · {card.duration}</p>
            {card.objective && <p className={styles.pilotObjective}>{card.objective}</p>}
          </li>)}
        </ul>
      </div>
    </section>
  )
}
