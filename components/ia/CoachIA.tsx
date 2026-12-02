'use client'

import { authenticatedFetch } from '@/lib/supabase/authenticated-fetch'
import { plainGeneratedText } from '@/lib/ia/export'
// Coach IA vocal : explique un cours à voix haute, aide à préparer une
// présentation et donne des conseils pédagogiques. La voix est la synthèse
// vocale du navigateur (aucun micro requis, aucune donnée envoyée à un tiers).

import { useEffect, useRef, useState } from 'react'
import { useSpeech } from '@/lib/ia/speech'
import { award } from '@/lib/game/store'
import { Mic, Presentation, Lightbulb, Printer, Volume2, Square, RotateCcw, type LucideIcon } from 'lucide-react'
import { printHtml, textToHtml, escapeHtml } from '@/lib/ia/export'

type Role = 'formateur' | 'apprenant'
type Mode = 'explain' | 'present' | 'advice'
type Turn = { role: 'user' | 'assistant'; text: string; label?: string }

const MODES: Record<Role, { id: Mode; icon: LucideIcon; label: string; ask: string }[]> = {
  formateur: [
    { id: 'explain', icon: Mic, label: 'Expliquer le cours à voix haute', ask: 'Explique-moi ce cours comme je pourrais le présenter à mes élèves.' },
    { id: 'present', icon: Presentation, label: 'Préparer ma présentation',       ask: 'Aide-moi à préparer la présentation de ce cours : accroche, temps forts minutés, activités, synthèse.' },
    { id: 'advice',  icon: Lightbulb, label: 'Conseils pédagogiques',          ask: 'Donne-moi des conseils pédagogiques pour enseigner ce cours : erreurs fréquentes, différenciation, gestion de classe, évaluation.' },
  ],
  apprenant: [
    { id: 'explain', icon: Mic, label: 'Explique-moi ce cours',          ask: 'Explique-moi ce cours simplement, avec un exemple de la vie quotidienne.' },
    { id: 'present', icon: Presentation, label: 'Préparer un exposé',             ask: 'Aide-moi à préparer un exposé oral sur ce cours : plan, accroche, conseils de prise de parole.' },
    { id: 'advice',  icon: Lightbulb, label: 'Méthode pour réussir',           ask: 'Donne-moi des conseils de méthode pour réussir ce cours : planning de révision et mémorisation.' },
  ],
}

