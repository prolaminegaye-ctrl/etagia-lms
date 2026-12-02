'use client'

import { RevisionDocument } from '@/components/ia/RevisionDocument'
import { authenticatedFetch } from '@/lib/supabase/authenticated-fetch'
import { plainGeneratedText } from '@/lib/ia/export'
import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import {
  ArrowUp, Volume2, VolumeX, Square, Lightbulb, RefreshCw, CheckCircle2, Flame, Zap, Sigma, BookText, FlaskConical, Globe2,
  Landmark, Laptop, Compass, Trophy, PenLine, Presentation, Target, Sparkles, type LucideIcon,
} from 'lucide-react'
import { useKoccSpeech, type KoccLanguage } from '@/lib/ia/kocc-speech'
import { award, useGame, progress, fresh } from '@/lib/game/store'
import { confetti, reduced } from '@/components/game/fx'

type Msg = { role: 'user' | 'assistant'; text: string; language?: KoccLanguage }

const NIVEAUX = ['Primaire', 'Collège', 'Lycée', 'Université', 'Formation pro']
const MATIERES: { label: string; icon: LucideIcon; from: string; to: string }[] = [
  { label: 'Mathématiques', icon: Sigma, from: '#2F6DB5', to: '#4F8FD6' },
  { label: 'Français', icon: BookText, from: '#C65D47', to: '#E5806A' },
  { label: 'Sciences', icon: FlaskConical, from: '#17806F', to: '#2DB5A0' },
  { label: 'Histoire-Géo', icon: Globe2, from: '#B07F2A', to: '#E0B25E' },
  { label: 'Économie', icon: Landmark, from: '#5E4B8B', to: '#8670BF' },
  { label: 'Informatique', icon: Laptop, from: '#1C7C9A', to: '#3FB0D0' },
]

const MISSIONS: { id: string; icon: LucideIcon; title: string; desc: string; prefill?: string; auto?: (m: string, n: string) => string }[] = [
  { id: 'comprendre', icon: Compass, title: 'Comprendre une notion', desc: 'Tu me dis ce qui te bloque, je te guide.', prefill: 'Je voudrais comprendre : ' },
  { id: 'exercice', icon: PenLine, title: 'Résoudre un exercice', desc: 'On avance étape par étape, sans recopier.', prefill: 'Voici mon exercice : ' },
  { id: 'expose', icon: Presentation, title: 'Préparer un exposé', desc: 'Plan, idées, et phrases d’accroche.', prefill: 'Je dois préparer un exposé sur : ' },
  { id: 'defi', icon: Trophy, title: 'Défi du jour', desc: 'Une question qui fait réfléchir. +XP à la clé.', auto: (m, n) => `Lance-moi le défi du jour en ${m} (niveau ${n}) : pose-moi une question stimulante, puis guide-moi sans me donner la réponse.` },
]

const INTRO = "Bonjour, je suis Kocc Barma, ton tuteur. Je ne donne pas les réponses toutes faites : je te pose des questions pour que tu les trouves toi-même, et c'est comme ça qu'on retient vraiment."

