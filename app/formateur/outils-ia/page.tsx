'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  CalendarDays, Hammer, BookText, ListChecks, FileText, Table2, MessageSquareText, ReceiptText, PencilLine, Shapes, Mail,
  Printer, Copy, Check, Download, RotateCcw, X, Search, Upload, FileType2, History, FileDown, Sparkles, Library, Route, Target, Gauge, type LucideIcon,
} from 'lucide-react'
import { printHtml, textToHtml, downloadText, slug, parseTable } from '@/lib/ia/export'
import { textToDocx, downloadBlob } from '@/lib/ia/docx'
import { ACCEPT, MAX_SOURCES, readSource, type StudioSource } from '@/lib/ia/readers'

type ToolId =
  | 'lesson-plan' | 'project' | 'reading-text'
  | 'quiz' | 'exam' | 'rubric' | 'feedback' | 'report-comment'
  | 'worksheet' | 'differentiation'
  | 'parent-message'
  | 'sequence' | 'bloom' | 'kirkpatrick'

type Tool = {
  id: ToolId; icon: LucideIcon; label: string; desc: string
  subjectLabel?: string; subjectPlaceholder?: string
  noSubject?: boolean
  source?: { label: string; placeholder: string }
  duration?: string[]; durationLabel?: string; count?: { label: string; options: string[]; def: string }
  points?: boolean; classSize?: boolean
  extra?: { label: string; placeholder: string }
}

const GOLD = '#D4A24C', NAVY = '#0F2237'

