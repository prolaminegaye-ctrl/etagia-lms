'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { authenticatedFetch } from '@/lib/supabase/authenticated-fetch'
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase/client'
import { UNESCO_TITLE, type UnescoMode } from '@/lib/modules/unesco-v5'
import { buildUnescoFrame } from '@/lib/modules/unesco-v5-frame'

const innerKeys: Record<UnescoMode, string> = {
  app: 'etagia.iaresponsable.unesco.v1',
  ens: 'etagia.iaresponsable.unesco.ens.v1',
}

type Ready = { doc: string; storageKey: string; channel: string; scope: string }

export default function UnescoV5Player({ mode }: { mode: UnescoMode }) {
  const [ready, setReady] = useState<Ready | null>(null)
  const [status, setStatus] = useState('Vérification de votre accès…')
  const [attempt, retry] = useState(0)
  const [error, fail] = useState(0)
  const [visible, show] = useState(false)
  const frame = useRef<HTMLIFrameElement>(null)
  const modeName = mode === 'ens' ? 'Formateur' : 'Apprenant'
  const back = mode === 'ens' ? '/formateur' : '/dashboard'
  useEffect(() => {
    const abort = new AbortController()
    const timeout = window.setTimeout(() => {
      abort.abort()
      fail(504)
      setStatus('Le chargement prend trop de temps. Vérifiez votre connexion et réessayez.')
    }, 90000)
    void (async () => {
      try {
        const response = await authenticatedFetch('/api/modules/ia-responsable-unesco?mode=' + mode, { cache: 'no-store', signal: abort.signal })
        if (abort.signal.aborted) return
        if (!response.ok) {
          fail(response.status)
          setStatus(response.status === 401 ? 'Connectez-vous avec une adresse vérifiée.' : response.status === 403 ? 'L’accès au catalogue doit être validé avant d’ouvrir ce module.' : 'Le module est momentanément indisponible.')
          return
        }
        const scope = response.headers.get('x-etagia-storage-scope')
        if (!scope || !/^[0-9a-f-]{36}$/i.test(scope)) throw new Error('Session introuvable')
        setStatus('Téléchargement des activités et des médias…')
        const html = await response.text()
        if (abort.signal.aborted) return
        if (!html.startsWith('<!DOCTYPE html>')) throw new Error('Contenu indisponible')
        const storageKey = 'etagia-unesco-v5:' + scope + ':' + mode
        let saved = ''
        try { saved = window.localStorage.getItem(storageKey) || '' } catch {}
        if (saved.length > 700000) saved = ''
        const channel = crypto.randomUUID()
        setStatus('Ouverture du parcours…')
        setReady({ doc: buildUnescoFrame(html, innerKeys[mode], saved, channel), storageKey, channel, scope })
      } catch {
        if (!abort.signal.aborted) fail(503)
        if (!abort.signal.aborted) setStatus('Le module est momentanément indisponible.')
      } finally {
        window.clearTimeout(timeout)
      }
    })()
    return () => { window.clearTimeout(timeout); abort.abort() }
  }, [mode, attempt])

  useEffect(() => {
    if (!ready) return
    const auth = isSupabaseConfigured ? getSupabase().auth : null
    const { data } = auth?.onAuthStateChange((_event, session) => {
      if (session?.user.id !== ready.scope) {
        show(false)
        fail(401)
        setReady(null)
        setStatus('Reconnectez-vous pour ouvrir ce module.')
      }
    }) ?? { data: null }
    return () => data?.subscription.unsubscribe()
  }, [ready])

  useEffect(() => {
    if (!ready) return
    const receive = (event: MessageEvent) => {
      const x = event.data
      if (event.origin !== 'null' || !frame.current?.contentWindow || event.source !== frame.current.contentWindow ||
          x?.type !== 'etagia-unesco-progress' || x.channel !== ready.channel || typeof x.value !== 'string' || x.value.length > 700000) return
      try {
        if (!x.value) window.localStorage.removeItem(ready.storageKey)
        else window.localStorage.setItem(ready.storageKey, x.value)
      } catch {}
    }
    window.addEventListener('message', receive)
    return () => window.removeEventListener('message', receive)
  }, [ready])

  return <section id="unesco-entry" className="fixed inset-0 z-[10000] flex flex-col">
    <style>{`
      #unesco-entry{background:#faf6ed;color:#142e40;font-family:system-ui,sans-serif}
      #unesco-entry header{display:flex;align-items:center;justify-content:space-between;padding:8px 4vw;background:#102e40;color:white;border-bottom:3px solid #d99056}
      #unesco-entry header strong{font: bold 22px Georgia,serif;color:#ffdaaa}
      #unesco-entry a,#unesco-entry button{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:10px 18px;font:600 15px/1.4 system-ui;text-decoration:none;border:1px solid #546b75;color:#142e40;background:white;border-radius:8px;cursor:pointer}
      #unesco-entry header a{color:white;background:transparent;border-color:#94a9b5}
      #unesco-entry .primary{background:#a53c19;color:white;border-color:#a53c19}
      #unesco-entry :is(a,button):hover{background:#ffdfb5;color:#142e40;border-color:#bf6a38}
      #unesco-entry :focus-visible{outline:3px solid #ce6928;outline-offset:4px}
      #unesco-entry main{flex:1;display:grid;place-items:center;overflow:auto;padding:clamp(16px,5vw,70px);background:radial-gradient(ellipse at 90% 10%,#f7e3c9,transparent 58%)}
      #unesco-entry article{width:min(100%,870px);background:#fffefa;border:1px solid #e4d8c6;box-shadow:0 20px 55px #4e331411;border-radius:18px;padding:clamp(22px,5vw,64px);position:relative;overflow:hidden}
      #unesco-entry small{display:block;color:#903716;font:700 13px/1.6 system-ui;text-transform:uppercase;letter-spacing:.11em}
      #unesco-entry h1{font:600 clamp(30px,4.3vw,54px)/1.1 Georgia,serif;color:#102e40;letter-spacing:-.03em;margin:24px 0 14px;text-wrap:balance}
      #unesco-entry p{color:#405664;font:17px/1.55 system-ui;margin:0}
      #unesco-entry aside{margin:30px 0 22px;padding:20px;background:#faf3e6;border-radius:10px;color:#142e40;font:600 16px/1.5 system-ui}
      #unesco-entry progress{display:block;width:100%;height:10px;accent-color:#ab411d;margin-top:12px}
      #unesco-entry nav{display:flex;gap:12px;flex-wrap:wrap}
      @media(max-width:550px){#unesco-entry header strong{font-size:17px}#unesco-entry header a{font-size:13px;padding:8px}#unesco-entry nav>*{width:100%}}
    `}</style>
    <header>
      <Link href={back}>← Retour à l’espace {modeName}</Link>
      <strong>EtagIA<span className="hidden sm:inline"> Académie</span></strong>
    </header>
    {!visible && <main>
      <article>
        <small>Parcours {modeName} · Référentiel UNESCO</small>
        <h1>Initiation à l’utilisation responsable de l’IA</h1>
        <p>Apprenez à protéger les données, à vérifier les réponses de l’IA et à garder la maîtrise de vos décisions.</p>
        <aside role="status" aria-live="polite">
          {status}
          {!error && <p>Le parcours s’ouvrira automatiquement.</p>}
          {!error && <progress aria-label="Chargement du parcours" />}
        </aside>
        <nav aria-label="Accès au parcours">
          {error === 401 && <Link className="primary" href="/auth">Se connecter →</Link>}
          {error > 0 && error !== 401 && error !== 403 && <button className="primary" onClick={() => {
            fail(0)
            setStatus('Vérification de votre accès…')
            retry(n => n + 1)
          }}>Réessayer →</button>}
          <Link className={error === 403 ? 'primary' : ''} href="/catalogue-ia">{error === 403 ? 'Demander l’accès →' : 'Voir le catalogue →'}</Link>
        </nav>
      </article>
    </main>}
    {ready && <iframe ref={frame} srcDoc={ready.doc} onLoad={() => show(true)}
      className={visible ? 'min-h-0 w-full flex-1 border-0' : 'absolute invisible inset-0 w-full h-full border-0'}
      title={UNESCO_TITLE + ' · ' + modeName}
      sandbox="allow-scripts allow-downloads allow-modals allow-popups allow-popups-to-escape-sandbox" referrerPolicy="no-referrer" allow="fullscreen" />}
  </section>
}
