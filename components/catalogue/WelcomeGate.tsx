'use client'
// Vidéo de bienvenue affichée en tête du catalogue. Les enseignements ne sont
// rendus qu'après un premier visionnage complet (mémorisé dans ce navigateur).
// Il s'agit d'un parcours d'accueil, pas d'un contrôle d'accès.
import { useRef, useState, useSyncExternalStore } from 'react'
import { Play } from 'lucide-react'
import styles from '@/app/catalogue-ia/catalogue.module.css'

const KEY = 'etagia:catalogue-bienvenue:v1'
const subscribe = (notify: () => void) => {
  window.addEventListener('storage', notify)
  return () => window.removeEventListener('storage', notify)
}
const alreadySeen = () => {
  try { return window.localStorage.getItem(KEY) === '1' } catch { return false }
}

export default function WelcomeGate({ children }: { children: React.ReactNode }) {
  const video = useRef<HTMLVideoElement>(null)
  const watched = useRef(0) // position la plus loin réellement regardée, en secondes
  const stored = useSyncExternalStore(subscribe, alreadySeen, () => false)
  const [finished, setFinished] = useState(false)
  const [failed, setFailed] = useState(false)
  const [started, setStarted] = useState(false)
  const unlocked = stored || finished || failed

  function finish() {
    setFinished(true)
    try { window.localStorage.setItem(KEY, '1') } catch { /* navigation privée : valable pour cette visite */ }
  }

  return (
    <>
      <section className={styles.welcome} aria-label="Vidéo de bienvenue">
        <div className={styles.welcomeInner}>
          <p className={styles.welcomeKicker}>Avant de commencer</p>
          <div className={styles.screen}>
            <video
              ref={video}
              src="/videos/catalogue-bienvenue.mp4"
              poster="/videos/catalogue-bienvenue.jpg"
              preload="metadata"
              playsInline
              controls={started}
              onPlay={() => setStarted(true)}
              onTimeUpdate={event => {
                const { currentTime, seeking } = event.currentTarget
                if (!seeking && currentTime - watched.current < 1.5) watched.current = Math.max(watched.current, currentTime)
              }}
              onSeeking={event => {
                const player = event.currentTarget
                if (!unlocked && player.currentTime > watched.current + 1) player.currentTime = watched.current
              }}
              onEnded={finish}
              onError={() => setFailed(true)}
            >
              <track kind="captions" src="/videos/catalogue-bienvenue.fr.vtt" srcLang="fr" label="Français" />
              Votre navigateur ne permet pas de lire cette vidéo.
            </video>
            {!started && !failed && (
              <button type="button" aria-label="Regarder la vidéo de bienvenue, 45 secondes" className={styles.playCover} onClick={() => { void video.current?.play() }}>
                <span className={styles.playDisc}><Play size={30} aria-hidden fill="currentColor" /></span>
                <span className={styles.playLabel}>Regarder la vidéo de bienvenue · 45 s</span>
              </button>
            )}
          </div>
          <p className={styles.welcomeNote} role="status">
            {failed ? 'La vidéo n’a pas pu être chargée. Le catalogue reste accessible ci-dessous.'
              : unlocked ? 'Le catalogue est disponible ci-dessous.'
              : 'Le catalogue et les enseignements s’affichent à la fin de la vidéo.'}
          </p>
        </div>
      </section>
      {unlocked && children}
    </>
  )
}
