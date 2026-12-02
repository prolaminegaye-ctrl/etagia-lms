'use client'

import { useEffect, useRef, useState } from 'react'
import { BookOpen, CheckCircle2, FileUp, RotateCcw, Volume2 } from 'lucide-react'
import { ACCEPT, readSource, type StudioSource } from '@/lib/ia/readers'
import { useKoccSpeech, type KoccLanguage } from '@/lib/ia/kocc-speech'
import { authenticatedFetch } from '@/lib/supabase/authenticated-fetch'
import { REVISION_FILE_BYTES, REVISION_GOAL_LIMIT, REVISION_TEXT_LIMIT, type RevisionTurn } from '@/lib/ia/revision'
import styles from './revision.module.css'

type Exchange = { answer: string; turn: RevisionTurn; language: KoccLanguage }

export function RevisionDocument({ level, language, active }: { level: string; language: KoccLanguage; active: boolean }) {
  const [source, setSource] = useState<StudioSource | null>(null)
  const [goal, setGoal] = useState('')
  const [answer, setAnswer] = useState('')
  const [exchanges, setExchanges] = useState<Exchange[]>([])
  const [busy, setBusy] = useState(false)
  const [reading, setReading] = useState(false)
  const [error, setError] = useState('')
  const [showReport, setShowReport] = useState(false)
  const speech = useKoccSpeech()
  const stop = speech.stop
  const dialogue = useRef<HTMLDivElement>(null)
  useEffect(() => { if (!active) stop() }, [active, stop])
  useEffect(() => {
    if (active && dialogue.current) dialogue.current.scrollTop = dialogue.current.scrollHeight
  }, [active, exchanges.length])
  const current = exchanges.at(-1)?.turn
  const achieved = current?.objectives.filter(item => item.achieved).length ?? 0
  const complete = Boolean(current && achieved === current.objectives.length)

  async function pick(file: File) {
    setError('')
    setSource(null)
    setReading(true)
    try {
      if (file.size > REVISION_FILE_BYTES) throw new Error('Choisis un fichier de 1 Mo maximum ou un extrait du cours.')
      const result = await readSource(file, 0)
      if (result.kind === 'text' && result.text.length > REVISION_TEXT_LIMIT) throw new Error('Choisis un extrait de 24 000 caractères maximum.')
      setSource(result)
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Impossible de lire ce fichier.') }
    finally { setReading(false) }
  }

  async function send() {
    if (busy || (current ? complete || !answer.trim() : !source)) return
    const text = answer.trim()
    setBusy(true)
    setError('')
    speech.stop()
    try {
      const response = await authenticatedFetch('/api/tutor-revision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(current ? {
          action: 'answer', previous: current, answer: text, language,
          history: exchanges.slice(-4).map(({ answer, turn }) => ({ answer, reply: turn.reply })),
        } : { action: 'start', source, goal, level, language }),
      })
      const turn = await response.json()
      if (!response.ok) throw new Error(turn.error || 'La révision est indisponible.')
      setExchanges(items => [...items, { answer: text, turn, language }])
      setAnswer('')
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'La révision est indisponible.') }
    finally { setBusy(false) }
  }

  return <section className={styles.panel} aria-labelledby="revision-title">
    <h2 id="revision-title"><BookOpen size={22} aria-hidden /> Réviser un document</h2>
    {!current ? <form onSubmit={event => { event.preventDefault(); void send() }}>
      <p>Dépose ton cours et choisis ce que tu veux savoir faire. Kocc Barma te posera une question à la fois.</p>
      <label className={styles.drop}><FileUp size={20} aria-hidden /> Sélectionner un document
        <input type="file" accept={ACCEPT} disabled={reading || busy} onChange={event => {
          const file = event.target.files?.[0]
          if (file) void pick(file)
        }} />
        <small>PDF, Word (.docx) ou texte · 1 Mo maximum</small>
      </label>
      {source && <p className={styles.file}>Document : {source.name}</p>}
      <label>Objectif de révision <small>(facultatif)</small>
        <textarea value={goal} onChange={event => setGoal(event.target.value)} maxLength={REVISION_GOAL_LIMIT} placeholder="Par exemple : expliquer la différence entre une cellule animale et une cellule végétale." rows={2} disabled={busy} />
      </label>
      <p className={styles.note}>Le document est envoyé au service IA au démarrage de la séance. Évite les documents confidentiels.</p>
      <button className={styles.primary} disabled={!source || busy || reading}>Commencer la révision</button>
    </form> : <>
      <div className={styles.heading}>
        <p className={styles.file}>{source?.name}</p>
        <button type="button" className={styles.secondary} disabled={busy} onClick={() => { speech.stop(); setExchanges([]); setSource(null); setGoal(''); setAnswer(''); setError(''); setShowReport(false) }}><RotateCcw size={15} aria-hidden /> Nouvelle révision</button>
      </div>
      <div className={styles.progress} aria-live="polite">
        <h3>{complete ? 'Bilan de la séance' : 'Objectifs de la séance'}</h3>
        <progress value={achieved} max={current.objectives.length} aria-label="Objectifs atteints" />
        <p>{achieved} / {current.objectives.length} objectifs atteints d’après les réponses de la séance</p>
        <ul>{current.objectives.map((item, index) => <li key={index}>{item.achieved ? <CheckCircle2 size={16} aria-hidden /> : <span aria-hidden>○</span>}{item.label} <small>{item.achieved ? 'Acquis' : 'À travailler'}</small></li>)}</ul>
      </div>
      <div ref={dialogue} className={styles.dialogue} aria-label="Échanges de révision" tabIndex={0}>
        {exchanges.map(({ answer: previousAnswer, turn, language: turnLanguage }, index) => <div key={index}>
          {previousAnswer && <p className={styles.answer}><strong>Toi</strong><br />{previousAnswer}</p>}
          <div className={styles.tutor}><strong>Kocc Barma</strong><p lang={turnLanguage}>{turn.reply}</p>
            {speech.supported && <button className={styles.secondary} type="button" disabled={busy} onClick={() => speech.speaking ? speech.stop() : void speech.speak(turn.reply, turnLanguage)}><Volume2 size={15} aria-hidden /> {speech.speaking ? 'Arrêter' : 'Écouter'}</button>}
          </div>
        </div>)}
      </div>
      {!complete && <form onSubmit={event => { event.preventDefault(); void send() }}>
        <label>Ta réponse
          <textarea value={answer} maxLength={2400} onChange={event => setAnswer(event.target.value)} rows={2} disabled={busy} placeholder="Explique ce que tu as compris ou demande un indice." />
        </label>
        <div className={styles.actions}><button className={styles.primary} disabled={!answer.trim() || busy}>Envoyer ma réponse</button>
          <button type="button" className={styles.secondary} aria-expanded={showReport} onClick={() => setShowReport(value => !value)}>{showReport ? 'Masquer le bilan' : 'Voir le bilan provisoire'}</button></div>
        {showReport && <p role="status">{achieved} objectif{achieved === 1 ? '' : 's'} acquis. Reprends les objectifs marqués « À travailler » dans la liste ci-dessus, puis poursuis la révision.</p>}
      </form>}
    </>}
    {busy && <p role="status">Kocc Barma prépare la suite…</p>}
    {reading && <p role="status">Lecture du fichier…</p>}
    {error && <p role="alert" className={styles.error}>{error}</p>}
    {speech.error && <p role="status">{speech.error}</p>}
  </section>
}
