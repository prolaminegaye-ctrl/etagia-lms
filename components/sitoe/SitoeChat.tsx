'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowUpRight } from 'lucide-react'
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
      <section ref={scrollBox} aria-label="Conversation avec Sitoë" className={compact ? "min-h-0 overflow-y-auto overscroll-contain p-4" : "mt-5 rounded-3xl border border-[#DFE4DA] bg-white p-4 sm:p-6"}>
          <div className="mb-5">
            <h2 className="text-lg font-semibold">Conseils de révision</h2>
            <p className="mt-1 text-sm text-[#465B54]">Choisissez une question. Les réponses guidées ne sont pas envoyées à une IA.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {suggestions.map(tip => (
                <button key={tip.question} type="button" disabled={pending} onClick={() => { setTurns(items => [...items.slice(-9), tip]); setError('') }}
                  className="rounded-xl border border-[#C7D8CB] bg-[#F3F8F1] px-3 py-2 text-left text-sm text-[#163A35] hover:bg-[#E6F0E7]">
                  {tip.question}
                </button>
              ))}
            </div>
          </div>
        <div role="log" aria-live="polite" className="space-y-4">
          {turns.map((turn, index) => (
            <article key={index} className="space-y-2 break-words">
              <p className="ml-auto w-fit max-w-[90%] whitespace-pre-wrap rounded-2xl bg-[#F5E9D1] px-4 py-3"><strong>Vous</strong><br />{turn.question}</p>
              <div className="max-w-[96%] rounded-2xl bg-[#F0F6EF] px-4 py-3">
                <strong>Sitoë</strong>
                <p className="mt-1 whitespace-pre-wrap">{turn.reply}</p>
                {turn.resources.length > 0 && (
                  <ul className="mt-3 flex flex-wrap gap-3">
                    {turn.resources.map(r => <li key={r.href}><Link className="inline-flex items-center gap-1 font-semibold text-[#145A53] underline underline-offset-4" href={r.href} onNavigate={onNavigate}>{r.title}<ArrowUpRight size={14} aria-hidden /></Link></li>)}
                  </ul>
                )}
              </div>
            </article>
          ))}
        </div>
        {pending && <p role="status" className="mt-4 text-sm">Sitoë prépare sa réponse…</p>}
        {error && <p role="alert" className="mt-4 text-sm text-[#8D332B]">{error}</p>}
        {adultAccess ? <form onSubmit={submit} className="mt-5">
          <label htmlFor="sitoe-message" className="block font-semibold">Votre question</label>
          <textarea ref={input} id="sitoe-message" rows={compact ? 2 : 3} maxLength={SITOE_MESSAGE_MAX}
            value={question} disabled={pending} onChange={event => setQuestion(event.target.value)} aria-describedby="sitoe-note"
            className="mt-2 w-full resize-y rounded-xl border border-[#9BB5A5] px-3 py-2 focus:outline-2 focus:outline-[#145A53]"
            placeholder="Exemple : comment réviser un chapitre en 30 minutes ?" />
          <p id="sitoe-note" className="mt-2 text-sm text-[#465B54]">
            Les messages sont traités par OpenAI. Ne partagez pas de données personnelles.
            EtagIA ne sauvegarde pas cette discussion.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="submit" disabled={!question.trim() || pending}
              className="rounded-xl bg-[#145A53] px-4 py-2.5 font-semibold text-white hover:bg-[#163A35] disabled:opacity-50">
              Envoyer
            </button>
            {(turns.length > 0 || pending) && (
              <button type="button" onClick={reset} className="rounded-xl border border-[#9BB5A5] px-4 py-2.5 font-semibold">
                Nouvelle discussion
              </button>
            )}
          </div>
        </form> : <div className="mt-4 space-y-3">
          <p className="text-sm text-[#465B54]">Le chat libre avec Sitoë est en test auprès d’adultes dont le compte a été vérifié.</p>
          {turns.length > 0 && <button type="button" onClick={reset} className="rounded-xl border border-[#9BB5A5] px-4 py-2 font-semibold">Recommencer</button>}
        </div>}
      </section>
  )
}
