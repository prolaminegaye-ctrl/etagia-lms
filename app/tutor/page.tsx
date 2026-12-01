'use client'
import { useEffect, useRef, useState } from 'react'
import { useSpeech } from '@/lib/ia/speech'
import { ArrowUp, Volume2, Square } from 'lucide-react'
import { award } from '@/lib/game/store'

type Msg = { role: 'user' | 'assistant'; text: string }

const NIVEAUX = ['Primaire', 'Collège', 'Lycée', 'Université', 'Formation professionnelle']
const MATIERES = ['Mathématiques', 'Français', 'Sciences (SVT / Physique)', 'Histoire-Géographie', 'Économie & gestion', 'Informatique', 'Autre']

const SUGGESTIONS = [
  'Je ne comprends pas les fractions',
  'Aide-moi à préparer mon exposé sur l’eau potable',
  'Comment calculer un pourcentage de réduction au marché ?',
  'Pourquoi les saisons changent-elles ?',
]

const INTRO = "Bonjour, je suis ton tuteur socratique. Je ne donne pas les réponses toutes faites : je te pose des questions pour que tu les trouves toi-même. Sur quoi veux-tu travailler ?"

export default function TutorPage() {
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [niveau, setNiveau] = useState(NIVEAUX[2])
  const [matiere, setMatiere] = useState(MATIERES[0])
  const [error, setError] = useState<string | null>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const speech = useSpeech()

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs, loading])

  async function send(text: string) {
    const q = text.trim()
    if (!q || loading) return
    const next: Msg[] = [...msgs, { role: 'user', text: q }]
    setMsgs([...next, { role: 'assistant', text: '' }])
    setInput(''); setLoading(true); setError(null)

    try {
      const res = await fetch('/api/ai-tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'socratic',
          context: `Niveau de l'apprenant : ${niveau}. Matière : ${matiere}.`,
          messages: next.map(m => ({ role: m.role, content: m.text })),
        }),
      })
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data?.error || `Erreur ${res.status}`)
      }
      const reader = res.body.getReader()
      const dec = new TextDecoder()
      let buf = ''
      let acc = ''
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        buf += dec.decode(value, { stream: true })
        const lines = buf.split('\n')
        buf = lines.pop() ?? ''
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const d = line.slice(6).trim()
          if (!d || d === '[DONE]') continue
          try {
            const t = JSON.parse(d)?.delta?.text
            if (t) {
              acc += t
              setMsgs(m => [...m.slice(0, -1), { role: 'assistant', text: acc }])
            }
          } catch { /* ligne partielle */ }
        }
      }
      if (!acc) throw new Error('Réponse vide, réessaie.')
      award('tutor_exchange')
    } catch (e) {
      setMsgs(m => m.filter((x, i) => !(i === m.length - 1 && x.role === 'assistant' && !x.text)))
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }

  const started = msgs.length > 0

  return (
    <div style={{ maxWidth: 820, margin: '0 auto', display: 'flex', flexDirection: 'column', minHeight: 'calc(100vh - 4rem)' }}>
      {/* En-tête */}
      <header style={{ marginBottom: 8 }}>
        <h1 style={{ fontSize: 32, fontWeight: 500 }}>Tuteur socratique</h1>
        <p style={{ marginTop: 8, fontSize: 16, lineHeight: 1.6, color: 'var(--ink-mut)', maxWidth: 620 }}>
          Il pose une question à la fois, donne des indices si vous bloquez et s’appuie sur des exemples d’Afrique francophone.
        </p>
      </header>

      {/* Réglages */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', margin: '14px 0', alignItems: 'center' }}>
        <select value={niveau} onChange={e => setNiveau(e.target.value)} aria-label="Niveau" style={{ padding: '8px 12px', fontSize: 13, borderRadius: 8 }}>
          {NIVEAUX.map(n => <option key={n}>{n}</option>)}
        </select>
        <select value={matiere} onChange={e => setMatiere(e.target.value)} aria-label="Matière" style={{ padding: '8px 12px', fontSize: 14, borderRadius: 8 }}>
          {MATIERES.map(n => <option key={n}>{n}</option>)}
        </select>
        {started && (
          <button onClick={() => { speech.stop(); setMsgs([]); setError(null) }} style={{ marginLeft: 'auto', background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 8, padding: '8px 12px', fontSize: 14, fontWeight: 400, color: 'var(--ink-mut)', cursor: 'pointer' }}>Nouvelle conversation</button>
        )}
      </div>

      {/* Conversation */}
      <div style={{ flex: 1, background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto', minHeight: 320 }}>
        <Bubble role="assistant" text={INTRO} onSpeak={speech.supported ? () => (speech.speaking ? speech.stop() : speech.speak(INTRO)) : undefined} speaking={speech.speaking} />
        {!started && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
            {SUGGESTIONS.map(s => (
              <button key={s} onClick={() => send(s)} style={{ padding: '8px 14px', background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 8, fontSize: 14, fontWeight: 400, color: 'var(--ink)', cursor: 'pointer' }}>{s}</button>
            ))}
          </div>
        )}
        {msgs.map((m, i) => (
          <Bubble key={i} role={m.role} text={m.text} pending={loading && i === msgs.length - 1 && m.role === 'assistant'}
            onSpeak={m.role === 'assistant' && speech.supported && m.text ? () => (speech.speaking ? speech.stop() : speech.speak(m.text)) : undefined}
            speaking={speech.speaking} />
        ))}
        <div ref={endRef} />
      </div>

      {error && <div style={{ marginTop: 10, padding: '10px 14px', background: 'var(--orange-50)', border: '1px solid var(--orange-100)', color: 'var(--orange-700)', borderRadius: 12, fontSize: 13 }}>{error}</div>}

      {/* Aides rapides + saisie */}
      <div style={{ marginTop: 12 }}>
        {started && !loading && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
            <button onClick={() => send('Je suis bloqué(e), donne-moi un petit indice.')} style={quick}>Un indice</button>
            <button onClick={() => send('Peux-tu reformuler plus simplement, avec un exemple du quotidien ?')} style={quick}>Expliquer autrement</button>
            <button onClick={() => send('J’ai essayé, donne-moi la solution expliquée étape par étape.')} style={quick}>Voir la solution</button>
          </div>
        )}
        <form onSubmit={e => { e.preventDefault(); send(input) }} style={{ display: 'flex', gap: 10 }}>
          <input value={input} onChange={e => setInput(e.target.value)} placeholder="Écris ta réponse ou ta question…" aria-label="Message" style={{ flex: 1, padding: '12px 16px', borderRadius: 10, fontSize: 15 }} />
          <button type="submit" disabled={!input.trim() || loading} aria-label="Envoyer" style={{
            width: 48, height: 48, borderRadius: 24, border: 'none', cursor: 'pointer', flexShrink: 0, display: 'grid', placeItems: 'center',
            background: input.trim() && !loading ? '#D4A24C' : 'var(--surface-2)', color: input.trim() && !loading ? '#0F2237' : 'var(--ink-soft)',
          }}><ArrowUp size={18} strokeWidth={1.5} /></button>
        </form>
        <p style={{ fontSize: 12, color: 'var(--ink-soft)', marginTop: 8, textAlign: 'center' }}>L’IA peut se tromper. Vérifie les informations importantes avec ton enseignant ou dans tes cours.</p>
      </div>
    </div>
  )
}

