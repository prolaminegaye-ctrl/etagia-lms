'use client'

import dynamic from 'next/dynamic'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { MessageCircle, Minus } from 'lucide-react'
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase/client'
import { showSitoeOnPath } from '@/lib/ia/sitoe-widget'

const SitoeChat = dynamic(() => import('./SitoeChat'), { loading: () => <p role="status" className="p-4">Ouverture de Sitoë…</p> })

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
        className="pointer-events-auto w-[min(24rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-[#CDDCD3] bg-white text-[#182B35] shadow-xl"
      >
        <div className="flex max-h-[min(34rem,calc(100dvh-5.5rem))] flex-col">
          <header className="flex shrink-0 items-center justify-between gap-3 bg-[#163A35] px-4 py-2 text-white">
            <div>
              <h2 id="sitoe-widget-title" className="text-base font-semibold">Sitoë</h2>
              <p className="text-xs text-[#EFF8EF]">Assistante pédagogique IA · Pilote</p>
            </div>
            <button type="button" ref={closeButton} onClick={() => close(true)} aria-label="Replier Sitoë"
              className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white">
              <Minus size={20} aria-hidden />
            </button>
          </header>
          {started && <SitoeChat compact onNavigate={() => close(false)} />}
        </div>
      </section>
      <button ref={toggle} type="button" aria-expanded={open} aria-controls="sitoe-widget-panel"
        onClick={() => { if (open) close(false); else { setStarted(true); setOpen(true) } }}
        className="pointer-events-auto inline-flex min-h-11 items-center gap-2 rounded-full bg-[#145A53] px-4 py-2 text-sm font-semibold text-white shadow-lg hover:bg-[#163A35] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#145A53]">
        <MessageCircle size={18} aria-hidden /> Sitoë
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