const CATEGORIES: { id: string; title: string; subtitle: string; color: string; ink: string; tools: Tool[] }[] = [
  {
    id: 'concevoir', title: 'Concevoir', subtitle: 'Ingénierie pédagogique : déroulé, objectifs et alignement', color: '#8A6212', ink: '#fff',
    tools: [
      { id: 'sequence', icon: Route, label: 'Déroulé pédagogique', desc: 'Scénario minuté en tableau : phases, activités, méthodes, supports et évaluation. Exportable.', duration: ['1h', '2h', '3h', '1 jour', '2 jours'], durationLabel: 'Durée totale', classSize: true, extra: { label: 'Objectif ou contenu à traiter', placeholder: 'ex : initier les apprenants à la gestion de stock, avec un jeu de rôle…' } },
      { id: 'bloom', icon: Target, label: 'Objectifs et alignement (Bloom)', desc: 'Objectifs selon la taxonomie de Bloom, puis tableau d’alignement objectifs, activités et évaluation.', subjectLabel: 'Thème ou compétence visée', subjectPlaceholder: 'ex : calculer et comparer des fractions', extra: { label: 'Public, prérequis, contexte', placeholder: 'ex : 3e, classe de 60, sans photocopies…' } },
    ],
  },
  {
    id: 'preparer', title: 'Préparer', subtitle: 'Séances, projets et supports de lecture', color: GOLD, ink: NAVY,
    tools: [
      { id: 'lesson-plan', icon: CalendarDays, label: 'Plan de séance', desc: "Déroulé minuté : accroche, développement, application, synthèse.", duration: ['30 min', '45 min', '1h', '1h30', '2h'], classSize: true },
      { id: 'project', icon: Hammer, label: 'Projet pédagogique', desc: 'Un projet ancré dans la vie locale, réalisable sans numérique.', duration: ['1 semaine', '2 semaines', '1 mois'], classSize: true },
      { id: 'reading-text', icon: BookText, label: 'Texte de lecture à 3 niveaux', desc: 'Version accessible, standard et avancée, avec vocabulaire et questions.', count: { label: 'Longueur (mots)', options: ['150', '200', '300', '400'], def: '200' } },
    ],
  },
  {
    id: 'evaluer', title: 'Évaluer', subtitle: 'Quiz, sujets, grilles et retours', color: '#1E7F74', ink: '#fff',
    tools: [
      { id: 'quiz', icon: ListChecks, label: 'Quiz / QCM express', desc: 'QCM ancrés dans des situations locales, avec corrigé.', count: { label: 'Nombre de questions', options: ['5', '8', '10', '15'], def: '8' } },
      { id: 'exam', icon: FileText, label: "Sujet d'évaluation", desc: 'Devoir ou composition avec barème détaillé et corrigé.', duration: ['1h', '2h', '3h', '4h'], points: true },
      { id: 'kirkpatrick', icon: Gauge, label: 'Évaluation Kirkpatrick', desc: 'Dispositif d’évaluation d’une formation en 4 niveaux : réaction, apprentissage, comportement, résultats.', subjectLabel: 'Formation à évaluer', subjectPlaceholder: 'ex : formation des enseignants à la pédagogie active', duration: ['1 mois', '3 mois', '6 mois', '12 mois'], durationLabel: 'Horizon de suivi', extra: { label: 'Objectifs et contexte', placeholder: 'ex : 20 enseignants, 3 jours, résultats attendus en classe…' } },
      { id: 'rubric', icon: Table2, label: "Grille d'évaluation", desc: 'Critères, barème et niveaux de maîtrise observables.', points: true },
      { id: 'feedback', icon: MessageSquareText, label: 'Feedback sur une copie', desc: 'Réussites, pistes et prochaine étape à partir du travail d’un apprenant.', source: { label: "Travail de l'apprenant *", placeholder: "Collez ici la copie, le paragraphe ou la réponse de l'apprenant…" }, points: true },
      { id: 'report-comment', icon: ReceiptText, label: 'Appréciations de bulletin', desc: 'Des appréciations nuancées et jamais répétitives.', count: { label: "Nombre d'appréciations", options: ['1', '3', '5', '8'], def: '3' }, extra: { label: "Profil ou observations sur l'apprenant", placeholder: "ex : participe peu à l'oral mais très soigneux, progrès en calcul…" } },
    ],
  },
  {
    id: 'differencier', title: 'Différencier', subtitle: 'Un même contenu pour des niveaux variés', color: '#C65D47', ink: '#fff',
    tools: [
      { id: 'worksheet', icon: PencilLine, label: "Fiche d'exercices", desc: '3 paliers de difficulté et corrigé, pour des niveaux hétérogènes.', classSize: true },
      { id: 'differentiation', icon: Shapes, label: 'Adapter un texte', desc: 'Simplifiez ou enrichissez un texte sans changer les notions clés.', noSubject: true, source: { label: 'Texte ou exercice à adapter *', placeholder: "Collez ici le texte, l'énoncé ou l'exercice à décliner en 3 niveaux…" }, classSize: true },
    ],
  },
  {
    id: 'communiquer', title: 'Communiquer', subtitle: 'Familles et partenaires éducatifs', color: '#2B4A7A', ink: '#fff',
    tools: [
      { id: 'parent-message', icon: Mail, label: 'Message aux parents', desc: 'Version courte (WhatsApp, SMS) et version complète.', subjectLabel: 'Objet du message', subjectPlaceholder: 'ex : réunion de rentrée, absences répétées, sortie scolaire…' },
    ],
  },
]

const ALL = CATEGORIES.flatMap(c => c.tools.map(t => ({ ...t, color: c.color, ink: c.ink, cat: c.title })))
type FullTool = (typeof ALL)[number]

const NIVEAUX = ['Primaire (CP-CM2)', 'Collège (6e-3e)', 'Lycée (2nde-Term.)', 'Formation professionnelle', 'Université']
const PAYS = ['Sénégal', "Côte d'Ivoire", 'Cameroun', 'Bénin', 'Mali', 'Burkina Faso', 'Togo', 'RD Congo', 'Congo', 'Gabon', 'Niger', 'Guinée', 'Autre / non précisé']