/** Mascotte « Baobab » : flotte, cligne des yeux, s'agite quand elle réfléchit. */
function Mascot({ thinking, size = 88 }: { thinking: boolean; size?: number }) {
  const root = useRef<SVGSVGElement>(null)
  useEffect(() => {
    if (reduced() || !root.current) return
    const ctx = gsap.context(() => {
      gsap.to('.m-body', { y: -6, duration: 1.6, ease: 'sine.inOut', yoyo: true, repeat: -1 })
      gsap.to('.m-leaf', { rotation: 6, transformOrigin: '50% 100%', duration: 1.4, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: 0.2 })
      const blink = () => gsap.timeline({ delay: 2.4 + Math.random() * 2.4, onComplete: blink })
        .to('.m-eye', { scaleY: 0.1, transformOrigin: '50% 50%', duration: 0.09 }).to('.m-eye', { scaleY: 1, duration: 0.12 })
      blink()
    }, root)
    return () => ctx.revert()
  }, [])
  useEffect(() => {
    if (reduced() || !root.current) return
    const t = thinking ? gsap.to('.m-face', { scale: 1.06, transformOrigin: '50% 60%', duration: 0.3, yoyo: true, repeat: -1, ease: 'sine.inOut' }) : gsap.to('.m-face', { scale: 1, duration: 0.2 })
    return () => { t.kill() }
  }, [thinking])
  return (
    <svg ref={root} width={size} height={size} viewBox="0 0 96 96" role="img" aria-label="Kocc Barma, la mascotte du tuteur">
      <defs>
        <linearGradient id="mb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F5D27A" /><stop offset="1" stopColor="#D4A24C" /></linearGradient>
        <linearGradient id="ml" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3FD0B0" /><stop offset="1" stopColor="#17806F" /></linearGradient>
      </defs>
      <g className="m-body">
        <g className="m-leaf"><ellipse cx="30" cy="20" rx="14" ry="8" fill="url(#ml)" transform="rotate(-25 30 20)" /></g>
        <g className="m-leaf"><ellipse cx="48" cy="13" rx="14" ry="8" fill="url(#ml)" /></g>
        <g className="m-leaf"><ellipse cx="66" cy="20" rx="14" ry="8" fill="url(#ml)" transform="rotate(25 66 20)" /></g>
        <path d="M26 86 C 20 60, 28 32, 48 30 C 68 32, 76 60, 70 86 Z" fill="url(#mb)" />
        <g className="m-face">
          <g className="m-eye"><ellipse cx="39" cy="54" rx="6.5" ry="7.5" fill="#fff" /><circle cx="40.5" cy="55" r="3.4" fill="#0F2237" /></g>
          <g className="m-eye"><ellipse cx="57" cy="54" rx="6.5" ry="7.5" fill="#fff" /><circle cx="58.5" cy="55" r="3.4" fill="#0F2237" /></g>
          <path d="M41 68 Q48 75 55 68" fill="none" stroke="#0F2237" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      </g>
    </svg>
  )
}

function Typing() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (reduced() || !ref.current) return
    const t = gsap.to(ref.current.children, { y: -5, duration: 0.35, stagger: 0.12, yoyo: true, repeat: -1, ease: 'sine.inOut' })
    return () => { t.kill() }
  }, [])
  return <div ref={ref} style={{ display: 'flex', gap: 5, padding: '4px 2px' }} aria-label="Kocc Barma réfléchit">{[0, 1, 2].map(i => <span key={i} style={{ width: 8, height: 8, borderRadius: 4, background: '#1C9A94' }} />)}</div>
}

