'use client'

import { authenticatedFetch } from '@/lib/supabase/authenticated-fetch'
import { plainGeneratedText } from '@/lib/ia/export'
import { useEffect, useRef, useState } from 'react'
import { award } from '@/lib/game/store'
import { confetti } from '@/components/game/fx'
import MindMap from '@/components/ia/MindMap'
import { MessageSquare, FileText, ListChecks, Network, Layers, ClipboardList, CircleHelp, Upload, ClipboardPaste, FileType2, Printer, Volume2, Square, RotateCcw, Sparkles, Lock, X, BookOpen, type LucideIcon } from 'lucide-react'
import { printHtml, escapeHtml, textToHtml } from '@/lib/ia/export'
import { useSpeech } from '@/lib/ia/speech'
import { ACCEPT, MAX_SOURCES, pastedSource, readSource, type StudioSource } from '@/lib/ia/readers'
import {
  arr, cardsHtml, faqHtml, quizHtml, sheetHtml, summaryHtml,
  type CardsData, type FaqData, type MapData, type QuizData, type SheetData, type Summary,
} from '@/lib/ia/studio-types'

type Tab = 'chat' | 'summary' | 'quiz' | 'mindmap' | 'flashcards' | 'sheet' | 'faq'
type ChatMsg = { role: 'user' | 'assistant'; text: string }
type Outputs = {
  summary?: Summary; quiz?: QuizData; mindmap?: MapData
  flashcards?: CardsData; sheet?: SheetData; faq?: FaqData
}

const TABS: { id: Tab; icon: LucideIcon; label: string; hint: string }[] = [
  { id: 'chat',       icon: MessageSquare, label: 'Discussion',    hint: 'Posez vos questions à vos documents' },
  { id: 'summary',    icon: FileText, label: 'Résumé',        hint: "L'essentiel en quelques minutes" },
  { id: 'quiz',       icon: ListChecks, label: 'Quiz',          hint: 'Testez-vous, correction immédiate' },
  { id: 'mindmap',    icon: Network, label: 'Carte mentale', hint: "Visualisez l'ensemble du cours" },
  { id: 'flashcards', icon: Layers, label: 'Cartes mémo',        hint: 'Mémorisez recto/verso' },
  { id: 'sheet',      icon: ClipboardList, label: 'Fiche',         hint: 'Fiche de révision à imprimer' },
  { id: 'faq',        icon: CircleHelp, label: 'FAQ',           hint: 'Les questions à se poser' },
]

const SUGGESTIONS = [
  'Explique-moi les notions principales comme si j’avais 15 ans',
  'Quelles sont les 5 idées à retenir absolument ?',
  'Donne-moi un exemple concret tiré de la vie au Sénégal ou en Côte d’Ivoire',
  'Quelles questions pourraient tomber à l’examen ?',
]

const card: React.CSSProperties = { background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 16 }
const btnPrimary: React.CSSProperties = { background: '#D4A24C', color: '#0F2237', border: 'none', borderRadius: 10, padding: '10px 20px', fontWeight: 600, fontSize: 14, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 8 }
const btnGhost: React.CSSProperties = { background: 'var(--surface)', color: 'var(--ink-mut)', border: '1px solid var(--line)', borderRadius: 8, padding: '8px 12px', fontWeight: 500, fontSize: 13, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 8 }

