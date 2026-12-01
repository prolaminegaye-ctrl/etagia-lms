'use client'
import { useRef, useState } from 'react'
import MindMap from '@/components/ia/MindMap'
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

const TABS: { id: Tab; icon: string; label: string; hint: string }[] = [
  { id: 'chat',       icon: '💬', label: 'Discussion',    hint: 'Posez vos questions à vos documents' },
  { id: 'summary',    icon: '📝', label: 'Résumé',        hint: "L'essentiel en quelques minutes" },
  { id: 'quiz',       icon: '🎯', label: 'Quiz',          hint: 'Testez-vous, correction immédiate' },
  { id: 'mindmap',    icon: '🧭', label: 'Carte mentale', hint: "Visualisez l'ensemble du cours" },
  { id: 'flashcards', icon: '🗂️', label: 'Cartes',        hint: 'Mémorisez recto/verso' },
  { id: 'sheet',      icon: '📄', label: 'Fiche',         hint: "Fiche apprenante à imprimer" },
  { id: 'faq',        icon: '❓', label: 'FAQ',           hint: 'Les questions qu\'on se pose' },
]

const SUGGESTIONS = [
  'Explique-moi les notions principales comme si j’avais 15 ans',
  'Quelles sont les 5 idées à retenir absolument ?',
  'Donne-moi un exemple concret tiré de la vie au Sénégal ou en Côte d’Ivoire',
  'Quelles questions pourraient tomber à l’examen ?',
]