export default function TutorPage() {
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [revisionMode, setRevisionMode] = useState(false)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [niveau, setNiveau] = useState(NIVEAUX[2])
  const [matiere, setMatiere] = useState(MATIERES[0].label)
  const [error, setError] = useState<string | null>(null)
  const [exchanges, setExchanges] = useState(0)
  const [language, setLanguage] = useState<KoccLanguage>('fr')
  const intro = language === 'wo' ? "Salaam aleekum. Maa ngi tudd Kocc Barma. Dinaa la laaj ay laaj ngir nga gis tontu yi sa bopp." : INTRO
  const [autoVoice, setAutoVoice] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const startRef = useRef<HTMLDivElement>(null)
  const speech = useKoccSpeech()
  const game = fresh(useGame())
  const lv = progress(game.xp)

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'nearest' }) }, [msgs, loading])

  // Entrée animée de chaque nouveau message.
  const count = msgs.length
  useEffect(() => {
    if (reduced() || !listRef.current) return
    const last = listRef.current.querySelector('[data-msg]:last-of-type')
    if (last) gsap.fromTo(last, { y: 16, opacity: 0, scale: 0.98 }, { y: 0, opacity: 1, scale: 1, duration: 0.4, ease: 'power3.out' })
  }, [count])

  // Écran de départ : cartes qui apparaissent en cascade.
  const started = msgs.length > 0
  useEffect(() => {
    if (started || reduced() || !startRef.current) return
    const ctx = gsap.context(() => {
      gsap.from('.t-tile', { y: 22, opacity: 0, duration: 0.5, stagger: 0.07, ease: 'back.out(1.6)' })
      gsap.from('.t-mission', { x: -18, opacity: 0, duration: 0.45, stagger: 0.08, ease: 'power2.out', delay: 0.3 })
    }, startRef)
    return () => ctx.revert()
  }, [started])

  async function send(text: string) {
    const q = text.trim()
    if (!q || loading) return
    const next: Msg[] = [...msgs, { role: 'user', text: q }]
    setMsgs([...next, { role: 'assistant', text: '', language }])
    setInput(''); setLoading(true); setError(null); speech.stop()

    try {
      const res = await authenticatedFetch('/api/ai-tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'socratic',
          language,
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
      let buf = '', acc = ''
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        buf += dec.decode(value, { stream: true })
        const lines = buf.split('\n'); buf = lines.pop() ?? ''
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const d = line.slice(6).trim()
          if (!d || d === '[DONE]') continue
          try {
            const t = JSON.parse(d)?.delta?.text
            if (t) { acc += t; setMsgs(m => [...m.slice(0, -1), { role: 'assistant', text: acc, language }]) }
          } catch { /* ligne partielle */ }
        }
      }
      if (!acc) throw new Error('Réponse vide, réessaie.')
      award('tutor_exchange')
      setExchanges(n => {
        const v = n + 1
        if (v === 5) confetti({ count: 80 })
        return v
      })
      if (autoVoice && speech.supported) speech.speak(acc, language)
    } catch (e) {
      setMsgs(m => m.filter((x, i) => !(i === m.length - 1 && x.role === 'assistant' && !x.text)))
      setError(e instanceof Error ? e.message : String(e))
    } finally { setLoading(false) }
  }

  function pickMission(m: (typeof MISSIONS)[number]) {
    if (m.auto) { send(m.auto(matiere, niveau)); return }
    setInput(m.prefill ?? '')
    setTimeout(() => inputRef.current?.focus(), 30)
  }

  const reset = () => { speech.stop(); setMsgs([]); setError(null); setExchanges(0); setInput('') }
  const goal = 5
  const sub = loading ? 'Je réfléchis avec toi…' : started ? 'On cherche ensemble, une question à la fois.' : 'Choisis une matière et une mission pour commencer.'

  return (
    <div style={{ maxWidth: 940, margin: '0 auto', display: 'flex', flexDirection: 'column', minHeight: 'calc(100vh - 4rem)' }}>
      {/* Bandeau */}
      <header style={{ position: 'relative', overflow: 'hidden', borderRadius: 24, padding: '22px 28px', background: 'linear-gradient(120deg,#17806F 0%,#1C9A94 45%,#2F6DB5 100%)', color: '#fff', boxShadow: '0 18px 40px rgba(28,100,120,.28)' }}>
        <div aria-hidden style={{ position: 'absolute', right: -50, top: -60, width: 240, height: 240, borderRadius: '50%', background: 'radial-gradient(circle,rgba(255,255,255,.28),transparent 70%)' }} />
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
          <div style={{ width: 88, height: 88, borderRadius: 24, background: 'rgba(255,255,255,.18)', border: '1px solid rgba(255,255,255,.3)', display: 'grid', placeItems: 'center', flexShrink: 0 }}><Mascot thinking={loading} /></div>
          <div style={{ flex: 1, minWidth: 220 }}>
            <h1 style={{ color: '#fff', fontSize: 'clamp(26px,3vw,34px)', fontWeight: 500 }}>Kocc Barma</h1>
            <p style={{ fontSize: 15, color: 'rgba(255,255,255,.92)', marginTop: 4 }}>{sub}</p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Chip icon={<Sparkles size={15} strokeWidth={2} />} text={`Niv. ${lv.level}`} />
            <Chip icon={<Zap size={15} strokeWidth={2} />} text={`${game.xp.toLocaleString('fr-FR')} XP`} />
            <Chip icon={<Flame size={15} strokeWidth={2} />} text={`${game.streak} j`} />
            <button onClick={() => { speech.stop(); setAutoVoice(v => !v) }} aria-pressed={autoVoice} aria-label="Lecture automatique par voix de synthèse" style={{ ...chipStyle, cursor: 'pointer', border: '1px solid rgba(255,255,255,.4)', background: autoVoice ? '#F5D27A' : 'rgba(255,255,255,.16)', color: autoVoice ? '#0F2237' : '#fff' }}>
              {autoVoice ? <Volume2 size={15} strokeWidth={2} /> : <VolumeX size={15} strokeWidth={2} />} Voix de synthèse
            </button>
          </div>
        </div>
      </header>

      {/* Réglages + jauge de réflexion */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', margin: '16px 0 12px' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
          Langue du tuteur
          <select value={language} disabled={loading} onChange={event => {
            speech.stop()
            setLanguage(event.target.value === 'wo' ? 'wo' : 'fr')
          }}>
            <option value="fr">Français</option>
            <option value="wo">Wolof</option>
          </select>
        </label>
        <div role="group" aria-label="Niveau" style={{ display: 'flex', gap: 4, background: 'var(--surface)', border: '1px solid var(--line)', padding: 3, borderRadius: 12, flexWrap: 'wrap' }}>
          {NIVEAUX.map(n => (
            <button key={n} onClick={() => setNiveau(n)} aria-pressed={niveau === n} style={{ border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 14, fontWeight: 500, padding: '6px 12px', borderRadius: 9, background: niveau === n ? 'linear-gradient(120deg,#17806F,#2F6DB5)' : 'transparent', color: niveau === n ? '#fff' : 'var(--ink-mut)' }}>{n}</button>
          ))}
        </div>
        {started && (
          <>
            <span style={{ fontSize: 14, color: 'var(--ink-mut)', display: 'inline-flex', alignItems: 'center', gap: 6 }}><Target size={15} strokeWidth={1.75} /> {matiere}</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 'auto' }} aria-label={`Réflexion : ${Math.min(exchanges, goal)} sur ${goal}`}>
              <span style={{ fontSize: 13, color: 'var(--ink-mut)' }}>Réflexion</span>
              <div style={{ display: 'flex', gap: 4 }}>{Array.from({ length: goal }, (_, i) => <span key={i} style={{ width: 22, height: 8, borderRadius: 4, background: i < exchanges ? 'linear-gradient(90deg,#17806F,#2F6DB5)' : 'var(--surface-2)', transition: 'background .3s' }} />)}</div>
              <button onClick={reset} style={{ marginLeft: 8, background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 8, padding: '6px 12px', fontSize: 13, fontWeight: 500, color: 'var(--ink-mut)', cursor: 'pointer' }}>Nouvelle séance</button>
            </div>
          </>
        )}
      </div>

      {speech.error && <p role="status">{speech.error}</p>}
      <div role="group" aria-label="Mode de tutorat" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
        {[false, true].map(mode => <button key={String(mode)} type="button" aria-pressed={revisionMode === mode} disabled={loading}
          onClick={() => { speech.stop(); setRevisionMode(mode) }}
          style={{ padding: '9px 14px', borderRadius: 10, border: '1px solid var(--line)', background: revisionMode === mode ? '#255e59' : 'var(--surface)', color: revisionMode === mode ? '#fff' : 'var(--ink)', fontWeight: 650 }}>
          {mode ? 'Réviser un document' : 'Tutorat libre'}
        </button>)}
      </div>
      <div hidden={!revisionMode}><RevisionDocument level={niveau} language={language} active={revisionMode} /></div>

      {!revisionMode && <>

      {/* Zone principale */}
      <div style={{ flex: 1, background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 20, padding: 22, display: 'flex', flexDirection: 'column', gap: 14, minHeight: 360 }}>
        {!started && (
          <div ref={startRef}>
            <div lang={language}><Bubble role="assistant" text={intro} onSpeak={speech.supported ? () => (speech.speaking ? speech.stop() : speech.speak(intro, language)) : undefined} speaking={speech.speaking} /></div>
            <h2 style={{ fontSize: 18, fontWeight: 600, margin: '22px 0 12px', fontFamily: 'var(--sans)', letterSpacing: 0 }}>1 · Choisis ta matière</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(140px,1fr))', gap: 12 }}>
              {MATIERES.map(m => {
                const on = matiere === m.label
                return (
                  <button key={m.label} className="t-tile" onClick={() => setMatiere(m.label)} aria-pressed={on}
                    onMouseEnter={e => { if (!reduced()) gsap.to(e.currentTarget, { y: -4, rotation: -1.5, duration: 0.2 }) }}
                    onMouseLeave={e => { if (!reduced()) gsap.to(e.currentTarget, { y: 0, rotation: 0, duration: 0.2 }) }}
                    style={{ cursor: 'pointer', fontFamily: 'inherit', border: on ? '2px solid #0F2237' : '2px solid transparent', borderRadius: 16, padding: '16px 12px', color: '#fff', background: `linear-gradient(135deg,${m.from},${m.to})`, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, boxShadow: on ? '0 10px 24px rgba(15,34,55,.25)' : '0 4px 12px rgba(15,34,55,.12)' }}>
                    <m.icon size={28} strokeWidth={1.75} aria-hidden />
                    <span style={{ fontWeight: 600, fontSize: 15 }}>{m.label}</span>
                    {on && <CheckCircle2 size={16} strokeWidth={2.25} aria-hidden />}
                  </button>
                )
              })}
            </div>
            <h2 style={{ fontSize: 18, fontWeight: 600, margin: '24px 0 12px', fontFamily: 'var(--sans)', letterSpacing: 0 }}>2 · Choisis ta mission</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 12 }}>
              {MISSIONS.map(m => (
                <button key={m.id} className="t-mission" onClick={() => pickMission(m)}
                  style={{ textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit', display: 'flex', gap: 14, alignItems: 'center', padding: '14px 16px', borderRadius: 14, border: '1px solid var(--line)', background: m.id === 'defi' ? 'linear-gradient(120deg,#FFF3D6,#FFE2C6)' : 'var(--surface)', transition: 'border-color .15s, transform .15s' }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = '#1C9A94' }} onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--line)' }}>
                  <span style={{ width: 44, height: 44, borderRadius: 12, background: m.id === 'defi' ? 'linear-gradient(135deg,#F5C86B,#E8805F)' : 'linear-gradient(135deg,#17806F,#2F6DB5)', color: m.id === 'defi' ? '#0F2237' : '#fff', display: 'grid', placeItems: 'center', flexShrink: 0 }}><m.icon size={22} strokeWidth={1.75} aria-hidden /></span>
                  <span><span style={{ display: 'block', fontWeight: 600, fontSize: 16, color: '#0F2237' }}>{m.title}</span><span style={{ fontSize: 14, color: 'var(--ink-mut)' }}>{m.desc}</span></span>
                </button>
              ))}
            </div>
          </div>
        )}

        {started && (
          <div ref={listRef} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {msgs.map((m, i) => (
              <div key={i} data-msg lang={m.language}>
                <Bubble role={m.role} text={m.role === 'assistant' ? plainGeneratedText(m.text) : m.text} pending={loading && i === msgs.length - 1 && m.role === 'assistant'}
                  onSpeak={m.role === 'assistant' && speech.supported && m.text ? () => (speech.speaking ? speech.stop() : speech.speak(plainGeneratedText(m.text), m.language)) : undefined} speaking={speech.speaking} />
              </div>
            ))}
            <div ref={endRef} />
          </div>
        )}
      </div>

      {error && <div role="alert" style={{ marginTop: 10, padding: '12px 16px', background: '#FBF1E8', border: '1px solid #F2DCC6', color: '#8F4208', borderRadius: 12, fontSize: 14 }}>{error}</div>}

      {/* Aides + saisie */}
      <div style={{ marginTop: 14 }}>
        {started && !loading && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
            <Quick icon={Lightbulb} label="Un indice" onClick={() => send('Je suis bloqué(e), donne-moi un petit indice.')} />
            <Quick icon={RefreshCw} label="Explique autrement" onClick={() => send('Peux-tu reformuler plus simplement, avec un exemple du quotidien ?')} />
            <Quick icon={CheckCircle2} label="J’ai trouvé : je vérifie" onClick={() => { setInput('Je pense que la réponse est : '); inputRef.current?.focus() }} />
            <Quick icon={Trophy} label="Voir la solution" onClick={() => send('J’ai essayé, donne-moi la solution expliquée étape par étape.')} />
          </div>
        )}
        <form onSubmit={e => { e.preventDefault(); send(input) }} style={{ display: 'flex', gap: 10 }}>
          <input ref={inputRef} value={input} onChange={e => setInput(e.target.value)} placeholder="Écris ta réponse ou ta question…" aria-label="Message" style={{ flex: 1, padding: '14px 18px', borderRadius: 14, fontSize: 16, border: '1.5px solid var(--line)' }}
            onFocus={e => { e.currentTarget.style.borderColor = '#1C9A94' }} onBlur={e => { e.currentTarget.style.borderColor = 'var(--line)' }} />
          <button type="submit" disabled={!input.trim() || loading} aria-label="Envoyer" style={{ width: 54, height: 54, borderRadius: 14, border: 'none', cursor: input.trim() && !loading ? 'pointer' : 'default', flexShrink: 0, display: 'grid', placeItems: 'center', background: input.trim() && !loading ? 'linear-gradient(135deg,#17806F,#2F6DB5)' : 'var(--surface-2)', color: input.trim() && !loading ? '#fff' : 'var(--ink-soft)', transition: 'transform .15s' }}
            onMouseDown={e => { if (!reduced()) gsap.to(e.currentTarget, { scale: 0.92, duration: 0.08 }) }} onMouseUp={e => { if (!reduced()) gsap.to(e.currentTarget, { scale: 1, duration: 0.15 }) }}>
            <ArrowUp size={22} strokeWidth={2} />
          </button>
        </form>
        <p style={{ fontSize: 12, color: 'var(--ink-soft)', marginTop: 8, textAlign: 'center' }}>Chaque échange rapporte des points d’expérience. L’IA peut se tromper : vérifie avec ton enseignant ou dans tes cours.</p>
      </div>
      </>}
    </div>
  )
}