export default function StudioPage() {
  const [sources, setSources] = useState<StudioSource[]>([])
  const [tab, setTab] = useState<Tab>('chat')
  const [outputs, setOutputs] = useState<Outputs>({})
  const [messages, setMessages] = useState<ChatMsg[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState<Tab | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pasteOpen, setPasteOpen] = useState(false)
  const [pasteTitle, setPasteTitle] = useState('')
  const [pasteText, setPasteText] = useState('')
  const [count, setCount] = useState(8)
  const [level, setLevel] = useState<'facile' | 'moyen' | 'difficile'>('moyen')
  const [focus, setFocus] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const speech = useSpeech()

  const pdfBytes = sources.filter(s => s.kind === 'pdf').reduce((n, s) => n + s.size, 0)
  const ready = sources.length > 0

  function payloadSources() {
    return sources.map(s => s.kind === 'pdf'
      ? { name: s.name, kind: 'pdf' as const, data: s.data }
      : { name: s.name, kind: 'text' as const, text: s.text })
  }

  async function addFiles(files: FileList | null) {
    if (!files) return
    setError(null)
    let bytes = pdfBytes
    const added: StudioSource[] = []
    for (const f of Array.from(files)) {
      if (sources.length + added.length >= MAX_SOURCES) { setError(`Maximum ${MAX_SOURCES} documents à la fois.`); break }
      try {
        const s = await readSource(f, bytes)
        if (s.kind === 'pdf') bytes += s.size
        added.push(s)
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e))
      }
    }
    if (added.length) { setSources(prev => [...prev, ...added]); setOutputs({}); setMessages([]); added.forEach(() => award('doc_added')) }
    if (fileRef.current) fileRef.current.value = ''
  }

  function addPasted() {
    if (!pasteText.trim()) return
    if (sources.length >= MAX_SOURCES) { setError(`Maximum ${MAX_SOURCES} documents à la fois.`); return }
    setSources(prev => [...prev, pastedSource(pasteTitle, pasteText)])
    setOutputs({}); setMessages([]); setPasteText(''); setPasteTitle(''); setPasteOpen(false); setError(null); award('doc_added')
  }

  function removeSource(id: string) {
    setSources(prev => prev.filter(s => s.id !== id))
    setOutputs({}); setMessages([])
  }

  async function call(body: Record<string, unknown>) {
    const res = await authenticatedFetch('/api/study-studio', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...body, sources: payloadSources() }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(data?.error || `Erreur ${res.status}`)
    return data
  }

  async function generate(kind: Exclude<Tab, 'chat'>) {
    if (!ready || busy) return
    setBusy(kind); setError(null)
    try {
      const data = await call({ action: kind, count, level, focus })
      setOutputs(o => ({ ...o, [kind]: data.data }))
      if (kind === 'summary') award('summary'); else if (kind === 'mindmap') award('mindmap'); else if (kind === 'sheet') award('sheet')
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally { setBusy(null) }
  }

  async function send(text: string) {
    const q = text.trim()
    if (!q || !ready || busy) return
    const next: ChatMsg[] = [...messages, { role: 'user', text: q }]
    setMessages(next); setInput(''); setBusy('chat'); setError(null)
    try {
      const data = await call({ action: 'chat', messages: next })
      setMessages(m => [...m, { role: 'assistant', text: data.result }])
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally { setBusy(null) }
  }

  const docName = sources.length === 1 ? sources[0].name.replace(/\.[^.]+$/, '') : 'Mes documents'

  function exportCurrent(withAnswers = true) {
    if (tab === 'chat' && messages.length) {
      printHtml(`Questions-réponses : ${docName}`, messages.map(m =>
        m.role === 'user'
          ? `<div class="box"><b>Question</b><p>${escapeHtml(m.text)}</p></div>`
          : `<div>${textToHtml(m.text)}</div>`).join(''))
    } else if (tab === 'summary' && outputs.summary) printHtml(outputs.summary.title || `Résumé : ${docName}`, summaryHtml(outputs.summary))
    else if (tab === 'quiz' && outputs.quiz) printHtml(outputs.quiz.title || `Quiz : ${docName}`, quizHtml(outputs.quiz, withAnswers))
    else if (tab === 'mindmap' && outputs.mindmap) {
      const svg = document.querySelector('.mindmap-scroll svg')?.outerHTML ?? ''
      printHtml(outputs.mindmap.title || `Carte mentale : ${docName}`, svg)
    }
    else if (tab === 'flashcards' && outputs.flashcards) printHtml(outputs.flashcards.title || `Cartes de révision : ${docName}`, cardsHtml(outputs.flashcards))
    else if (tab === 'sheet' && outputs.sheet) printHtml(outputs.sheet.title || `Fiche apprenante : ${docName}`, sheetHtml(outputs.sheet))
    else if (tab === 'faq' && outputs.faq) printHtml(outputs.faq.title || `FAQ : ${docName}`, faqHtml(outputs.faq))
  }

  const hasOutput = tab === 'chat' ? messages.length > 0 : Boolean(outputs[tab])
  const current = TABS.find(t => t.id === tab)!

  return (
    <div style={{ maxWidth: 1180 }}>
      <style>{`
        @keyframes etgSpin2 { to { transform: rotate(360deg); } }
        .studio-grid { display:grid; grid-template-columns: 300px minmax(0,1fr); gap: 1.25rem; align-items:start; }
        @media (max-width: 1000px) { .studio-grid { grid-template-columns: 1fr; } }
        .studio-hero { position:relative; isolation:isolate; overflow:hidden; padding:clamp(22px,5vw,52px); margin-bottom:24px; border-radius:26px; background:radial-gradient(ellipse at 95% 0%, #456756, transparent 62%), #203a31; color:#f8f2e7; }
        .studio-hero h1 { color:inherit; font-size:clamp(32px,5vw,54px); line-height:1.08; margin:0; }
        .studio-hero p { color:#eee0cb; max-width:32rem; margin:12px 0 0; line-height:1.6; }
        .studio-tools { display:flex; flex-wrap:wrap; gap:8px; margin-bottom:12px; }
        .studio-tools button { padding:9px 13px; border-radius:999px; border:1px solid #dcd7ca; color:#35483e; background:#fffdf7; display:inline-flex; align-items:center; gap:8px; cursor:pointer; font-weight:600; }
        .studio-tools button:hover { border-color:#476b55; }
        .studio-tools button[aria-pressed=true] { background:#294a3a; color:#fff; border-color:#294a3a; }
        .studio-start { background:radial-gradient(ellipse at 50% 0%, #f8ebd3, transparent 75%), #f8f6ee; border-radius:18px; text-align:center; padding:clamp(24px,6vw,60px) 16px; color:#385344; }
        .studio-start button { margin-top:16px; }
        .studio-sources { background:#fffaf0 !important; color:#2f3c32; box-shadow:0 12px 32px #4036170f; }
        .studio-sources h2 { color:inherit; }
      `}</style>

      {/* ── En-tête ── */}
      <header className="studio-hero">
        <h1>Studio d’étude</h1>
        <p>Un espace pour travailler à votre rythme. Ajoutez vos notes, puis choisissez comment les explorer ou les réviser.</p>
      </header>

      <div className="studio-grid">
        {/* ── Colonne Sources ── */}
        <aside className="studio-sources" style={{ ...card, padding: '1.1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--ink)' }}>Sources ({sources.length}/{MAX_SOURCES})</div>
          </div>

          <input ref={fileRef} type="file" accept={ACCEPT} multiple hidden onChange={e => addFiles(e.target.files)} />
          <div
            onClick={() => fileRef.current?.click()}
            onDragOver={e => e.preventDefault()}
            onDrop={e => { e.preventDefault(); addFiles(e.dataTransfer.files) }}
            role="button" tabIndex={0}
            onKeyDown={e => { if (e.key === 'Enter') fileRef.current?.click() }}
            style={{ border: '1px dashed var(--ink-soft)', background: 'var(--surface)', borderRadius: 12, padding: '20px 12px', textAlign: 'center', cursor: 'pointer' }}
          >
            <Upload size={24} strokeWidth={1.5} color="var(--ink-mut)" style={{ margin: '0 auto' }} />
            <div style={{ fontWeight: 500, fontSize: 14, color: 'var(--ink)', marginTop: 8 }}>Déposer un document</div>
            <div style={{ fontSize: 11.5, color: 'var(--ink-mut)', marginTop: 2 }}>PDF, Word, .txt, .md, .csv</div>
          </div>

          <button style={{ ...btnGhost, width: '100%', marginTop: 8, justifyContent: 'center' }} onClick={() => setPasteOpen(v => !v)}><ClipboardPaste size={16} strokeWidth={1.5} /> Coller du texte</button>
          {pasteOpen && (
            <div style={{ marginTop: 8, display: 'grid', gap: 6 }}>
              <input value={pasteTitle} onChange={e => setPasteTitle(e.target.value)} placeholder="Titre (facultatif)" style={{ padding: '8px 10px', fontSize: 13 }} />
              <textarea value={pasteText} onChange={e => setPasteText(e.target.value)} placeholder="Collez ici votre cours ou vos notes…" style={{ padding: '8px 10px', fontSize: 13, minHeight: 110, resize: 'vertical' }} />
              <button style={btnPrimary} onClick={addPasted} disabled={!pasteText.trim()}>Ajouter</button>
            </div>
          )}

          <div style={{ marginTop: 12, display: 'grid', gap: 6 }}>
            {sources.map(s => (
              <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', border: '1px solid var(--line)', borderRadius: 12, background: 'var(--surface)' }}>
                <FileType2 size={18} strokeWidth={1.5} color="var(--ink-soft)" />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.name}</div>
                  <div style={{ fontSize: 10.5, color: 'var(--ink-soft)' }}>{s.kind === 'pdf' ? `${(s.size / 1024).toFixed(0)} Ko` : `${s.size.toLocaleString('fr-FR')} caractères`}</div>
                </div>
                <button onClick={() => removeSource(s.id)} aria-label={`Retirer ${s.name}`} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--ink-soft)', display: 'grid' }}><X size={16} strokeWidth={1.5} /></button>
              </div>
            ))}
          </div>

          {ready && (
            <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--line)', display: 'grid', gap: 8 }}>
              <label style={{ fontSize: 13, color: 'var(--ink-mut)' }}>Se concentrer sur (facultatif)</label>
              <input value={focus} onChange={e => setFocus(e.target.value)} placeholder="ex : chapitre 2, les fractions…" style={{ padding: '8px 10px', fontSize: 13 }} />
              <div style={{ display: 'flex', gap: 8 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: 13, color: 'var(--ink-mut)' }}>Éléments</label>
                  <select value={count} onChange={e => setCount(Number(e.target.value))} style={{ width: '100%', padding: '7px 8px', fontSize: 13 }}>
                    {[5, 8, 10, 15, 20].map(n => <option key={n} value={n}>{n}</option>)}
                  </select>
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: 13, color: 'var(--ink-mut)' }}>Difficulté</label>
                  <select value={level} onChange={e => setLevel(e.target.value as typeof level)} style={{ width: '100%', padding: '7px 8px', fontSize: 13 }}>
                    <option value="facile">Facile</option><option value="moyen">Moyen</option><option value="difficile">Difficile</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          <p style={{ marginTop: 14, fontSize: 12, lineHeight: 1.5, color: 'var(--ink-soft)' }}>
            <Lock size={12} strokeWidth={1.5} style={{ verticalAlign: '-1px' }} /> Vos documents ne sont pas enregistrés sur nos serveurs : ils sont envoyés au service d’IA le temps de la réponse. Évitez d’y déposer des données personnelles sensibles.
          </p>
        </aside>

        {/* ── Zone de travail ── */}
        <section style={{ minWidth: 0 }}>
          <div className="studio-tools" role="group" aria-label="Outils du Studio">
            {TABS.map(t => (
              <button key={t.id} aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>
                <t.icon size={16} strokeWidth={1.5} aria-hidden /> {t.label}
              </button>
            ))}
          </div>

          <div style={{ ...card, padding: '1.4rem', minHeight: 420 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
              <div>
                <h2 style={{ fontSize: 20, fontWeight: 500 }}>{current.label}</h2>
                <div style={{ fontSize: 14, color: 'var(--ink-mut)' }}>{current.hint}</div>
              </div>
              {hasOutput && (
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {(tab === 'summary' && outputs.summary) && (
                    speech.supported && (speech.speaking
                      ? <button style={btnGhost} onClick={speech.stop}><Square size={14} strokeWidth={1.5} /> Arrêter</button>
                      : <button style={btnGhost} onClick={() => speech.speak(`${outputs.summary?.tldr ?? ''} ${arr<{ heading?: string; bullets?: string[] }>(outputs.summary?.sections).map(s => `${s.heading}. ${arr<string>(s.bullets).join('. ')}`).join(' ')}`)}>Écouter</button>)
                  )}
                  {tab === 'quiz' && <button style={btnGhost} onClick={() => exportCurrent(false)}><Printer size={14} strokeWidth={1.5} /> Imprimer sans corrigé</button>}
                  <button style={btnGhost} onClick={() => exportCurrent(true)}><Printer size={14} strokeWidth={1.5} /> Imprimer / PDF{tab === 'quiz' ? ' avec corrigé' : ''}</button>
                </div>
              )}
            </div>

            {!ready && (
              <div className="studio-start">
                <BookOpen size={32} strokeWidth={1.5} color="var(--ink-soft)" style={{ margin: '0 auto' }} />
                <h3 style={{ margin: '10px 0 6px', color: 'var(--ink)' }}>Commencez par ajouter un document</h3>
                <p style={{ fontSize: 13.5, maxWidth: 420, margin: '0 auto', lineHeight: 1.6 }}>Importez un cours ou collez vos notes dans la colonne Sources.</p>
                <button style={btnGhost} onClick={() => fileRef.current?.click()}><Upload size={16} aria-hidden /> Choisir un document</button>
              </div>
            )}

            {error && (
              <div style={{ marginBottom: 12, padding: '10px 14px', background: 'var(--orange-50)', border: '1px solid var(--orange-100)', color: 'var(--orange-700)', borderRadius: 12, fontSize: 13 }}>{error}</div>
            )}

            {/* Discussion */}
            {ready && tab === 'chat' && (
              <div>
                <div style={{ display: 'grid', gap: 12, marginBottom: 14 }}>
                  {messages.length === 0 && (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {SUGGESTIONS.map(s => (
                        <button key={s} style={btnGhost} onClick={() => send(s)}>{s}</button>
                      ))}
                    </div>
                  )}
                  {messages.map((m, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
                      <div style={{
                        maxWidth: '85%', padding: '11px 15px', fontSize: 14, lineHeight: 1.65, whiteSpace: 'pre-wrap',
                        borderRadius: m.role === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                        background: m.role === 'user' ? '#D4A24C' : 'var(--surface-2)', color: m.role === 'user' ? '#0F2237' : 'var(--ink)',
                        border: m.role === 'user' ? 'none' : '1px solid var(--line)',
                      }}>
                        {m.role === 'assistant' ? plainGeneratedText(m.text) : m.text}
                        {m.role === 'assistant' && speech.supported && (
                          <div style={{ marginTop: 6 }}>
                            <button style={{ ...btnGhost, padding: '3px 10px', fontSize: 11.5 }} onClick={() => (speech.speaking ? speech.stop() : speech.speak(plainGeneratedText(m.text)))}>{speech.speaking ? 'Arrêter' : 'Écouter'}</button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  {busy === 'chat' && <div style={{ color: 'var(--ink-soft)', fontSize: 13 }}>Lecture de vos documents…</div>}
                </div>
                <form onSubmit={e => { e.preventDefault(); send(input) }} style={{ display: 'flex', gap: 8 }}>
                  <input value={input} onChange={e => setInput(e.target.value)} placeholder="Posez une question sur vos documents…" style={{ flex: 1, padding: '12px 16px', borderRadius: 999, fontSize: 14 }} />
                  <button type="submit" style={btnPrimary} disabled={!input.trim() || busy !== null}>Envoyer</button>
                </form>
              </div>
            )}

            {/* Contenus générés */}
            {ready && tab !== 'chat' && (
              <div>
                <button style={{ ...btnPrimary, opacity: busy ? .7 : 1, display: 'inline-flex', alignItems: 'center', gap: 8 }} onClick={() => generate(tab)} disabled={busy !== null}>
                  {busy === tab
                    ? <><span style={{ width: 13, height: 13, border: '2px solid rgba(255,255,255,.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'etgSpin2 .7s linear infinite', display: 'inline-block' }} /> Génération…</>
                    : outputs[tab] ? 'Régénérer' : `Générer : ${current.label.toLowerCase()}`}
                </button>
                <div style={{ marginTop: 18 }}>
                  {tab === 'summary' && outputs.summary && <SummaryView d={outputs.summary} />}
                  {tab === 'quiz' && outputs.quiz && <QuizView d={outputs.quiz} />}
                  {tab === 'mindmap' && outputs.mindmap && <MindMap data={outputs.mindmap} />}
                  {tab === 'flashcards' && outputs.flashcards && <FlashView d={outputs.flashcards} />}
                  {tab === 'sheet' && outputs.sheet && <SheetView d={outputs.sheet} />}
                  {tab === 'faq' && outputs.faq && <FaqView d={outputs.faq} />}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}

/* ───────────── Rendus ───────────── */

function Bullets({ items }: { items: string[] }) {
  return <ul style={{ paddingLeft: 20, display: 'grid', gap: 5 }}>{items.map((b, i) => <li key={i} style={{ lineHeight: 1.6 }}>{b}</li>)}</ul>
}

function SummaryView({ d }: { d: Summary }) {
  return (
    <div style={{ fontSize: 14, color: 'var(--ink)' }}>
      {d.tldr && <div style={{ background: 'var(--turq-50)', border: '1px solid var(--turq-100)', borderRadius: 14, padding: '12px 16px', marginBottom: 14, lineHeight: 1.65 }}><b>L’essentiel — </b>{d.tldr}</div>}
      {arr<{ heading?: string; bullets?: string[] }>(d.sections).map((s, i) => (
        <div key={i} style={{ marginBottom: 14 }}>
          <h3 style={{ fontSize: 15, color: 'var(--orange-700)', marginBottom: 6 }}>{s.heading}</h3>
          <Bullets items={arr<string>(s.bullets)} />
        </div>
      ))}
    </div>
  )
}

function QuizView({ d }: { d: QuizData }) {
  const qs = arr<NonNullable<QuizData['questions']>[number]>(d.questions)
  const [picked, setPicked] = useState<Record<number, number>>({})
  const answered = Object.keys(picked).length
  const score = qs.reduce((n, q, i) => n + (picked[i] === q.answer ? 1 : 0), 0)
  const finished = useRef(false)
  useEffect(() => {
    if (qs.length && answered === qs.length && !finished.current) {
      finished.current = true
      award('quiz_complete')
      if (score === qs.length) { award('quiz_perfect'); confetti({ count: 110 }) }
      else if (score / qs.length >= 0.6) confetti({ count: 50 })
    }
    if (answered === 0) finished.current = false
  }, [answered]) // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (i: number, k: number, right: boolean) => {
    setPicked(p => ({ ...p, [i]: k }))
    if (right) award('quiz_correct')
  }
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
        <div style={{ fontWeight: 700 }}>{d.title}</div>
        <div style={{ fontSize: 13, color: 'var(--ink-mut)' }}>
          {answered}/{qs.length} répondu{answered > 1 ? 'es' : 'e'} · Score <b style={{ color: 'var(--turq-700)' }}>{score}/{answered || 0}</b>
          {answered > 0 && <button style={{ ...btnGhost, marginLeft: 10, padding: '4px 10px' }} onClick={() => setPicked({})}>Recommencer</button>}
        </div>
      </div>
      <div style={{ display: 'grid', gap: 12 }}>
        {qs.map((q, i) => {
          const done = picked[i] !== undefined
          return (
            <div key={i} style={{ border: '1px solid var(--line)', borderRadius: 14, padding: '14px 16px', background: 'var(--surface)' }}>
              <div style={{ fontWeight: 700, marginBottom: 10, lineHeight: 1.5 }}>{i + 1}. {q.q}</div>
              <div style={{ display: 'grid', gap: 6 }}>
                {arr<string>(q.choices).map((c, k) => {
                  const isRight = k === q.answer
                  const isPick = picked[i] === k
                  let bg = 'var(--surface)', border = 'var(--line)', color = 'var(--ink)'
                  if (done && isRight) { bg = 'var(--turq-50)'; border = 'var(--turq)'; color = 'var(--turq-900)' }
                  else if (done && isPick) { bg = 'var(--orange-50)'; border = 'var(--orange)'; color = 'var(--orange-700)' }
                  return (
                    <button key={k} disabled={done} onClick={() => pick(i, k, k === q.answer)} style={{
                      textAlign: 'left', padding: '9px 12px', borderRadius: 10, border: `1.5px solid ${border}`, background: bg, color,
                      fontSize: 13.5, cursor: done ? 'default' : 'pointer', fontFamily: 'inherit',
                    }}><b>{'ABCD'[k]}.</b> {c}</button>
                  )
                })}
              </div>
              {done && (
                <div style={{ marginTop: 10, fontSize: 13, lineHeight: 1.6, color: 'var(--ink-mut)' }}>
                  <b style={{ color: picked[i] === q.answer ? 'var(--turq-700)' : 'var(--orange-700)' }}>{picked[i] === q.answer ? 'Bonne réponse. ' : 'Pas tout à fait. '}</b>{q.explanation}
                </div>
              )}
            </div>
          )
        })}
      </div>
      {answered === qs.length && qs.length > 0 && (
        <div style={{ marginTop: 14, padding: '14px 16px', borderRadius: 14, background: 'var(--gold-50)', border: '1px solid var(--gold-100)', fontWeight: 700 }}>
          Résultat final : {score}/{qs.length}. {score / qs.length >= 0.8 ? 'Très bien.' : score / qs.length >= 0.5 ? 'Relisez les points manqués.' : 'Relisez le résumé puis réessayez.'}
        </div>
      )}
    </div>
  )
}

function FlashView({ d }: { d: CardsData }) {
  const cards = arr<{ front: string; back: string }>(d.cards)
  const [i, setI] = useState(0)
  const [flip, setFlip] = useState(false)
  const seen = useRef<Set<number>>(new Set())
  if (!cards.length) return null
  const c = cards[Math.min(i, cards.length - 1)]
  const go = (n: number) => { setFlip(false); setI((i + n + cards.length) % cards.length) }
  const toggle = () => { if (!flip && !seen.current.has(i)) { seen.current.add(i); award('card_flip') } setFlip(f => !f) }
  return (
    <div style={{ maxWidth: 520, margin: '0 auto', textAlign: 'center' }}>
      <div onClick={() => toggle()} role="button" tabIndex={0} onKeyDown={e => { if (e.key === ' ' || e.key === 'Enter') toggle() }}
        style={{ minHeight: 220, borderRadius: 16, padding: '2rem', cursor: 'pointer', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
          background: flip ? '#1E7F74' : '#D4A24C', color: flip ? '#fff' : '#0F2237' }}>
        <div style={{ fontSize: 13, opacity: .8, marginBottom: 12 }}>{flip ? 'Réponse' : 'Question'}</div>
        <div style={{ fontSize: 19, fontWeight: 700, lineHeight: 1.4, fontFamily: 'var(--serif)' }}>{flip ? c.back : c.front}</div>
        <div style={{ fontSize: 13, opacity: .8, marginTop: 16 }}>Touchez la carte pour la retourner</div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, marginTop: 14 }}>
        <button style={btnGhost} onClick={() => go(-1)}>Précédente</button>
        <span style={{ fontSize: 13, color: 'var(--ink-mut)' }}>{i + 1} / {cards.length}</span>
        <button style={btnGhost} onClick={() => go(1)}>Suivante</button>
      </div>
    </div>
  )
}

function SheetView({ d }: { d: SheetData }) {
  const Sec = ({ t, items }: { t: string; items?: string[] }) => arr<string>(items).length
    ? <div style={{ marginBottom: 14 }}><h3 style={{ fontSize: 15, color: 'var(--orange-700)', marginBottom: 6 }}>{t}</h3><Bullets items={arr<string>(items)} /></div> : null
  return (
    <div style={{ fontSize: 14 }}>
      <Sec t="Objectifs" items={d.objectives} />
      <Sec t="Points clés" items={d.keyPoints} />
      {arr(d.definitions).length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <h3 style={{ fontSize: 15, color: 'var(--orange-700)', marginBottom: 6 }}>Définitions</h3>
          <div style={{ display: 'grid', gap: 6 }}>
            {arr<{ term: string; definition: string }>(d.definitions).map((x, i) => <div key={i} style={{ lineHeight: 1.6 }}><b>{x.term}</b> : {x.definition}</div>)}
          </div>
        </div>
      )}
      <Sec t="Exemples" items={d.examples} />
      {arr(d.remember).length > 0 && (
        <div style={{ background: 'var(--gold-50)', border: '1px solid var(--gold-100)', borderRadius: 14, padding: '12px 16px', marginBottom: 14 }}>
          <b>À retenir absolument</b><Bullets items={arr<string>(d.remember)} />
        </div>
      )}
      <Sec t="Auto-évaluation" items={d.selfCheck} />
    </div>
  )
}

function FaqView({ d }: { d: FaqData }) {
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      {arr<{ q: string; a: string }>(d.items).map((x, i) => (
        <details key={i} style={{ border: '1px solid var(--line)', borderRadius: 12, padding: '10px 14px' }}>
          <summary style={{ fontWeight: 700, cursor: 'pointer', lineHeight: 1.5 }}>{x.q}</summary>
          <p style={{ marginTop: 8, fontSize: 13.5, lineHeight: 1.65, color: 'var(--ink-mut)' }}>{x.a}</p>
        </details>
      ))}
    </div>
  )
}