const quick: React.CSSProperties = { padding: '8px 12px', background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 8, fontSize: 14, fontWeight: 400, color: 'var(--ink-mut)', cursor: 'pointer' }

function Bubble({ role, text, pending, onSpeak, speaking }: { role: 'user' | 'assistant'; text: string; pending?: boolean; onSpeak?: () => void; speaking?: boolean }) {
  const user = role === 'user'
  return (
    <div style={{ display: 'flex', justifyContent: user ? 'flex-end' : 'flex-start', gap: 10, alignItems: 'flex-end' }}>
      
      <div style={{
        maxWidth: '78%', padding: '12px 16px', fontSize: 15, lineHeight: 1.6, whiteSpace: 'pre-wrap',
        borderRadius: 12,
        background: user ? '#D4A24C' : 'var(--surface-2)', color: user ? '#0F2237' : 'var(--ink)',
        border: 'none',
      }}>
        {text || (pending ? '…' : '')}
        {onSpeak && (
          <div style={{ marginTop: 6 }}>
            <button onClick={onSpeak} style={{ border: '1px solid var(--line)', background: 'var(--surface)', borderRadius: 8, padding: '4px 8px', fontSize: 12, cursor: 'pointer', color: 'var(--ink-mut)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>{speaking ? <><Square size={12} strokeWidth={1.5} /> Arrêter</> : <><Volume2 size={12} strokeWidth={1.5} /> Écouter</>}</button>
          </div>
        )}
      </div>
    </div>
  )
}
