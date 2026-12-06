'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowUpRight, CalendarDays, ChevronRight, FileText, Lightbulb, PencilRuler, Send, Sparkles, type LucideIcon } from 'lucide-react'
import { getSupabase } from '@/lib/supabase/client'
import { hasSitoeAdultAccess } from '@/lib/ia/sitoe-access'
import { SITOE_HISTORY_MAX, SITOE_MESSAGE_MAX } from '@/lib/ia/sitoe-limits'

type Resource = { href: string; title: string }
type Turn = { question: string; reply: string; resources: Resource[] }

const suggestions: Turn[] = [
  {
    question: 'Organiser une semaine de révision',
    reply: '1. Listez les chapitres et repérez ceux qui vous posent le plus de difficultés.\n2. Travaillez un chapitre à la fois, par séances courtes suivies d’un exercice sans regarder le cours.\n3. En fin de semaine, refaites les exercices qui vous ont posé problème et gardez le dernier jour pour une révision légère.',
    resources: [{ title: 'Mes cours', href: '/cours' }],
  },
  {
    question: 'Comprendre « justifiez votre réponse »',
    reply: 'Donnez votre réponse, puis expliquez pourquoi : montrez le calcul, citez un élément du document ou indiquez la règle que vous avez utilisée. Relisez votre justification : une personne qui ne connaît pas la réponse doit pouvoir suivre votre raisonnement.',
    resources: [{ title: 'S’entraîner avec Kocc Barma', href: '/tutor' }],
  },
  {
    question: 'Transformer un cours en fiche',
    reply: 'Commencez par noter les trois idées à retenir. Pour chacune, ajoutez une définition et un exemple. Le Studio d’étude peut préparer un brouillon que vous relirez en le comparant à votre cours.',
    resources: [{ title: 'Studio d’étude', href: '/apprenant/studio' }],
  },
  {
    question: 'Trouver des exercices gratuits',
    reply: 'Choisissez une matière et un chapitre, puis essayez un exercice sans consulter la correction. Notez le point à revoir avant de recommencer.',
    resources: [{ title: 'Khan Academy', href: '/apprenant/khan-academy' }],
  },
]

const suggestionIcons: LucideIcon[] = [CalendarDays, Lightbulb, FileText, PencilRuler]