export default function CoachIA({ role, courseTitle, context }: { role: Role; courseTitle: string; context: string }) {
  const [turns, setTurns] = useState<Turn[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [input, setInput] = useState('')
  const [autoSpeak, setAutoSpeak] = useState(true)
  const speech = useSpeech()
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }) }, [turns, loading])
  useEffect(() => () => speech.stop(), []) // eslint-disable-line react-hooks/exhaustive-deps

  async function ask(mode: Mode | null, text: string, label?: string) {
    const q = text.trim()
    if (!q || loading) return
    speech.stop()
    const history: Turn[] = [...turns, { role: 'user', text: q, label }]
    setTurns([...history, { role: 'assistant', text: '' }])
    setLoading(true); setError(null); setInput('')

    try {
      const res = await authenticatedFetch('/api/ai-tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: role === 'formateur' ? 'coach-formateur' : 'coach-apprenant',
          context: `Cours : « ${courseTitle} ».\n${context}`.slice(0, 6000),
          messages: history.map((t, i) => ({
            role: t.role,
            content: i === history.length - 1 && mode ? `[Mode : ${mode}] ${t.text}` : t.text,
          })),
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
            if (t) { acc += t; setTurns(h => [...h.slice(0, -1), { role: 'assistant', text: acc }]) }
          } catch { /* ligne partielle */ }
        }
      }
      if (!acc) throw new Error('Réponse vide — réessayez.')
      if (role === 'apprenant') award('coach_session')
      if (autoSpeak && speech.supported) speech.speak(acc)
    } catch (e) {
      setTurns(h => h.filter((x, i) => !(i === h.length - 1 && x.role === 'assistant' && !x.text)))
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }

  const lastAnswer = [...turns].reverse().find(t => t.role === 'assistant' && t.text)?.text

  function exportAll() {
    const body = turns.filter(t => t.text).map(t => t.role === 'user'
      ? `<div class="box"><b>${escapeHtml(t.label ?? 'Question')}</b>${t.label ? '' : `<p>${escapeHtml(t.text)}</p>`}</div>`
      : `<div>${textToHtml(t.text)}</div>`).join('')
    printHtml(`Coach IA : ${courseTitle}`, body)
  }

  return (
    <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 16, overflow: 'hidden' }}>
      <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--line)', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 180 }}>
          <div style={{ fontSize: 13, color: 'var(--ink-soft)' }}>Coach IA avec voix</div>
          <div style={{ fontFamily: 'var(--serif)', fontSize: 20, fontWeight: 500, lineHeight: 1.2, color: 'var(--ink)' }}>{courseTitle}</div>
        </div>
        {speech.speaking && <span style={{ fontSize: 13, color: 'var(--orange-700)', display: 'inline-flex', alignItems: 'center', gap: 8 }}><Volume2 size={16} strokeWidth={1.5} /> Lecture en cours</span>}
      </div>

      <div style={{ padding: 20 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
          {MODES[role].map(m => (
            <button key={m.id} disabled={loading} onClick={() => ask(m.id, m.ask, m.label)} style={{
              padding: '8px 12px', borderRadius: 8, border: '1px solid var(--line)', background: 'var(--surface)', color: 'var(--ink)',
              fontWeight: 500, fontSize: 14, cursor: loading ? 'wait' : 'pointer', display: 'inline-flex', alignItems: 'center', gap: 8,
            }}><m.icon size={16} strokeWidth={1.5} aria-hidden /> {m.label}</button>
          ))}
        </div>

        {speech.supported && (
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12, fontSize: 13, color: 'var(--ink-mut)' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <input type="checkbox" checked={autoSpeak} onChange={e => setAutoSpeak(e.target.checked)} /> Lecture automatique
            </label>
            {speech.voices.length > 1 && (
              <select value={speech.voiceURI} onChange={e => speech.setVoiceURI(e.target.value)} aria-label="Voix" style={{ padding: '4px 8px', fontSize: 12, borderRadius: 8, maxWidth: 200 }}>
                {speech.voices.map(v => <option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>)}
              </select>
            )}
            <label style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              Vitesse
              <input type="range" min={0.7} max={1.3} step={0.05} value={speech.rate} onChange={e => speech.setRate(Number(e.target.value))} style={{ width: 90, padding: 0 }} />
            </label>
          </div>
        )}
        {!speech.supported && (
          <div style={{ fontSize: 12, color: 'var(--orange-700)', background: 'var(--orange-50)', borderRadius: 10, padding: '8px 12px', marginBottom: 12 }}>
            La lecture vocale n’est pas disponible sur ce navigateur. Le coach répond par écrit.
          </div>
        )}

        {turns.length > 0 && (
          <div style={{ display: 'grid', gap: 10, maxHeight: 380, overflowY: 'auto', marginBottom: 12, paddingRight: 4 }}>
            {turns.map((t, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: t.role === 'user' ? 'flex-end' : 'flex-start' }}>
                <div style={{
                  maxWidth: '88%', padding: '12px 16px', fontSize: 15, lineHeight: 1.6, whiteSpace: 'pre-wrap',
                  borderRadius: 12,
                  background: t.role === 'user' ? '#D4A24C' : 'var(--surface-2)', color: t.role === 'user' ? '#0F2237' : 'var(--ink)',
                }}>{t.role === 'user' ? (t.label ?? t.text) : (plainGeneratedText(t.text) || (loading ? '…' : ''))}</div>
              </div>
            ))}
            <div ref={endRef} />
          </div>
        )}

        {error && <div style={{ marginBottom: 10, padding: '8px 12px', background: 'var(--orange-50)', border: '1px solid var(--orange-100)', color: 'var(--orange-700)', borderRadius: 10, fontSize: 12.5 }}>{error}</div>}

        {lastAnswer && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
            {speech.supported && (speech.speaking
              ? <button style={ghost} onClick={speech.stop}><Square size={14} strokeWidth={1.5} /> Arrêter la voix</button>
              : <button style={ghost} onClick={() => speech.speak(lastAnswer)}><Volume2 size={14} strokeWidth={1.5} /> Réécouter</button>)}
            <button style={ghost} onClick={exportAll}><Printer size={14} strokeWidth={1.5} /> Imprimer / PDF</button>
            <button style={ghost} onClick={() => { speech.stop(); setTurns([]) }}><RotateCcw size={14} strokeWidth={1.5} /> Effacer</button>
          </div>
        )}

        <form onSubmit={e => { e.preventDefault(); ask(null, input) }} style={{ display: 'flex', gap: 8 }}>
          <input value={input} onChange={e => setInput(e.target.value)} placeholder="Posez une question au coach…" aria-label="Question au coach" style={{ flex: 1, padding: '10px 16px', borderRadius: 10, fontSize: 15 }} />
          <button type="submit" disabled={!input.trim() || loading} style={{
            background: '#D4A24C', color: '#0F2237', border: 'none', borderRadius: 10, padding: '0 20px', fontWeight: 600, fontSize: 14, cursor: 'pointer', opacity: !input.trim() || loading ? .6 : 1,
          }}>Envoyer</button>
        </form>
      </div>
    </div>
  )
}

const ghost: React.CSSProperties = { background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 8, padding: '8px 12px', fontWeight: 500, fontSize: 13, color: 'var(--ink-mut)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 8 }