const chipStyle: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 12px', borderRadius: 10, background: 'rgba(255,255,255,.16)', border: '1px solid rgba(255,255,255,.3)', fontSize: 14, fontWeight: 600, color: '#fff', fontFamily: 'inherit' }
const Chip = ({ icon, text }: { icon: React.ReactNode; text: string }) => <span style={chipStyle}>{icon}{text}</span>

function Quick({ icon: Icon, label, onClick }: { icon: LucideIcon; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '8px 14px', background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 10, fontSize: 14, fontWeight: 500, color: '#0F2237', cursor: 'pointer', fontFamily: 'inherit', transition: 'border-color .15s, background-color .15s' }}
      onMouseEnter={e => { e.currentTarget.style.borderColor = '#1C9A94'; e.currentTarget.style.background = '#EAF7F4' }} onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--line)'; e.currentTarget.style.background = 'var(--surface)' }}>
      <Icon size={16} strokeWidth={1.75} color="#17806F" aria-hidden /> {label}
    </button>
  )
}

function Bubble({ role, text, pending, onSpeak, speaking }: { role: 'user' | 'assistant'; text: string; pending?: boolean; onSpeak?: () => void; speaking?: boolean }) {
  const user = role === 'user'
  return (
    <div style={{ display: 'flex', justifyContent: user ? 'flex-end' : 'flex-start', gap: 10, alignItems: 'flex-end' }}>
      {!user && <div style={{ width: 36, height: 36, borderRadius: 12, background: 'linear-gradient(135deg,#F5D27A,#D4A24C)', display: 'grid', placeItems: 'center', flexShrink: 0 }}><Mascot thinking={false} size={30} /></div>}
      <div style={{
        maxWidth: '80%', padding: '12px 16px', fontSize: 16, lineHeight: 1.6, whiteSpace: 'pre-wrap', borderRadius: 16,
        borderBottomLeftRadius: user ? 16 : 4, borderBottomRightRadius: user ? 4 : 16,
        background: user ? 'linear-gradient(135deg,#2F6DB5,#1C9A94)' : '#F3F8F7', color: user ? '#fff' : 'var(--ink)',
        borderLeft: user ? 'none' : '4px solid #1C9A94',
      }}>
        {text || (pending ? <Typing /> : '')}
        {onSpeak && (
          <div style={{ marginTop: 8 }}>
            <button onClick={onSpeak} style={{ border: '1px solid var(--line)', background: '#fff', borderRadius: 8, padding: '4px 10px', fontSize: 13, cursor: 'pointer', color: 'var(--ink-mut)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              {speaking ? <><Square size={13} strokeWidth={1.75} /> Arrêter</> : <><Volume2 size={13} strokeWidth={1.75} /> Écouter</>}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
