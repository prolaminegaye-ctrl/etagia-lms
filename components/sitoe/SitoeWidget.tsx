'use client'

import dynamic from 'next/dynamic'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { MessageCircleHeart, Minus, Sparkles } from 'lucide-react'
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase/client'
import { showSitoeOnPath } from '@/lib/ia/sitoe-widget'

const SitoeChat = dynamic(() => import('./SitoeChat'), { loading: () => <p role="status" className="bg-[#FFFBF2] p-5 text-sm text-[#7F3905]">Ouverture de Sitoë…</p> })

function WidgetPanel() {
  const [open, setOpen] = useState(false)
  const [started, setStarted] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)

  useEffect(() => { if (open) closeButton.current?.focus({ preventScroll: true }) }, [open])

  function close(restoreFocus: boolean) {
    setOpen(false)
    if (restoreFocus) toggle.current?.focus({ preventScroll: true })
  }

  return (
    <div className="pointer-events-none fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] right-[max(0.75rem,env(safe-area-inset-right))] z-40 flex max-w-[calc(100vw-1.5rem)] flex-col items-end gap-2 sm:bottom-5 sm:right-5">
      <section
        id="sitoe-widget-panel"
        role="region"
        aria-labelledby="sitoe-widget-title"
        hidden={!open}
        onKeyDown={event => {
          if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(true) }
        }}
        className="pointer-events-auto w-[min(24rem,calc(100vw-1.5rem))] overflow-hidden rounded-[1.75rem] border border-[#EBD9B8] bg-[#FFFBF2] text-[#2A1F14] shadow-[0_30px_70px_-20px_rgba(90,45,10,0.5)]"
      >
        <div className="flex max-h-[min(34rem,calc(100dvh-5.5rem))] flex-col">
          <header className="relative flex shrink-0 items-center justify-between gap-3 overflow-hidden bg-gradient-to-br from-[#7F3905] via-[#9C4608] to-[#B45309] px-5 py-4 text-white">
            <div aria-hidden className="absolute -right-8 -top-10 size-32 rounded-full bg-white/10" />
            <div className="relative flex items-center gap-3">
              <span aria-hidden className="grid size-11 place-items-center rounded-full bg-white/20 ring-1 ring-white/40"><Sparkles size={20} /></span>
              <div>
                <h2 id="sitoe-widget-title" className="text-lg font-semibold leading-tight">Sitoë</h2>
                <p className="text-xs text-[#FDEBD0]">Guide de révision EtagIA</p>
              </div>
            </div>
            <button type="button" ref={closeButton} onClick={() => close(true)} aria-label="Replier Sitoë"
              className="relative grid size-11 shrink-0 place-items-center rounded-full hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white">
              <Minus size={20} aria-hidden />
            </button>
          </header>
          {started && <SitoeChat compact onNavigate={() => close(false)} />}
        </div>
      </section>
      <button ref={toggle} type="button" aria-expanded={open} aria-controls="sitoe-widget-panel"
        onClick={() => { if (open) close(false); else { setStarted(true); setOpen(true) } }}
        className="pointer-events-auto inline-flex min-h-12 items-center gap-2.5 rounded-full bg-gradient-to-br from-[#9C4608] to-[#B45309] py-2 pl-2.5 pr-5 text-sm font-semibold text-white shadow-[0_14px_30px_-10px_rgba(127,57,5,0.7)] transition hover:-translate-y-0.5 hover:from-[#7F3905] hover:to-[#9C4608] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9C4608]">
        <span aria-hidden className="grid size-8 place-items-center rounded-full bg-white/20"><MessageCircleHeart size={17} /></span> Sitoë
      </button>
    </div>
  )
}

function SitoeAuthenticatedWidget() {
  const [identity, setIdentity] = useState<string | null>(null)

  useEffect(() => {
    if (!isSupabaseConfigured) return
    const auth = getSupabase().auth
    let disposed = false
    let revision = 0
    const { data: subscription } = auth.onAuthStateChange((_event, session) => {
      const current = ++revision
      if (!session) { setIdentity(null); return }
      setIdentity(previous => previous === session.user.id && session.user.email_confirmed_at ? previous : null)
      window.setTimeout(async () => {
        if (disposed || current !== revision) return
        try {
          const { data, error } = await auth.getUser()
          if (!disposed && current === revision) setIdentity(!error && data.user?.email_confirmed_at ? data.user.id : null)
        } catch {
          if (!disposed && current === revision) setIdentity(null)
        }
      }, 0)
    })
    return () => { disposed = true; subscription.subscription.unsubscribe() }
  }, [])

  return identity ? <WidgetPanel key={identity} /> : null
}

export default function SitoeWidget() {
  return showSitoeOnPath(usePathname()) ? <SitoeAuthenticatedWidget /> : null
}
