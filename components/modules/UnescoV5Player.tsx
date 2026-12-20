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
  const [status, setStatus] = useState('Chargement du parcours…')
  const frame = useRef<HTMLIFrameElement>(null)
  const modeName = mode === 'ens' ? 'Formateur' : 'Apprenant'
  const back = mode === 'ens' ? '/formateur' : '/dashboard'
  useEffect(() => {
    const abort = new AbortController()
    void (async () => {
      try {
        const response = await authenticatedFetch('/api/modules/ia-responsable-unesco?mode=' + mode, { cache: 'no-store', signal: abort.signal })
        if (!response.ok) {
          if (!abort.signal.aborted) setStatus(response.status === 401 ? 'Connectez-vous avec une adresse vérifiée.' : response.status === 403 ? 'L’accès au catalogue doit être validé avant d’ouvrir ce module.' : 'Le module est momentanément indisponible.')
          return
        }
        const scope = response.headers.get('x-etagia-storage-scope')
        if (!scope || !/^[0-9a-f-]{36}$/i.test(scope)) throw new Error('Session introuvable')
        const html = await response.text()
        if (abort.signal.aborted) return
        if (!html.startsWith('<!DOCTYPE html>')) throw new Error('Contenu indisponible')
        const storageKey = 'etagia-unesco-v5:' + scope + ':' + mode
        let saved = ''
        try { saved = window.localStorage.getItem(storageKey) || '' } catch {}
        if (saved.length > 700000) saved = ''
        const channel = crypto.randomUUID()
        setReady({ doc: buildUnescoFrame(html, innerKeys[mode], saved, channel), storageKey, channel, scope })
      } catch {
        if (!abort.signal.aborted) setStatus('Le module est momentanément indisponible.')
      }
    })()
    return () => abort.abort()
  }, [mode])

  useEffect(() => {
    if (!ready) return
    const auth = isSupabaseConfigured ? getSupabase().auth : null
    const { data } = auth?.onAuthStateChange((_event, session) => {
      if (session?.user.id !== ready.scope) {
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

  return <section className="fixed inset-0 z-[10000] flex flex-col bg-[#0F2237] text-[#FAF7F0]">
    <header className="flex items-center justify-between gap-3 border-b border-[#a58b5d] px-4 py-2 text-sm">
      <Link href={back} className="shrink-0 underline">Retour à l’espace {modeName}</Link>
      <span className="hidden text-right sm:block">{UNESCO_TITLE}</span>
    </header>
    {ready ? <iframe ref={frame} srcDoc={ready.doc} className="min-h-0 w-full flex-1 border-0" title={UNESCO_TITLE + ' · ' + modeName}
      sandbox="allow-scripts allow-downloads allow-modals allow-popups allow-popups-to-escape-sandbox" referrerPolicy="no-referrer" allow="fullscreen" /> :
      <main className="mx-auto w-full max-w-2xl p-6">
        <h1 className="text-2xl font-semibold">{UNESCO_TITLE}</h1>
        <p className="my-4" role="status">{status}</p>
        <div className="flex flex-wrap gap-4"><Link className="underline" href="/auth">Se connecter</Link><Link className="underline" href="/catalogue-ia">Catalogue et demande d’accès</Link></div>
      </main>}
  </section>
}
