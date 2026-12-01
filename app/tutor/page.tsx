'use client'
import { useEffect, useRef, useState } from 'react'
import { useSpeech } from '@/lib/ia/speech'

type Msg = { role: 'user' | 'assistant'; text: string }

const NIVEAUX = ['Primaire', 'Collège', 'Lycée', 'Université', 'Formation professionnelle']
const MATIERES = ['Mathématiques', 'Français', 'Sciences (SVT / Physique)', 'Histoire-Géographie', 'Économie & gestion', 'Informatique', 'Autre']

const SUGGESTIONS = [
  'Je ne comprends pas les fractions',
  'Aide-moi à préparer mon exposé sur l’eau potable',
  'Comment calculer un pourcentage de réduction au marché ?',
  'Pourquoi les saisons changent-elles ?',
]

const INTRO = "Bonjour ! Je suis ton Tuteur Socratique. Je ne vais pas te donner les réponses toutes faites : je vais te poser des questions pour que tu trouves toi-même, et c’est comme ça qu’on retient vraiment. Sur quoi veux-tu travailler aujourd’hui ?"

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
      if (!acc) throw new Error('Réponse vide — réessaie.')
    } catch (e) {
      setMsgs(m => m.filter((x, i) => !(i === m.length - 1 && x.role === 'assistant' && !x.text)))
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }

  const started = msgs.length > 0

  return (
    <div style={{ maxWidth: 860, margin: '0 auto', display: 'flex', flexDirection: 'column', minHeight: 'calc(100vh - 4rem)' }}>
      {/* En-tête */}
      <div style={{ borderRadius: 22, padding: '1.4rem 1.75rem', background: 'var(--grad-ia)', color: '#fff', position: 'relative', overflow: 'hidden', boxShadow: '0 8px 28px rgba(15,182,204,.25)' }}>
        <div style={{ position: 'absolute', top: -50, right: -30, width: 190, height: 190, borderRadius: '50%', background: 'rgba(255,255,255,.1)' }} />
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <div style={{ width: 48, height: 48, borderRadius: 14, background: 'rgba(255,255,255,.2)', border: '1.5px solid rgba(255,255,255,.35)', display: 'grid', placeItems: 'center', fontSize: 22 }}>✦</div>
          <div style={{ flex: 1, minWidth: 220 }}>
            <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: 2, textTransform: 'uppercase', opacity: .8 }}>Apprendre en questionnant</div>
            <h1 style={{ color: '#fff', fontSize: '1.45rem' }}>Tuteur Socratique</h1>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {['Pas à pas', 'Exemples d’Afrique', 'Indices progressifs'].map(t => (
              <span key={t} style={{ fontSize: 11, background: 'rgba(255,255,255,.2)', padding: '4px 10px', borderRadius: 99, fontWeight: 700, border: '1px solid rgba(255,255,255,.3)' }}>{t}</span>
            ))}
          </div>
        </div>
      </div>

      {/* Réglages */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', margin: '14px 0', alignItems: 'center' }}>
        <select value={niveau} onChange={e => setNiveau(e.target.value)} aria-label="Niveau" style={{ padding: '8px 12px', fontSize: 13, borderRadius: 999 }}>
          {NIVEAUX.map(n => <option key={n}>{n}</option>)}
        </select>
        <select value={matiere} onChange={e => setMatiere(e.target.value)} aria-label="Matière" style={{ padding: '8px 12px', fontSize: 13, borderRadius: 999 }}>
          {MATIERES.map(n => <option key={n}>{n}</option>)}
        </select>
        {started && (
          <button onClick={() => { speech.stop(); setMsgs([]); setError(null) }} style={{ marginLeft: 'auto', background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 999, padding: '8px 14px', fontSize: 12.5, fontWeight: 600, color: 'var(--ink-mut)', cursor: 'pointer' }}>↺ Nouvelle conversation</button>
        )}
      </div>

      {/* Conversation */}
      <div style={{ flex: 1, background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 20, padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto', minHeight: 320 }}>
        <Bubble role="assistant" text={INTRO} onSpeak={speech.supported ? () => (speech.speaking ? speech.stop() : speech.speak(INTRO)) : undefined} speaking={speech.speaking} />
        {!started && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
            {SUGGESTIONS.map(s => (
              <button key={s} onClick={() => send(s)} style={{ padding: '8px 14px', background: 'var(--turq-50)', border: '1px solid var(--turq-100)', borderRadius: 99, fontSize: 12.5, fontWeight: 600, color: 'var(--turq-900)', cursor: 'pointer' }}>{s}</button>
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

      {error && <div style={{ marginTop: 10, padding: '10px 14px', background: 'var(--orange-50)', border: '1px solid var(--orange-100)', color: 'var(--orange-700)', borderRadius: 12, fontSize: 13 }}>⚠️ {error}</div>}

      {/* Aides rapides + saisie */}
      <div style={{ marginTop: 12 }}>
        {started && !loading && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
            <button onClick={() => send('Je suis bloqué(e), donne-moi un petit indice.')} style={quick}>💡 J’ai besoin d’un indice</button>
            <button onClick={() => send('Peux-tu reformuler plus simplement, avec un exemple du quotidien ?')} style={quick}>🔁 Explique autrement</button>
            <button onClick={() => send('J’ai essayé, donne-moi la solution expliquée étape par étape.')} style={quick}>✅ Voir la solution</button>
          </div>
        )}
        <form onSubmit={e => { e.preventDefault(); send(input) }} style={{ display: 'flex', gap: 10 }}>
          <input value={input} onChange={e => setInput(e.target.value)} placeholder="Écris ta réponse ou ta question…" aria-label="Message" style={{ flex: 1, padding: '13px 18px', borderRadius: 999, fontSize: 14 }} />
          <button type="submit" disabled={!input.trim() || loading} aria-label="Envoyer" style={{
            width: 48, height: 48, borderRadius: '50%', border: 'none', cursor: 'pointer', fontSize: 18, flexShrink: 0,
            background: input.trim() && !loading ? 'var(--grad-ia)' : 'var(--surface-2)', color: input.trim() && !loading ? '#fff' : 'var(--ink-soft)',
          }}>→</button>
        </form>
        <p style={{ fontSize: 11, color: 'var(--ink-soft)', marginTop: 8, textAlign: 'center' }}>L’IA peut se tromper : vérifie les informations importantes avec ton enseignant ou tes cours.</p>
      </div>
    </div>
  )
}

const quick: React.CSSProperties = { padding: '7px 13px', background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 99, fontSize: 12.5, fontWeight: 600, color: 'var(--ink-mut)', cursor: 'pointer' }

function Bubble({ role, text, pending, onSpeak, speaking }: { role: 'user' | 'assistant'; text: string; pending?: boolean; onSpeak?: () => void; speaking?: boolean }) {
  const user = role === 'user'
  return (
    <div style={{ display: 'flex', justifyContent: user ? 'flex-end' : 'flex-start', gap: 10, alignItems: 'flex-end' }}>
      {!user && <div style={{ width: 30, height: 30, borderRadius: 10, background: 'var(--grad-ia)', color: '#fff', display: 'grid', placeItems: 'center', fontSize: 13, flexShrink: 0 }}>✦</div>}
      <div style={{
        maxWidth: '78%', padding: '11px 15px', fontSize: 14, lineHeight: 1.65, whiteSpace: 'pre-wrap',
        borderRadius: user ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
        background: user ? 'var(--turq)' : 'var(--gold-50)', color: user ? '#fff' : 'var(--ink)',
        border: user ? 'none' : '1px solid var(--line)',
      }}>
        {text || (pending ? '…' : '')}
        {onSpeak && (
          <div style={{ marginTop: 6 }}>
            <button onClick={onSpeak} style={{ border: '1px solid var(--line)', background: 'var(--surface)', borderRadius: 99, padding: '2px 10px', fontSize: 11.5, cursor: 'pointer', color: 'var(--ink-mut)' }}>{speaking ? '⏹ Stop' : '🔊 Écouter'}</button>
          </div>
        )}
      </div>
    </div>
  )
}
