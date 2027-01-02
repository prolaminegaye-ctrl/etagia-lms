'use client'

import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpenCheck, CheckCircle2, Clock3, KeyRound, LineChart, Mail, Search, UserCheck } from 'lucide-react'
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

  const contact = <section className={styles.cta} aria-labelledby="cta-title"><div className={`${styles.inner} ${styles.ctaInner}`}>
    <div>
      <h2 id="cta-title">Un besoin de formation pour votre établissement ?</h2>
      <p>EdPedago accompagne les équipes pédagogiques : cadrage, parcours sur mesure et formation des enseignants.</p>
    </div>
    <a className={styles.ctaButton} href="mailto:info@edpedago.com?subject=ETAGIA%20Acad%C3%A9mie%20%E2%80%94%20demande%20d%E2%80%99information">
      <Mail size={18} aria-hidden /> Nous écrire
    </a>
  </div></section>

  if (access !== 'approved' && access !== 'owner' && access !== 'team_reader') {
    const steps = [
      { icon: KeyRound, title: 'Connectez-vous', text: 'Créez votre compte ou connectez-vous avec le vôtre.' },
      { icon: UserCheck, title: 'Demandez l’accès', text: 'L’accès aux enseignements est accordé sur demande, après validation.' },
      { icon: BookOpenCheck, title: 'Apprenez à votre rythme', text: 'Ouvrez un enseignement, avancez et déclarez-le terminé.' },
    ]
    const benefits = [
      { icon: BookOpenCheck, title: 'Des enseignements structurés', text: 'Intelligence artificielle et éducation : comprendre, concevoir, évaluer et gouverner.' },
      { icon: CheckCircle2, title: 'Des exercices, des vidéos, des quiz', text: 'Selon l’enseignement, pour s’exercer et vérifier ses acquis en cours de route.' },
      { icon: LineChart, title: 'Une progression suivie', text: 'Votre avancement est enregistré sur votre compte, enseignement par enseignement.' },
    ]
    return shell(<>
      <header className={styles.hero}><div className={`${styles.inner} ${styles.heroSplit}`}>
        <div>
          <p className={styles.brand}>ETAGIA Académie · EdPedago</p>
          <h1>Maîtrisez l’intelligence artificielle au service de l’éducation</h1>
          <p className={styles.intro}>Un catalogue d’enseignements rigoureux, conçu pour les enseignants, les formateurs et les établissements. Un compte ne donne pas accès aux cours : l’accès est accordé après validation de votre demande.</p>
          <div className={styles.heroActions}>
            {access === 'anonymous' && <a className={styles.primary} href="/auth">Se connecter ou créer un compte <ArrowRight size={18} aria-hidden /></a>}
            {access === 'new' && <button className={styles.primary} disabled={busy} onClick={() => void updateAccess()}>Demander l’accès <ArrowRight size={18} aria-hidden /></button>}
            <a className={styles.ghost} href="#fonctionnement">Comment ça marche</a>
          </div>
          {access === 'loading' && <p className={styles.notice} role="status">Vérification de l’accès…</p>}
          {access === 'pending' && <p className={styles.notice}>Votre demande est en attente de validation. Vous serez autorisé dès qu’elle aura été examinée.</p>}
          {access === 'denied' && <p className={styles.notice}>Votre demande d’accès a été refusée.</p>}
          {access === 'unavailable' && <p className={styles.notice}>L’accès au catalogue n’a pas pu être vérifié. Réessayez dans un instant.</p>}
          {catalogueError && <p className={styles.notice} role="status">{catalogueError}</p>}
        </div>
        <ul className={styles.benefits} aria-label="Ce que propose le catalogue">
          {benefits.map(({ icon: Icon, title, text }) => <li key={title}>
            <span className={styles.icon}><Icon size={20} aria-hidden /></span>
            <div><h2>{title}</h2><p>{text}</p></div>
          </li>)}
        </ul>
      </div></header>
      {preview && <CataloguePreview preview={preview} />}
      <section className={styles.how} id="fonctionnement" aria-labelledby="how-title"><div className={styles.inner}>
        <h2 id="how-title">Trois étapes pour commencer</h2>
        <ol className={styles.steps}>
          {steps.map(({ icon: Icon, title, text }, index) => <li key={title}>
            <span className={styles.stepNum} aria-hidden>{index + 1}</span>
            <Icon size={22} aria-hidden className={styles.stepIcon} />
            <h3>{title}</h3>
            <p>{text}</p>
          </li>)}
        </ol>
      </div></section>
      {contact}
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

  const total = modules.length
  const done = Object.values(progress).filter(row => row.completed_at).length
  const share = total ? Math.round((done / total) * 100) : 0
  const ringLength = 2 * Math.PI * 44
  // Reprise : l'enseignement ouvert le plus récemment et non terminé.
  const resumeKey = Object.values(progress).filter(row => !row.completed_at).sort((a, b) => b.opened_at.localeCompare(a.opened_at))[0]?.module
  const resume = modules.find(entry => entry[0] === resumeKey)
  // Parcours phare : le plus long programme du catalogue.
  const flagship = modules.find(entry => entry[0] === 'sciences-education-ia')
  const cardLabel = (row?: Progress) => row?.completed_at ? 'Revoir' : row ? 'Reprendre' : 'Commencer'

  return shell(<>
    <header className={styles.hero}><div className={`${styles.inner} ${styles.heroSplit}`}>
      <div>
        <p className={styles.brand}>ETAGIA Académie · EdPedago</p>
        <h1>Catalogue des enseignements</h1>
        {access === 'team_reader' && <p className={styles.notice}>Accès équipe · lecture seule</p>}
        <p className={styles.intro}>Intelligence artificielle et éducation : des enseignements pour comprendre, concevoir, évaluer et gouverner. Selon l’enseignement, des exercices, des vidéos et des quiz accompagnent la progression.</p>
        <div className={styles.heroActions}>
          {resume && <a className={styles.primary} href={moduleLinks[resume[0]]} target="_blank" rel="noopener noreferrer" onClick={() => { void save(resume[0], false) }}>Reprendre : {resume[1]} <ArrowUpRight size={18} aria-hidden /></a>}
          {!resume && flagship && <a className={styles.primary} href={moduleLinks[flagship[0]]} target="_blank" rel="noopener noreferrer" onClick={() => { void save(flagship[0], false) }}>Découvrir le parcours phare <ArrowUpRight size={18} aria-hidden /></a>}
          <a className={styles.ghost} href="#enseignements">Parcourir les {total} enseignements</a>
        </div>
        {!account && <p className={styles.notice}><a href="/auth">Connectez-vous</a> pour suivre votre progression.</p>}
      </div>
      <div className={styles.summary}>
        {canTrack ? <>
          <div className={styles.ring} role="img" aria-label={`${done} enseignements terminés sur ${total}`}>
            <svg viewBox="0 0 100 100" aria-hidden>
              <circle cx="50" cy="50" r="44" className={styles.ringTrack} />
              <circle cx="50" cy="50" r="44" className={styles.ringValue} strokeDasharray={`${(share / 100) * ringLength} ${ringLength}`} transform="rotate(-90 50 50)" />
            </svg>
            <span>{share}<small>%</small></span>
          </div>
          <p className={styles.summaryText}><strong>{done} sur {total}</strong> enseignements déclarés terminés</p>
        </> : <p className={styles.summaryText}><strong>{total}</strong> enseignements</p>}
        <dl className={styles.facts} aria-label="L’offre en chiffres">
          <div><dt>Enseignements</dt><dd>{total}</dd></div>
          <div><dt>Disciplines</dt><dd>{themes.length}</dd></div>
        </dl>
      </div>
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
      <div className={styles.toolbar} id="enseignements">
        <label className={styles.field}><span className={styles.visually}>Rechercher un enseignement</span>
          <Search size={18} aria-hidden className={styles.searchIcon} />
          <input type="search" placeholder="Rechercher un enseignement" value={query} onChange={event => setQuery(event.target.value)} />
        </label>
        <ul className={styles.themes} aria-label="Disciplines">
          <li><button type="button" aria-pressed={category === ''} onClick={() => setCategory('')}>Toutes <span>{total}</span></button></li>
          {themes.map(theme => <li key={theme}><button type="button" aria-pressed={category === theme} onClick={() => setCategory(theme)}>{theme} <span>{modules.filter(entry => entry[3] === theme).length}</span></button></li>)}
        </ul>
      </div>
      {canTrack && <p className={styles.status}>Les enseignements s’ouvrent chez EdPedago. Revenez ici pour déclarer un enseignement terminé.</p>}
      {message && <p className={styles.status} role="status">{message}</p>}
      <p className={styles.count} aria-live="polite">{results.length === 0 ? 'Aucun enseignement ne correspond à votre recherche.' : `${results.length} enseignement${results.length > 1 ? 's' : ''}`}</p>
      {departments.map(({ theme, entries }) => {
        const tone = themes.indexOf(theme) % 5
        return <section className={styles.dept} data-tone={tone} key={theme} aria-labelledby={`dept-${themes.indexOf(theme)}`}>
          <div className={styles.deptHead}>
            <span className={styles.roman} aria-hidden>{roman[themes.indexOf(theme)] ?? themes.indexOf(theme) + 1}</span>
            <h2 id={`dept-${themes.indexOf(theme)}`}>{theme}</h2>
            <span className={styles.deptCount}>{entries.length} enseignement{entries.length > 1 ? 's' : ''}</span>
          </div>
          <ol className={styles.list}>
            {entries.map(([module, title, duration]) => {
              const row = progress[module]
              const ref = String(modules.findIndex(entry => entry[0] === module) + 1).padStart(2, '0')
              const [length, content] = duration.split(' · ')
              return <li className={styles.course} data-featured={module === 'sciences-education-ia' ? 'true' : undefined} key={module}>
                <div className={styles.courseTop}>
                  <span className={styles.ref} aria-hidden>{ref}</span>
                  {module === 'sciences-education-ia' && <span className={styles.badge}>Parcours phare</span>}
                  {canTrack && <span className={styles.stateTag} data-on={row?.completed_at ? 'done' : row ? 'open' : 'none'}>{row?.completed_at ? 'Terminé' : row ? 'En cours' : 'À découvrir'}</span>}
                </div>
                <h3>{title}</h3>
                <p className={styles.meta}><span><Clock3 size={15} aria-hidden /> {length}</span>{content && <span>{content}</span>}</p>
                <div className={styles.actions}>
                  <a className={styles.open} href={moduleLinks[module]} target="_blank" rel="noopener noreferrer" aria-label={`${cardLabel(row)} l’enseignement ${title} (nouvel onglet)`} onClick={() => { void save(module, false) }}>{cardLabel(row)} <ArrowUpRight size={16} aria-hidden /></a>
                  {canTrack && row && !row.completed_at && <button className={styles.complete} disabled={pending !== null} onClick={() => void save(module, true)}>Déclarer terminé</button>}
                </div>
              </li>
            })}
          </ol>
        </section>
      })}
    </div>
    {contact}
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
