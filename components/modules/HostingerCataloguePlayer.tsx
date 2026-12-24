'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { authenticatedFetch } from '@/lib/supabase/authenticated-fetch'
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase/client'
import { buildHostingerCatalogueFrame, hostingerCatalogue, type HostingerCatalogueSlug } from '@/lib/hostinger-catalogue'

type Ready = { doc:string; storageKey:string; channel:string; scope:string }
export default function HostingerCataloguePlayer({slug}:{slug:HostingerCatalogueSlug}) {
  const router=useRouter()
  const course=hostingerCatalogue[slug]
  const [ready,setReady]=useState<Ready|null>(null)
  const [status,setStatus]=useState('Vérification de votre accès…')
  const [retry,setRetry]=useState(0)
  const [error,setError]=useState(0)
  const frame=useRef<HTMLIFrameElement>(null)
  useEffect(()=>{
    const abort=new AbortController()
    const timer=window.setTimeout(()=>{abort.abort();setError(504);setStatus('Chargement trop long. Vous pouvez réessayer.')},60000)
    void (async()=>{
      try {
        const response=await authenticatedFetch('/api/catalogue-hostinger/'+slug,{cache:'no-store',signal:abort.signal})
        if(abort.signal.aborted)return
        if(!response.ok){setError(response.status);setStatus(response.status===401?'Connectez-vous avec une adresse vérifiée.':response.status===403?'Accès catalogue requis.':'Formation momentanément indisponible.');return}
        const scope=response.headers.get('x-etagia-storage-scope')
        if(!scope || !/^[0-9a-f-]{36}$/i.test(scope))throw new Error()
        const doc=await response.text()
        if(abort.signal.aborted)return
        if(!/^<!doctype html>/i.test(doc))throw new Error()
        const storageKey='etagia-hostinger-catalogue:'+scope+':'+slug
        let saved='';try{saved=window.localStorage.getItem(storageKey)||''}catch{}
        if(saved.length>700000)saved=''
        const channel=crypto.randomUUID()
        setReady({doc:buildHostingerCatalogueFrame(doc,course.storageKey,saved,channel),storageKey,channel,scope})
      } catch {if(!abort.signal.aborted){setError(503);setStatus('Formation momentanément indisponible.')}} finally{window.clearTimeout(timer)}
    })()
    return()=>{abort.abort();window.clearTimeout(timer)}
  },[slug,course.storageKey,retry])
  useEffect(()=>{
    if(!ready || !isSupabaseConfigured)return
    const {data}=getSupabase().auth.onAuthStateChange((_event,session)=>{
      if(session?.user.id!==ready.scope){setReady(null);setError(401);setStatus('Reconnectez-vous pour ouvrir cette formation.')}
    })
    return()=>data.subscription.unsubscribe()
  },[ready])
  useEffect(()=>{
    if(!ready)return
    const receive=(event:MessageEvent)=>{
      const value=event.data
      if(event.origin!=='null'||event.source!==frame.current?.contentWindow||value?.channel!==ready.channel)return
      if(value.type==='etagia-hostinger-back'){router.push('/catalogue-ia');return}
      if(value.type==='etagia-hostinger-reload'){try{window.localStorage.removeItem(ready.storageKey)}catch{};setReady(null);setRetry(x=>x+1);return}
      if(value.type!=='etagia-hostinger-course-progress'||typeof value.value!=='string'||value.value.length>700000)return
      try{if(value.value)window.localStorage.setItem(ready.storageKey,value.value);else window.localStorage.removeItem(ready.storageKey)}catch{}
    }
    window.addEventListener('message',receive);return()=>window.removeEventListener('message',receive)
  },[ready,router])
  return <main className="fixed inset-0 z-[10000] flex flex-col bg-[#faf6ed] text-[#142e40]">
    <header className="flex flex-wrap items-center justify-between gap-2 bg-[#102e40] px-4 py-3 text-white"><Link className="rounded border p-2 text-white" href="/catalogue-ia">← Catalogue IA</Link><strong>EtagIA Académie</strong></header>
    {!ready?<section className="m-auto max-w-xl space-y-4 p-6"><h1 className="text-3xl font-semibold">{course.title}</h1><p role="status">{status}</p>{error===401?<Link href="/auth" className="underline">Se connecter</Link>:error===403?<Link href="/catalogue-ia" className="underline">Consulter mes droits</Link>:error>0?<button className="rounded border p-2" onClick={()=>{setError(0);setStatus('Vérification de votre accès…');setRetry(x=>x+1)}}>Réessayer</button>:<progress aria-label="Chargement de la formation" />}</section>:<iframe ref={frame} srcDoc={ready.doc} className="min-h-0 flex-1 w-full border-0" title={course.title} sandbox="allow-scripts allow-downloads allow-modals allow-forms allow-popups allow-popups-to-escape-sandbox" referrerPolicy="no-referrer" allow="fullscreen" />}
  </main>
}