export default function SitoeChat({ compact = false, onNavigate }: { compact?: boolean; onNavigate?: () => void }) {
  const [adultAccess, setAdultAccess] = useState(false)
  const [turns, setTurns] = useState<Turn[]>([])
  const [question, setQuestion] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const active = useRef<AbortController | null>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const scrollBox = useRef<HTMLElement>(null)
  useEffect(() => {
    if (compact && turns.length && scrollBox.current) scrollBox.current.scrollTop = scrollBox.current.scrollHeight
  }, [compact, turns.length])

  useEffect(() => {
    let identity: string | null | undefined
    const { data: subscription } = getSupabase().auth.onAuthStateChange((_event, session) => {
      const current = session?.user.id ?? null
      setAdultAccess(Boolean(session?.user.email_confirmed_at && hasSitoeAdultAccess(session.user.app_metadata)))
      if (identity !== undefined && current !== identity) {
        active.current?.abort()
        active.current = null
        setTurns([])
        setQuestion('')
        setError('')
        setPending(false)
      }
      identity = current
    })
    return () => {
      subscription.subscription.unsubscribe()
      active.current?.abort()
      active.current = null
    }
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = question.trim()
    if (!adultAccess || !value || active.current) return
    const controller = new AbortController()
    active.current = controller
    setPending(true)
    setError('')

    try {
      const { data, error: sessionError } = await getSupabase().auth.getSession()
      if (sessionError || !data.session) throw new Error('Reconnectez-vous à EtagIA pour continuer.')
      if (!hasSitoeAdultAccess(data.session.user.app_metadata)) throw new Error('Le chat libre est réservé au pilote adulte.')
      const response = await fetch('/api/sitoe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + data.session.access_token },
        body: JSON.stringify({
          question: value,
          history: turns.slice(-SITOE_HISTORY_MAX).map(({ question, reply }) => ({ question, reply })),
        }),
        cache: 'no-store',
        signal: controller.signal,
      })
      const result = await response.json()
      if (!response.ok) throw new Error(typeof result.error === 'string' ? result.error : 'Sitoë n’a pas pu répondre.')
      if (controller.signal.aborted) return
      setTurns(items => [...items, { question: value, reply: result.reply, resources: result.resources }])
      setQuestion('')
    } catch (reason) {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'La demande a échoué. Réessayez.')
    } finally {
      if (active.current === controller) {
        active.current = null
        setPending(false)
      }
    }
  }

  function reset() {
    active.current?.abort()
    active.current = null
    setTurns([])
    setQuestion('')
    setError('')
    setPending(false)
    input.current?.focus()
  }

  return (
      <section ref={scrollBox} aria-label="Conversation avec Sitoë" className={compact ? "min-h-0 overflow-y-auto overscroll-contain bg-[#FFFBF2] p-5" : "mt-5 rounded-3xl border border-[#EBD9B8] bg-[#FFFBF2] p-5 sm:p-7"}>
          <div className="mb-6">
            <div className="flex items-start gap-3">
              <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#9C4608] to-[#C2610C] text-white shadow-md"><Sparkles size={18} /></span>
              <div className="rounded-2xl rounded-tl-md bg-white px-4 py-3 shadow-sm ring-1 ring-[#EBDDC3]">
                <h2 className="text-base font-semibold text-[#2A1F14]">Bonjour, je suis Sitoë</h2>
                <p className="mt-1 text-sm leading-relaxed text-[#5B4630]">Votre guide pour mieux réviser. Choisissez une question pour commencer : ces réponses guidées ne sont pas envoyées à une IA.</p>
              </div>
            </div>
            <ul className="mt-4 space-y-2">
              {suggestions.map((tip, index) => {
                const Icon = suggestionIcons[index % suggestionIcons.length]
                return (
                  <li key={tip.question}>
                    <button type="button" disabled={pending} onClick={() => { setTurns(items => [...items.slice(-9), tip]); setError('') }}
                      className="group flex w-full items-center gap-3 rounded-2xl border border-[#EBDDC3] bg-white px-3.5 py-3 text-left text-sm font-medium text-[#2A1F14] shadow-sm transition hover:-translate-y-px hover:border-[#D9A15E] hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9C4608] disabled:opacity-60">
                      <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#FBEBCB] text-[#9C4608] transition group-hover:bg-[#9C4608] group-hover:text-white"><Icon size={17} /></span>
                      <span className="flex-1 leading-snug">{tip.question}</span>
                      <ChevronRight size={16} aria-hidden className="shrink-0 text-[#B98A55] transition group-hover:translate-x-0.5 group-hover:text-[#9C4608]" />
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        <div role="log" aria-live="polite" className="space-y-5">
          {turns.map((turn, index) => (
            <article key={index} className="space-y-3 break-words">
              <p className="ml-auto w-fit max-w-[88%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-[#9C4608] px-4 py-3 text-sm leading-relaxed text-white shadow-sm">{turn.question}</p>
              <div className="flex items-start gap-3">
                <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#9C4608] to-[#C2610C] text-white"><Sparkles size={14} /></span>
                <div className="max-w-[92%] rounded-2xl rounded-tl-md bg-white px-4 py-3 text-sm leading-relaxed text-[#2A1F14] shadow-sm ring-1 ring-[#EBDDC3]">
                  <strong className="text-[#7F3905]">Sitoë</strong>
                  <p className="mt-1 whitespace-pre-wrap">{turn.reply}</p>
                  {turn.resources.length > 0 && (
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {turn.resources.map(r => <li key={r.href}><Link className="inline-flex items-center gap-1 rounded-full bg-[#FBEBCB] px-3 py-1.5 text-xs font-semibold text-[#7F3905] no-underline hover:bg-[#F6D9A8] hover:no-underline" href={r.href} onNavigate={onNavigate}>{r.title}<ArrowUpRight size={13} aria-hidden /></Link></li>)}
                    </ul>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
        {pending && <p role="status" className="mt-4 text-sm text-[#7F3905]">Sitoë prépare sa réponse…</p>}
        {error && <p role="alert" className="mt-4 rounded-xl bg-[#FBE9E5] px-3 py-2 text-sm text-[#8D332B]">{error}</p>}
        {adultAccess ? <form onSubmit={submit} className="mt-6">
          <label htmlFor="sitoe-message" className="block text-sm font-semibold text-[#2A1F14]">Votre question</label>
          <div className="mt-2 flex items-end gap-2 rounded-2xl border border-[#E0CBA6] bg-white p-2 shadow-sm focus-within:border-[#9C4608] focus-within:ring-2 focus-within:ring-[#9C4608]/20">
            <textarea ref={input} id="sitoe-message" rows={compact ? 2 : 3} maxLength={SITOE_MESSAGE_MAX}
              value={question} disabled={pending} onChange={event => setQuestion(event.target.value)} aria-describedby="sitoe-note"
              className="min-h-11 w-full resize-none bg-transparent px-2 py-1.5 text-sm text-[#2A1F14] placeholder:text-[#9A8468] focus:outline-none"
              placeholder="Exemple : comment réviser un chapitre en 30 minutes ?" />
            <button type="submit" disabled={!question.trim() || pending} aria-label="Envoyer"
              className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#9C4608] text-white transition hover:bg-[#7F3905] disabled:opacity-40">
              <Send size={18} aria-hidden />
            </button>
          </div>
          <p id="sitoe-note" className="mt-2 text-xs leading-relaxed text-[#6B5640]">
            Les messages sont traités par OpenAI. Ne partagez pas de données personnelles.
            EtagIA ne sauvegarde pas cette discussion.
          </p>
          {(turns.length > 0 || pending) && (
            <button type="button" onClick={reset} className="mt-3 rounded-full border border-[#E0CBA6] bg-white px-4 py-2 text-sm font-semibold text-[#7F3905] hover:bg-[#FBEBCB]">
              Nouvelle discussion
            </button>
          )}
        </form> : <div className="mt-5 space-y-3">
          <p className="rounded-xl bg-[#F7EBD2]/70 px-3 py-2.5 text-xs leading-relaxed text-[#5B4630]">Le chat libre avec Sitoë est en test auprès d’adultes dont le compte a été vérifié.</p>
          {turns.length > 0 && <button type="button" onClick={reset} className="rounded-full border border-[#E0CBA6] bg-white px-4 py-2 text-sm font-semibold text-[#7F3905] hover:bg-[#FBEBCB]">Recommencer</button>}
        </div>}
      </section>
  )
}