const card: React.CSSProperties = { background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 18, boxShadow: 'var(--sh-1)' }
const btnPrimary: React.CSSProperties = { background: 'var(--grad-signature)', color: '#fff', border: 'none', borderRadius: 999, padding: '10px 20px', fontWeight: 700, fontSize: 13.5, cursor: 'pointer', boxShadow: 'var(--sh-1)' }
const btnGhost: React.CSSProperties = { background: 'var(--surface)', color: 'var(--ink-mut)', border: '1px solid var(--line)', borderRadius: 999, padding: '8px 14px', fontWeight: 600, fontSize: 12.5, cursor: 'pointer' }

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
    if (added.length) { setSources(prev => [...prev, ...added]); setOutputs({}); setMessages([]) }
    if (fileRef.current) fileRef.current.value = ''
  }

  function addPasted() {
    if (!pasteText.trim()) return
    if (sources.length >= MAX_SOURCES) { setError(`Maximum ${MAX_SOURCES} documents à la fois.`); return }
    setSources(prev => [...prev, pastedSource(pasteTitle, pasteText)])
    setOutputs({}); setMessages([]); setPasteText(''); setPasteTitle(''); setPasteOpen(false); setError(null)
  }

  function removeSource(id: string) {
    setSources(prev => prev.filter(s => s.id !== id))
    setOutputs({}); setMessages([])
  }

  async function call(body: Record<string, unknown>) {
    const res = await fetch('/api/study-studio', {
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
        .stu-tab { transition: all .15s; }
        .stu-tab:hover { transform: translateY(-1px); }
      `}</style>

      {/* ── En-tête ── */}
      <div style={{ borderRadius: 24, padding: '1.75rem 2rem', marginBottom: '1.25rem', background: 'var(--grad-ia)', color: '#fff', position: 'relative', overflow: 'hidden', boxShadow: '0 8px 32px rgba(15,182,204,.25)' }}>
        <div style={{ position: 'absolute', top: -70, right: -40, width: 240, height: 240, borderRadius: '50%', background: 'rgba(255,255,255,.1)' }} />
        <div style={{ position: 'relative' }}>
          <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: 2, textTransform: 'uppercase', opacity: .8 }}>Intelligence artificielle · Apprentissage</div>
          <h1 style={{ color: '#fff', fontSize: '1.75rem', margin: '6px 0' }}>Studio d’étude</h1>
          <p style={{ maxWidth: 640, fontSize: 14, lineHeight: 1.6, opacity: .92 }}>
            Déposez vos cours, polycopiés ou PDF. Posez des questions, obtenez un résumé, un quiz interactif, une carte mentale ou une fiche de révision — tout est tiré de <b>vos</b> documents, et exportable en PDF.
          </p>
        </div>
      </div>

      <div className="studio-grid">
        {/* ── Colonne Sources ── */}
        <aside style={{ ...card, padding: '1.1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: 1.4, textTransform: 'uppercase', color: 'var(--turq-700)' }}>Sources ({sources.length}/{MAX_SOURCES})</div>
          </div>

          <input ref={fileRef} type="file" accept={ACCEPT} multiple hidden onChange={e => addFiles(e.target.files)} />
          <div
            onClick={() => fileRef.current?.click()}
            onDragOver={e => e.preventDefault()}
            onDrop={e => { e.preventDefault(); addFiles(e.dataTransfer.files) }}
            role="button" tabIndex={0}
            onKeyDown={e => { if (e.key === 'Enter') fileRef.current?.click() }}
            style={{ border: '2px dashed var(--turq-300)', background: 'var(--turq-50)', borderRadius: 14, padding: '1.1rem .8rem', textAlign: 'center', cursor: 'pointer' }}
          >
            <div style={{ fontSize: 26 }}>📥</div>
            <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--turq-900)', marginTop: 4 }}>Déposer un document</div>
            <div style={{ fontSize: 11.5, color: 'var(--ink-mut)', marginTop: 2 }}>PDF, Word, .txt, .md, .csv</div>
          </div>

          <button style={{ ...btnGhost, width: '100%', marginTop: 8 }} onClick={() => setPasteOpen(v => !v)}>✍️ Coller du texte</button>
          {pasteOpen && (
            <div style={{ marginTop: 8, display: 'grid', gap: 6 }}>
              <input value={pasteTitle} onChange={e => setPasteTitle(e.target.value)} placeholder="Titre (facultatif)" style={{ padding: '8px 10px', fontSize: 13 }} />
              <textarea value={pasteText} onChange={e => setPasteText(e.target.value)} placeholder="Collez ici votre cours ou vos notes…" style={{ padding: '8px 10px', fontSize: 13, minHeight: 110, resize: 'vertical' }} />
              <button style={btnPrimary} onClick={addPasted} disabled={!pasteText.trim()}>Ajouter</button>
            </div>
          )}

          <div style={{ marginTop: 12, display: 'grid', gap: 6 }}>
            {sources.map(s => (
              <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', border: '1px solid var(--line)', borderRadius: 12, background: 'var(--gold-50)' }}>
                <span style={{ fontSize: 16 }}>{s.kind === 'pdf' ? '📕' : '📄'}</span>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.name}</div>
                  <div style={{ fontSize: 10.5, color: 'var(--ink-soft)' }}>{s.kind === 'pdf' ? `${(s.size / 1024).toFixed(0)} Ko` : `${s.size.toLocaleString('fr-FR')} caractères`}</div>
                </div>
                <button onClick={() => removeSource(s.id)} aria-label={`Retirer ${s.name}`} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--ink-soft)', fontSize: 15 }}>✕</button>
              </div>
            ))}
          </div>

          {ready && (
            <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--line)', display: 'grid', gap: 8 }}>
              <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-soft)', textTransform: 'uppercase', letterSpacing: .6 }}>Se concentrer sur (facultatif)</label>
              <input value={focus} onChange={e => setFocus(e.target.value)} placeholder="ex : chapitre 2, les fractions…" style={{ padding: '8px 10px', fontSize: 13 }} />
              <div style={{ display: 'flex', gap: 8 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-soft)' }}>Éléments</label>
                  <select value={count} onChange={e => setCount(Number(e.target.value))} style={{ width: '100%', padding: '7px 8px', fontSize: 13 }}>
                    {[5, 8, 10, 15, 20].map(n => <option key={n} value={n}>{n}</option>)}
                  </select>
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-soft)' }}>Difficulté</label>
                  <select value={level} onChange={e => setLevel(e.target.value as typeof level)} style={{ width: '100%', padding: '7px 8px', fontSize: 13 }}>
                    <option value="facile">Facile</option><option value="moyen">Moyen</option><option value="difficile">Difficile</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          <p style={{ marginTop: 14, fontSize: 11, lineHeight: 1.5, color: 'var(--ink-soft)' }}>
            🔒 Vos documents ne sont pas enregistrés sur nos serveurs : ils sont envoyés au service d’IA le temps de la réponse. Évitez d’y déposer des données personnelles sensibles.
          </p>
        </aside>

        {/* ── Zone de travail ── */}
        <section style={{ minWidth: 0 }}>
          <div role="tablist" style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
            {TABS.map(t => (
              <button key={t.id} role="tab" aria-selected={tab === t.id} className="stu-tab" onClick={() => setTab(t.id)} style={{
                padding: '8px 14px', borderRadius: 999, border: tab === t.id ? 'none' : '1px solid var(--line)', cursor: 'pointer',
                fontWeight: 700, fontSize: 12.5,
                background: tab === t.id ? 'var(--grad-signature)' : 'var(--surface)', color: tab === t.id ? '#fff' : 'var(--ink-mut)',
                boxShadow: tab === t.id ? '0 4px 14px rgba(240,137,74,.3)' : 'var(--sh-1)',
              }}>{t.icon} {t.label}</button>
            ))}
          </div>

          <div style={{ ...card, padding: '1.4rem', minHeight: 420 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
              <div>
                <h2 style={{ fontSize: 18 }}>{current.icon} {current.label}</h2>
                <div style={{ fontSize: 12.5, color: 'var(--ink-mut)' }}>{current.hint}</div>
              </div>
              {hasOutput && (
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {(tab === 'summary' && outputs.summary) && (
                    speech.supported && (speech.speaking
                      ? <button style={btnGhost} onClick={speech.stop}>⏹ Arrêter</button>
                      : <button style={btnGhost} onClick={() => speech.speak(`${outputs.summary?.tldr ?? ''} ${arr<{ heading?: string; bullets?: string[] }>(outputs.summary?.sections).map(s => `${s.heading}. ${arr<string>(s.bullets).join('. ')}`).join(' ')}`)}>🔊 Écouter</button>)
                  )}
                  {tab === 'quiz' && <button style={btnGhost} onClick={() => exportCurrent(false)}>🖨 Imprimer sans corrigé</button>}
                  <button style={btnGhost} onClick={() => exportCurrent(true)}>🖨 Imprimer / PDF{tab === 'quiz' ? ' avec corrigé' : ''}</button>
                </div>
              )}
            </div>

            {!ready && (
              <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--ink-mut)' }}>
                <div style={{ fontSize: 44 }}>📚</div>
                <h3 style={{ margin: '10px 0 6px', color: 'var(--ink)' }}>Commencez par ajouter un document</h3>
                <p style={{ fontSize: 13.5, maxWidth: 420, margin: '0 auto', lineHeight: 1.6 }}>Un cours en PDF, un polycopié Word ou du texte collé : le Studio s’en sert pour répondre, résumer et vous faire réviser.</p>
              </div>
            )}

            {error && (
              <div style={{ marginBottom: 12, padding: '10px 14px', background: 'var(--orange-50)', border: '1px solid var(--orange-100)', color: 'var(--orange-700)', borderRadius: 12, fontSize: 13 }}>⚠️ {error}</div>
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
                        background: m.role === 'user' ? 'var(--turq)' : 'var(--gold-50)', color: m.role === 'user' ? '#fff' : 'var(--ink)',
                        border: m.role === 'user' ? 'none' : '1px solid var(--line)',
                      }}>
                        {m.text}
                        {m.role === 'assistant' && speech.supported && (
                          <div style={{ marginTop: 6 }}>
                            <button style={{ ...btnGhost, padding: '3px 10px', fontSize: 11.5 }} onClick={() => (speech.speaking ? speech.stop() : speech.speak(m.text))}>{speech.speaking ? '⏹' : '🔊 Écouter'}</button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  {busy === 'chat' && <div style={{ color: 'var(--ink-soft)', fontSize: 13 }}>✦ Lecture de vos documents…</div>}
                </div>
                <form onSubmit={e => { e.preventDefault(); send(input) }} style={{ display: 'flex', gap: 8 }}>
                  <input value={input} onChange={e => setInput(e.target.value)} placeholder="Posez une question sur vos documents…" style={{ flex: 1, padding: '12px 16px', borderRadius: 999, fontSize: 14 }} />
                  <button type="submit" style={btnPrimary} disabled={!input.trim() || busy !== null}>Envoyer →</button>
                </form>
              </div>
            )}

            {/* Contenus générés */}
            {ready && tab !== 'chat' && (
              <div>
                <button style={{ ...btnPrimary, opacity: busy ? .7 : 1, display: 'inline-flex', alignItems: 'center', gap: 8 }} onClick={() => generate(tab)} disabled={busy !== null}>
                  {busy === tab
                    ? <><span style={{ width: 13, height: 13, border: '2px solid rgba(255,255,255,.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'etgSpin2 .7s linear infinite', display: 'inline-block' }} /> Génération…</>
                    : outputs[tab] ? '↻ Régénérer' : `✨ Générer ${current.label.toLowerCase()}`}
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
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
        <div style={{ fontWeight: 700 }}>{d.title}</div>
        <div style={{ fontSize: 13, color: 'var(--ink-mut)' }}>
          {answered}/{qs.length} répondu{answered > 1 ? 'es' : 'e'} · Score <b style={{ color: 'var(--turq-700)' }}>{score}/{answered || 0}</b>
          {answered > 0 && <button style={{ ...btnGhost, marginLeft: 10, padding: '4px 10px' }} onClick={() => setPicked({})}>↺ Recommencer</button>}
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
                    <button key={k} disabled={done} onClick={() => setPicked(p => ({ ...p, [i]: k }))} style={{
                      textAlign: 'left', padding: '9px 12px', borderRadius: 10, border: `1.5px solid ${border}`, background: bg, color,
                      fontSize: 13.5, cursor: done ? 'default' : 'pointer', fontFamily: 'inherit',
                    }}><b>{'ABCD'[k]}.</b> {c}</button>
                  )
                })}
              </div>
              {done && (
                <div style={{ marginTop: 10, fontSize: 13, lineHeight: 1.6, color: 'var(--ink-mut)' }}>
                  <b style={{ color: picked[i] === q.answer ? 'var(--turq-700)' : 'var(--orange-700)' }}>{picked[i] === q.answer ? '✓ Bonne réponse. ' : '✗ Pas tout à fait. '}</b>{q.explanation}
                </div>
              )}
            </div>
          )
        })}
      </div>
      {answered === qs.length && qs.length > 0 && (
        <div style={{ marginTop: 14, padding: '14px 16px', borderRadius: 14, background: 'var(--gold-50)', border: '1px solid var(--gold-100)', fontWeight: 700 }}>
          🎉 Résultat final : {score}/{qs.length} — {score / qs.length >= 0.8 ? 'excellent travail !' : score / qs.length >= 0.5 ? 'bien, relisez les points manqués.' : 'continuez, relisez le résumé puis réessayez.'}
        </div>
      )}
    </div>
  )
}

function FlashView({ d }: { d: CardsData }) {
  const cards = arr<{ front: string; back: string }>(d.cards)
  const [i, setI] = useState(0)
  const [flip, setFlip] = useState(false)
  if (!cards.length) return null
  const c = cards[Math.min(i, cards.length - 1)]
  const go = (n: number) => { setFlip(false); setI((i + n + cards.length) % cards.length) }
  return (
    <div style={{ maxWidth: 520, margin: '0 auto', textAlign: 'center' }}>
      <div onClick={() => setFlip(f => !f)} role="button" tabIndex={0} onKeyDown={e => { if (e.key === ' ' || e.key === 'Enter') setFlip(f => !f) }}
        style={{ minHeight: 220, borderRadius: 22, padding: '2rem', cursor: 'pointer', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
          background: flip ? 'var(--grad-ia)' : 'var(--grad-energie)', color: '#fff', boxShadow: 'var(--sh-2)' }}>
        <div style={{ fontSize: 10.5, fontWeight: 800, letterSpacing: 2, textTransform: 'uppercase', opacity: .85, marginBottom: 10 }}>{flip ? 'Réponse' : 'Question'}</div>
        <div style={{ fontSize: 19, fontWeight: 700, lineHeight: 1.4, fontFamily: 'var(--serif)' }}>{flip ? c.back : c.front}</div>
        <div style={{ fontSize: 11.5, opacity: .8, marginTop: 14 }}>Touchez la carte pour la retourner</div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, marginTop: 14 }}>
        <button style={btnGhost} onClick={() => go(-1)}>← Précédente</button>
        <span style={{ fontSize: 13, color: 'var(--ink-mut)' }}>{i + 1} / {cards.length}</span>
        <button style={btnGhost} onClick={() => go(1)}>Suivante →</button>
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