type HistoryItem = { id: string; tool: ToolId; title: string; date: string; text: string }
const HKEY = 'etagia_atelier_history_v1'
const DKEY = 'etagia_atelier_docs_v1'

const lbl: React.CSSProperties = { fontSize: 13, color: 'var(--ink-mut)', display: 'block', marginBottom: 6, fontWeight: 500 }
const btnGold: React.CSSProperties = { background: GOLD, color: NAVY, border: 'none', borderRadius: 10, padding: '12px 24px', fontWeight: 600, fontSize: 15, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 8 }
const btnGhost: React.CSSProperties = { background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 8, padding: '8px 12px', color: 'var(--ink-mut)', fontSize: 14, cursor: 'pointer', fontWeight: 500, display: 'inline-flex', alignItems: 'center', gap: 8 }

// ── Rendu du texte structuré (# / ## / - / **gras**) sans dangerouslySetInnerHTML ──
function ResultView({ text }: { text: string }) {
  const inline = (s: string) => s.split(/(\*\*[^*]+\*\*)/g).map((p, i) =>
    p.startsWith('**') && p.endsWith('**') ? <strong key={i}>{p.slice(2, -2)}</strong> : <span key={i}>{p}</span>)
  const lines = text.split('\n')
  const nodes: React.ReactNode[] = []
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (line.trimStart().startsWith('|')) {
      const block: string[] = []
      while (i < lines.length && lines[i].trimStart().startsWith('|')) { block.push(lines[i]); i++ }
      i--
      const rows = parseTable(block)
      if (rows.length) nodes.push(
        <div key={i} style={{ overflowX: 'auto', margin: '12px 0 16px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14, minWidth: 560 }}>
            <thead><tr>{rows[0].map((c, k) => <th key={k} style={{ background: '#F3E7C8', color: NAVY, textAlign: 'left', padding: '8px 10px', border: '1px solid #E4D9BD', fontWeight: 600, whiteSpace: 'nowrap' }}>{inline(c)}</th>)}</tr></thead>
            <tbody>{rows.slice(1).map((r, k) => <tr key={k}>{r.map((c, j) => <td key={j} style={{ padding: '8px 10px', border: '1px solid #E4D9BD', verticalAlign: 'top', lineHeight: 1.5 }}>{inline(c)}</td>)}</tr>)}</tbody>
          </table>
        </div>)
      continue
    }
    if (line.startsWith('# ')) nodes.push(<h2 key={i} style={{ fontSize: 24, fontWeight: 500, margin: '24px 0 8px', color: NAVY }}>{inline(line.slice(2))}</h2>)
    else if (line.startsWith('## ')) nodes.push(<h3 key={i} style={{ fontSize: 17, fontWeight: 600, margin: '20px 0 6px', color: '#8A6212', fontFamily: 'var(--sans)', letterSpacing: 0 }}>{inline(line.slice(3))}</h3>)
    else if (line.startsWith('- ')) nodes.push(<div key={i} style={{ paddingLeft: 18, marginBottom: 4, position: 'relative' }}><span style={{ position: 'absolute', left: 4, color: GOLD }}>•</span>{inline(line.slice(2))}</div>)
    else if (!line.trim()) nodes.push(<div key={i} style={{ height: 6 }} />)
    else nodes.push(<p key={i} style={{ margin: '4px 0' }}>{inline(line)}</p>)
  }
  return <div style={{ fontFamily: 'var(--sans)', color: 'var(--ink)', lineHeight: 1.75, fontSize: 15 }}>{nodes}</div>
}

export default function AtelierBaobabPage() {
  const [active, setActive] = useState<ToolId | null>(null)
  const [query, setQuery] = useState('')
  const [subject, setSubject] = useState('')
  const [level, setLevel] = useState(NIVEAUX[0])
  const [country, setCountry] = useState(PAYS[0])
  const [classSize, setClassSize] = useState('')
  const [duration, setDuration] = useState('')
  const [count, setCount] = useState('')
  const [points, setPoints] = useState('20')
  const [extra, setExtra] = useState('')
  const [sourceText, setSourceText] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [docs, setDocs] = useState<StudioSource[]>([])
  const [useDocs, setUseDocs] = useState(true)
  const [history, setHistory] = useState<HistoryItem[]>([])
  const fileRef = useRef<HTMLInputElement>(null)
  const resultRef = useRef<HTMLDivElement>(null)

  // Lien direct : /formateur/outils-ia?tool=bloom ouvre l'outil correspondant.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('tool')
    const t = ALL.find(x => x.id === id)
    if (t) openTool(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Bibliothèque et historique conservés dans ce navigateur (rien n'est envoyé au serveur avant « Générer »).
  useEffect(() => {
    try {
      const h = JSON.parse(localStorage.getItem(HKEY) ?? '[]'); if (Array.isArray(h)) setHistory(h)
      const d = JSON.parse(localStorage.getItem(DKEY) ?? '[]'); if (Array.isArray(d)) setDocs(d)
    } catch { /* stockage indisponible */ }
  }, [])
  const persistDocs = (next: StudioSource[]) => {
    setDocs(next)
    try { localStorage.setItem(DKEY, JSON.stringify(next.filter(d => d.kind === 'text' && d.size < 150_000))) } catch { /* quota */ }
  }
  const persistHistory = (next: HistoryItem[]) => {
    setHistory(next)
    try { localStorage.setItem(HKEY, JSON.stringify(next)) } catch { /* quota */ }
  }

  const tool = ALL.find(t => t.id === active) ?? null
  const needsSource = Boolean(tool?.source)
  const pdfBytes = docs.filter(d => d.kind === 'pdf').reduce((n, d) => n + d.size, 0)

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase()
    return CATEGORIES.map(c => ({ ...c, tools: c.tools.filter(t => !q || t.label.toLowerCase().includes(q) || t.desc.toLowerCase().includes(q)) })).filter(c => c.tools.length)
  }, [query])

  function openTool(t: FullTool) {
    setActive(t.id); setResult(null); setError(null)
    setDuration(t.duration?.[Math.min(2, t.duration.length - 1)] ?? '')
    setCount(t.count?.def ?? '')
  }

  async function addFiles(files: FileList | null) {
    if (!files) return
    setError(null)
    let bytes = pdfBytes
    const added: StudioSource[] = []
    for (const f of Array.from(files)) {
      if (docs.length + added.length >= MAX_SOURCES) { setError(`Maximum ${MAX_SOURCES} documents.`); break }
      try { const s = await readSource(f, bytes); if (s.kind === 'pdf') bytes += s.size; added.push(s) }
      catch (e) { setError(e instanceof Error ? e.message : String(e)) }
    }
    if (added.length) persistDocs([...docs, ...added])
    if (fileRef.current) fileRef.current.value = ''
  }

  async function generate() {
    if (!tool || loading || (needsSource && !sourceText.trim())) return
    setLoading(true); setError(null); setResult(null)
    try {
      const sources = useDocs ? docs.map(d => d.kind === 'pdf' ? { name: d.name, kind: 'pdf' as const, data: d.data } : { name: d.name, kind: 'text' as const, text: d.text }) : []
      const res = await fetch('/api/ai-teacher-tools', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tool: tool.id, subject, level, country, classSize, duration, count, points, extra, sourceText, sources }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data?.error || 'Erreur inconnue')
      setResult(data.result)
      const title = subject.trim() ? `${tool.label} · ${subject.trim()}` : tool.label
      persistHistory([{ id: Math.random().toString(36).slice(2), tool: tool.id, title, date: new Date().toISOString(), text: data.result }, ...history].slice(0, 10))
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally { setLoading(false) }
  }

  const title = tool ? (subject.trim() ? `${tool.label} · ${subject.trim()}` : tool.label) : ''
  async function copyResult() {
    if (!result) return
    try { await navigator.clipboard.writeText(result); setCopied(true); setTimeout(() => setCopied(false), 1800) } catch { /* presse-papiers indisponible */ }
  }
  async function exportWord() { if (result) downloadBlob(`${slug(title)}.docx`, await textToDocx(title, result)) }

  return (
    <div style={{ maxWidth: 1240 }}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        .bao-input:focus { outline: none; border-color: ${GOLD} !important; box-shadow: 0 0 0 3px rgba(212,162,76,.25); }
        .bao-row:hover { background: var(--surface-2); }
        .bao-card { transition: transform .18s ease, box-shadow .18s ease, border-color .18s ease; }
        .bao-card:hover { transform: translateY(-3px); box-shadow: 0 14px 30px rgba(15,34,55,.12); }
        .bao-grid { display: grid; grid-template-columns: 300px minmax(0, 1fr); gap: 24px; align-items: start; }
        @media (max-width: 1000px) { .bao-grid { grid-template-columns: 1fr; } .bao-side { position: static !important; } }
        @media (prefers-reduced-motion: reduce) { .bao-card { transition: none; } }
      `}</style>

      {/* En-tête */}
      <header style={{ marginBottom: 28, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div style={{ maxWidth: 700 }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: '#8A6212', display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}><span style={{ width: 28, height: 2, background: GOLD }} /> Boîte à outils IA de l’enseignant</div>
          <h1 style={{ fontSize: 38, fontWeight: 500, color: NAVY }}>Atelier Baobab</h1>
          <p style={{ marginTop: 8, fontSize: 16, lineHeight: 1.6, color: 'var(--ink-mut)' }}>
            {ALL.length} outils pour préparer, évaluer et différencier. Ajoutez vos propres documents (programme, manuel, polycopié) : les productions s’en inspirent, puis s’exportent en PDF ou en Word.
          </p>
        </div>
      </header>

      <div className="bao-grid">
        {/* ── Colonne gauche : outils, documents, historique ── */}
        <aside className="bao-side" style={{ position: 'sticky', top: 16, display: 'grid', gap: 16 }}>
          <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 16, padding: 16 }}>
            <div style={{ position: 'relative', marginBottom: 12 }}>
              <Search size={16} strokeWidth={1.75} style={{ position: 'absolute', left: 12, top: 13, color: 'var(--ink-soft)' }} aria-hidden />
              <input className="bao-input" value={query} onChange={e => setQuery(e.target.value)} placeholder="Rechercher un outil" aria-label="Rechercher un outil" style={{ width: '100%', padding: '10px 12px 10px 36px', borderRadius: 10, border: '1px solid var(--line)', fontSize: 14 }} />
            </div>
            <nav aria-label="Outils" style={{ display: 'grid', gap: 12 }}>
              {groups.map(g => (
                <div key={g.id}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink-soft)', display: 'flex', alignItems: 'center', gap: 8, margin: '4px 4px 6px' }}>
                    <span style={{ width: 8, height: 8, borderRadius: 2, background: g.color }} /> {g.title}
                  </div>
                  {g.tools.map(t => {
                    const on = active === t.id
                    return (
                      <button key={t.id} className="bao-row" onClick={() => openTool({ ...t, color: g.color, ink: g.ink, cat: g.title })} aria-current={on ? 'true' : undefined}
                        style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', textAlign: 'left', border: 'none', cursor: 'pointer', padding: '8px 10px', borderRadius: 10, marginBottom: 2, fontFamily: 'inherit', fontSize: 14, color: 'var(--ink)', fontWeight: on ? 600 : 400, background: on ? '#F6EBD3' : 'transparent', boxShadow: on ? `inset 3px 0 0 ${GOLD}` : 'none' }}>
                        <span style={{ width: 28, height: 28, borderRadius: 8, background: g.color, color: g.ink, display: 'grid', placeItems: 'center', flexShrink: 0 }}><t.icon size={16} strokeWidth={1.75} /></span>
                        {t.label}
                      </button>
                    )
                  })}
                </div>
              ))}
              {groups.length === 0 && <div style={{ fontSize: 14, color: 'var(--ink-soft)', padding: 8 }}>Aucun outil ne correspond.</div>}
            </nav>
          </div>

          {/* Documents de référence */}
          <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 16, padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <div style={{ fontWeight: 600, fontSize: 15, display: 'flex', alignItems: 'center', gap: 8 }}><Library size={16} strokeWidth={1.75} /> Mes documents</div>
              <label style={{ fontSize: 13, color: 'var(--ink-mut)', display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                <input type="checkbox" checked={useDocs} onChange={e => setUseDocs(e.target.checked)} /> Utiliser
              </label>
            </div>
            <p style={{ fontSize: 13, color: 'var(--ink-mut)', lineHeight: 1.5, marginBottom: 10 }}>Programme, manuel, polycopié : l’IA s’en sert comme référence pour chaque production.</p>
            <input ref={fileRef} type="file" accept={ACCEPT} multiple hidden onChange={e => addFiles(e.target.files)} />
            <button onClick={() => fileRef.current?.click()} style={{ ...btnGhost, width: '100%', justifyContent: 'center', borderStyle: 'dashed' }}><Upload size={16} strokeWidth={1.75} /> Ajouter un document</button>
            <div style={{ display: 'grid', gap: 6, marginTop: 10 }}>
              {docs.map(d => (
                <div key={d.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', border: '1px solid var(--line)', borderRadius: 10, opacity: useDocs ? 1 : .55 }}>
                  <FileType2 size={16} strokeWidth={1.5} color="var(--ink-soft)" />
                  <span style={{ flex: 1, minWidth: 0, fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.name}</span>
                  <button onClick={() => persistDocs(docs.filter(x => x.id !== d.id))} aria-label={`Retirer ${d.name}`} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--ink-soft)', display: 'grid' }}><X size={14} strokeWidth={1.75} /></button>
                </div>
              ))}
            </div>
            {docs.length > 0 && <p style={{ fontSize: 12, color: 'var(--ink-soft)', marginTop: 8, lineHeight: 1.5 }}>Les textes restent dans ce navigateur. Les PDF ne sont gardés que pour la session. Les documents sont transmis au service d’IA le temps de la génération.</p>}
          </div>

          {history.length > 0 && (
            <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 16, padding: 16 }}>
              <div style={{ fontWeight: 600, fontSize: 15, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}><History size={16} strokeWidth={1.75} /> Récents</div>
              {history.slice(0, 6).map(h => (
                <button key={h.id} className="bao-row" onClick={() => { const t = ALL.find(x => x.id === h.tool); if (t) { setActive(t.id) } setResult(h.text); setSubject(h.title.split(' · ')[1] ?? ''); setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth' }), 60) }}
                  style={{ display: 'block', width: '100%', textAlign: 'left', border: 'none', background: 'transparent', cursor: 'pointer', padding: '8px 10px', borderRadius: 8, fontFamily: 'inherit' }}>
                  <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{h.title}</div>
                  <div style={{ fontSize: 12, color: 'var(--ink-soft)' }}>{new Date(h.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</div>
                </button>
              ))}
            </div>
          )}
        </aside>

        {/* ── Espace de travail ── */}
        <main style={{ minWidth: 0 }}>
          {!tool && (
            <div>
              <h2 style={{ fontSize: 22, fontWeight: 500, marginBottom: 16 }}>Que voulez-vous préparer aujourd’hui ?</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))', gap: 16 }}>
                {ALL.map(t => (
                  <button key={t.id} className="bao-card" onClick={() => openTool(t)} style={{ textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit', background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 16, padding: 0, overflow: 'hidden' }}>
                    <div style={{ background: t.color, color: t.ink, padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <t.icon size={22} strokeWidth={1.75} aria-hidden />
                      <span style={{ fontSize: 13, fontWeight: 500, opacity: .85 }}>{t.cat}</span>
                    </div>
                    <div style={{ padding: '16px 18px 18px' }}>
                      <div style={{ fontWeight: 600, fontSize: 17, color: NAVY, marginBottom: 6 }}>{t.label}</div>
                      <div style={{ fontSize: 14, color: 'var(--ink-mut)', lineHeight: 1.55 }}>{t.desc}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {tool && (
            <div style={{ display: 'grid', gap: 20 }}>
              <section style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 16, overflow: 'hidden' }}
                onKeyDown={e => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') generate() }}>
                <div style={{ background: tool.color, color: tool.ink, padding: '18px 24px', display: 'flex', alignItems: 'center', gap: 14 }}>
                  <tool.icon size={26} strokeWidth={1.75} aria-hidden />
                  <div style={{ flex: 1 }}>
                    <h2 style={{ fontSize: 24, fontWeight: 500, color: 'inherit' }}>{tool.label}</h2>
                    <div style={{ fontSize: 14, opacity: .85 }}>{tool.desc}</div>
                  </div>
                  <button onClick={() => { setActive(null); setResult(null) }} aria-label="Fermer l’outil" style={{ background: 'rgba(255,255,255,.2)', border: 'none', borderRadius: 8, padding: 8, cursor: 'pointer', color: 'inherit', display: 'grid' }}><X size={18} strokeWidth={1.75} /></button>
                </div>

                <div style={{ padding: 24 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(210px,1fr))', gap: 16, marginBottom: 16 }}>
                    {!tool.noSubject && (
                      <div style={{ gridColumn: 'span 2' }}>
                        <label style={lbl} htmlFor="f-subject">{tool.subjectLabel ?? 'Sujet ou matière'}</label>
                        <input id="f-subject" className="bao-input" style={inp} value={subject} onChange={e => setSubject(e.target.value)} placeholder={tool.subjectPlaceholder ?? 'ex : Les fractions, La photosynthèse…'} />
                      </div>
                    )}
                    <div><label style={lbl} htmlFor="f-level">Niveau</label>
                      <select id="f-level" className="bao-input" style={inp} value={level} onChange={e => setLevel(e.target.value)}>{NIVEAUX.map(n => <option key={n}>{n}</option>)}</select></div>
                    <div><label style={lbl} htmlFor="f-country">Pays ou programme</label>
                      <select id="f-country" className="bao-input" style={inp} value={country} onChange={e => setCountry(e.target.value)}>{PAYS.map(n => <option key={n}>{n}</option>)}</select></div>
                    {tool.classSize && <div><label style={lbl} htmlFor="f-size">Effectif de la classe</label><input id="f-size" className="bao-input" style={inp} value={classSize} onChange={e => setClassSize(e.target.value)} placeholder="ex : 65 apprenants" /></div>}
                    {tool.duration && <div><label style={lbl} htmlFor="f-dur">{tool.durationLabel ?? 'Durée'}</label>
                      <select id="f-dur" className="bao-input" style={inp} value={duration} onChange={e => setDuration(e.target.value)}>{tool.duration.map(n => <option key={n}>{n}</option>)}</select></div>}
                    {tool.count && <div><label style={lbl} htmlFor="f-count">{tool.count.label}</label>
                      <select id="f-count" className="bao-input" style={inp} value={count} onChange={e => setCount(e.target.value)}>{tool.count.options.map(n => <option key={n}>{n}</option>)}</select></div>}
                    {tool.points && <div><label style={lbl} htmlFor="f-pts">Barème</label><input id="f-pts" className="bao-input" style={inp} value={points} onChange={e => setPoints(e.target.value)} placeholder="ex : sur 20" /></div>}
                  </div>

                  {tool.source && (
                    <div style={{ marginBottom: 16 }}>
                      <label style={lbl} htmlFor="f-src">{tool.source.label}</label>
                      <textarea id="f-src" className="bao-input" style={{ ...inp, minHeight: 130, resize: 'vertical' }} value={sourceText} onChange={e => setSourceText(e.target.value)} placeholder={tool.source.placeholder} />
                    </div>
                  )}

                  <div style={{ marginBottom: 20 }}>
                    <label style={lbl} htmlFor="f-extra">{tool.extra?.label ?? 'Précisions (facultatif)'}</label>
                    <textarea id="f-extra" className="bao-input" style={{ ...inp, minHeight: 72, resize: 'vertical' }} value={extra} onChange={e => setExtra(e.target.value)} placeholder={tool.extra?.placeholder ?? 'Contraintes, objectifs particuliers, contexte…'} />
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                    <button onClick={generate} disabled={loading || (needsSource && !sourceText.trim())} style={{ ...btnGold, opacity: loading || (needsSource && !sourceText.trim()) ? .6 : 1, cursor: loading ? 'wait' : 'pointer' }}>
                      {loading ? <><span style={{ width: 14, height: 14, border: '2px solid rgba(15,34,55,.3)', borderTopColor: NAVY, borderRadius: '50%', animation: 'spin .7s linear infinite', display: 'inline-block' }} /> Génération…</> : <><Sparkles size={18} strokeWidth={1.75} /> Générer</>}
                    </button>
                    <span style={{ fontSize: 13, color: 'var(--ink-soft)' }}>
                      {useDocs && docs.length > 0 ? `${docs.length} document${docs.length > 1 ? 's' : ''} de référence` : 'Sans document de référence'} · Ctrl + Entrée
                    </span>
                  </div>
                  {error && <div role="alert" style={{ marginTop: 16, padding: '12px 16px', background: '#FBF1E8', border: '1px solid #F2DCC6', borderRadius: 10, fontSize: 14, color: '#8F4208', lineHeight: 1.5 }}>{error}</div>}
                </div>
              </section>

              {result && (
                <section ref={resultRef} style={{ scrollMarginTop: 16 }}>
                  <div style={{ position: 'sticky', top: 0, zIndex: 5, background: 'var(--canvas)', padding: '8px 0', display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                    <button onClick={() => printHtml(title, textToHtml(result))} style={{ ...btnGold, padding: '9px 14px', fontSize: 14 }}><Printer size={16} strokeWidth={1.75} /> Imprimer / PDF</button>
                    <button onClick={exportWord} style={btnGhost}><FileDown size={16} strokeWidth={1.75} /> Word (.docx)</button>
                    <button onClick={copyResult} style={btnGhost}>{copied ? <><Check size={16} strokeWidth={1.75} /> Copié</> : <><Copy size={16} strokeWidth={1.75} /> Copier</>}</button>
                    <button onClick={() => downloadText(`${slug(title)}.txt`, result)} style={btnGhost}><Download size={16} strokeWidth={1.75} /> Texte</button>
                    <button onClick={generate} disabled={loading} style={btnGhost}><RotateCcw size={16} strokeWidth={1.75} /> Régénérer</button>
                  </div>
                  <article style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 12, padding: '40px 48px', boxShadow: '0 10px 30px rgba(15,34,55,.08)', maxWidth: 980 }}>
                    <ResultView text={result} />
                    <p style={{ marginTop: 28, paddingTop: 12, borderTop: '1px solid var(--line)', fontSize: 13, color: 'var(--ink-soft)' }}>Contenu généré par IA : relisez-le et adaptez-le à votre classe avant de l’utiliser.</p>
                  </article>
                </section>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  )
}

const inp: React.CSSProperties = { background: '#fff', color: 'var(--ink)', border: '1px solid var(--line)', borderRadius: 10, padding: '11px 14px', width: '100%', fontSize: 15, fontFamily: 'var(--sans)', boxSizing: 'border-box' }
