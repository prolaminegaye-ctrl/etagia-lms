'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowUpRight, Compass } from 'lucide-react'
import { getSupabase } from '@/lib/supabase/client'
import { SITOE_HISTORY_MAX, SITOE_MESSAGE_MAX } from '@/lib/ia/sitoe-limits'

type Resource = { href: string; title: string }
type Turn = { question: string; reply: string; resources: Resource[] }

const suggestions = [
  'J’ai une semaine pour réviser. Comment m’organiser ?',
  'Que veut dire « justifiez votre réponse » dans une consigne ?',
  'Quel outil utiliser pour transformer mon cours en fiche ?',
]

export default function SitoePage() {
  const [turns, setTurns] = useState<Turn[]>([])
  const [question, setQuestion] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const active = useRef<AbortController | null>(null)
  const input = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    let identity: string | null | undefined
    const { data: subscription } = getSupabase().auth.onAuthStateChange((_event, session) => {
      const current = session?.user.id ?? null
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
    if (!value || active.current) return
    const controller = new AbortController()
    active.current = controller
    setPending(true)
    setError('')

    try {
      const { data, error: sessionError } = await getSupabase().auth.getSession()
      if (sessionError || !data.session) throw new Error('Reconnectez-vous à EtagIA pour continuer.')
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
    <div className="mx-auto max-w-3xl text-[#182B35]">
      <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-semibold text-[#145A53] hover:underline">
        <ArrowLeft size={16} aria-hidden /> Tableau de bord
      </Link>
      <header className="mt-4 rounded-3xl bg-[#163A35] p-6 text-white sm:p-8">
        <div className="flex items-center gap-3 text-sm font-medium text-[#EED7AB]">
          <Compass size={22} aria-hidden /> Espace apprenant · Pilote IA
        </div>
        <h1 className="mt-3 text-4xl font-semibold">Sitoë</h1>
        <p className="mt-3 max-w-xl leading-relaxed text-[#EFF8EF]">
          Comprenez une consigne, trouvez la bonne ressource ou préparez vos révisions.
          Pour vous entraîner à raisonner par vous-même, essayez{' '}
          <Link href="/tutor" className="font-semibold underline underline-offset-4">Kocc Barma</Link>.
        </p>
      </header>

      <section aria-label="Conversation avec Sitoë" className="mt-5 rounded-3xl border border-[#DFE4DA] bg-white p-4 sm:p-6">
        {turns.length === 0 && (
          <div className="mb-5">
            <h2 className="text-lg font-semibold">Par quoi commencer ?</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {suggestions.map(text => (
                <button key={text} type="button" disabled={pending} onClick={() => { setQuestion(text); input.current?.focus() }}
                  className="rounded-xl border border-[#C7D8CB] bg-[#F3F8F1] px-3 py-2 text-left text-sm text-[#163A35] hover:bg-[#E6F0E7]">
                  {text}
                </button>
              ))}
            </div>
          </div>
        )}
        <div role="log" aria-live="polite" className="space-y-4">
          {turns.map((turn, index) => (
            <article key={index} className="space-y-2 break-words">
              <p className="ml-auto w-fit max-w-[90%] whitespace-pre-wrap rounded-2xl bg-[#F5E9D1] px-4 py-3"><strong>Vous</strong><br />{turn.question}</p>
              <div className="max-w-[96%] rounded-2xl bg-[#F0F6EF] px-4 py-3">
                <strong>Sitoë</strong>
                <p className="mt-1 whitespace-pre-wrap">{turn.reply}</p>
                {turn.resources.length > 0 && (
                  <ul className="mt-3 flex flex-wrap gap-3">
                    {turn.resources.map(r => <li key={r.href}><Link className="inline-flex items-center gap-1 font-semibold text-[#145A53] underline underline-offset-4" href={r.href}>{r.title}<ArrowUpRight size={14} aria-hidden /></Link></li>)}
                  </ul>
                )}
              </div>
            </article>
          ))}
        </div>
        {pending && <p role="status" className="mt-4 text-sm">Sitoë prépare sa réponse…</p>}
        {error && <p role="alert" className="mt-4 text-sm text-[#8D332B]">{error}</p>}
        <form onSubmit={submit} className="mt-5">
          <label htmlFor="sitoe-message" className="block font-semibold">Votre question</label>
          <textarea ref={input} id="sitoe-message" rows={3} maxLength={SITOE_MESSAGE_MAX}
            value={question} disabled={pending} onChange={event => setQuestion(event.target.value)} aria-describedby="sitoe-note"
            className="mt-2 w-full resize-y rounded-xl border border-[#9BB5A5] px-3 py-2 focus:outline-2 focus:outline-[#145A53]"
            placeholder="Exemple : comment réviser un chapitre en 30 minutes ?" />
          <p id="sitoe-note" className="mt-2 text-sm text-[#465B54]">
            Vos messages sont traités par OpenAI pour générer la réponse. N’y indiquez ni données personnelles ni documents.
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
        </form>
      </section>
      <p className="mt-4 text-sm text-[#465B54]">Sitoë peut se tromper. Pour une consigne officielle ou une évaluation, vérifiez avec votre enseignant.</p>
    </div>
  )
}
