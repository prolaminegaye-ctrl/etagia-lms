'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import { gaChoice, publicLocation, publicReferrer } from '@/lib/ga4-public-policy'

const ID = process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID?.trim() ?? ''
const CONFIGURED = /^G-[A-Z0-9]{6,20}$/.test(ID)
const CHOICE = 'etagia-public-ga4-choice-v1'
const PREFIX = 'etagiapublic'
const DISABLE = `ga-disable-${ID}`
type Choice = 'accepted' | 'refused' | null
type Gtag = (...args: unknown[]) => void
type AnalyticsWindow = Window & { dataLayer?: IArguments[]; gtag?: Gtag; [key: `ga-disable-${string}`]: boolean | undefined }
const browser = () => window as AnalyticsWindow

function savedChoice(): Choice {
  try {
    const value = window.localStorage.getItem(CHOICE)
    return value === 'accepted' || value === 'refused' ? value : null
  } catch { return null }
}

function clearOwnedCookies() {
  for (const pair of document.cookie.split(';')) {
    const name = pair.trim().split('=')[0]
    if (/^etagiapublic_ga(?:_[A-Z0-9]+)?$/i.test(name)) {
      document.cookie = `${name}=; Max-Age=0; Path=/; Secure; SameSite=Lax`
    }
  }
}

function startGa(): Gtag {
  const w = browser()
  if (!w.gtag) {
    w.dataLayer = w.dataLayer ?? []
    w.gtag = function () { w.dataLayer?.push(arguments) }
    w.gtag('js', new Date())
    w.gtag('consent', 'default', {
      analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
    })
    w.gtag('config', ID, {
      send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
      cookie_prefix: PREFIX, cookie_domain: 'none', cookie_update: false, cookie_expires: 60 * 60 * 24 * 180,
    })
    const script = document.createElement('script')
    script.async = true
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ID)}`
    script.referrerPolicy = 'no-referrer'
    document.head.appendChild(script)
  }
  return w.gtag
}

export default function AudienceGa4Consent() {
  const pathname = usePathname()
  const query = useSearchParams()?.toString()
  const [choice, setChoice] = useState<Choice>(null)
  const [offer, setOffer] = useState(false)
  const [eligible, setEligible] = useState(false)
  const last = useRef<string | null>(null)

  useLayoutEffect(() => {
    if (!CONFIGURED) return
    const apply = () => {
      const current = savedChoice()
      const page = publicLocation(window.location.href, pathname)
      const allowed = gaChoice(CONFIGURED, current, page !== null)
      browser()[DISABLE] = !allowed
      setChoice(current)
      setEligible(page !== null)
      if (!allowed || !page) { last.current = null; return }
      if (last.current === page) return
      last.current = page
      startGa()('event', 'page_view', {
        send_to: ID, page_location: page,
        page_title: 'EtagIA Académie', page_referrer: publicReferrer(document.referrer),
      })
    }
    apply()
    window.addEventListener('storage', apply)
    window.addEventListener('popstate', apply)
    window.addEventListener('hashchange', apply)
    return () => {
      browser()[DISABLE] = true
      window.removeEventListener('storage', apply)
      window.removeEventListener('popstate', apply)
      window.removeEventListener('hashchange', apply)
    }
  }, [pathname, query, choice])

  function choose(value: Exclude<Choice, null>) {
    if (!CONFIGURED) return
    if (value === 'refused') {
      browser()[DISABLE] = true
      clearOwnedCookies()
    }
    try { window.localStorage.setItem(CHOICE, value) } catch { return }
    setOffer(false)
    setChoice(value)
    // Remove the already-loaded tag and its listeners on withdrawal.
    if (value === 'refused' && browser().gtag) window.location.reload()
  }

  if (!CONFIGURED || !eligible) return null
  if (choice && !offer) return (
    <button type="button" className="fixed bottom-4 left-4 z-40 rounded-md border bg-white px-3 py-2 text-sm text-slate-950 shadow" onClick={() => setOffer(true)}>
      Préférences de mesure d’audience
    </button>
  )
  return (
    <section aria-label="Préférences de mesure d’audience" className="fixed bottom-4 left-4 z-50 max-w-[calc(100vw-2rem)] space-y-3 rounded-lg border bg-white p-4 text-slate-950 shadow-lg sm:max-w-sm">
      <p className="font-semibold">Mesure d’audience facultative</p>
      <p className="text-sm">Avec ton accord, Google Analytics mesure les visites de certaines pages publiques et leur provenance, sans compte utilisateur ni publicité. Un cookie de mesure peut être conservé jusqu’à six mois. Tu peux modifier ton choix à tout moment. Refuser ne change rien à ton accès.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="rounded border px-3 py-2 text-sm font-medium" onClick={() => choose('accepted')}>Accepter</button>
        <button type="button" className="rounded border px-3 py-2 text-sm font-medium" onClick={() => choose('refused')}>Refuser</button>
      </div>
    </section>
  )
}
