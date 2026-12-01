'use client'
import { useState } from 'react'
import { printHtml, textToHtml, downloadText, slug } from '@/lib/ia/export'
import { CalendarDays, Hammer, BookText, ListChecks, FileText, Table2, MessageSquareText, ReceiptText, PencilLine, Shapes, Mail, Printer, Copy, Check, Download, RotateCcw, X, type LucideIcon } from 'lucide-react'

type ToolId =
  | 'lesson-plan' | 'project' | 'reading-text'
  | 'quiz' | 'exam' | 'rubric' | 'feedback' | 'report-comment'
  | 'worksheet' | 'differentiation'
  | 'parent-message'

type Tool = {
  id: ToolId; icon: LucideIcon; label: string; desc: string
  subjectLabel?: string; subjectPlaceholder?: string
  noSubject?: boolean
  source?: { label: string; placeholder: string }
  duration?: string[]; count?: { label: string; options: string[]; def: string }
  points?: boolean; classSize?: boolean
  extra?: { label: string; placeholder: string }
}

const CATEGORIES: { id: string; title: string; subtitle: string; color: string; tools: Tool[] }[] = [
  {
    id: 'preparer', title: 'Préparer', subtitle: 'Séances, projets et supports de lecture', color: 'var(--ink-soft)',
    tools: [
      { id: 'lesson-plan', icon: CalendarDays, label: 'Plan de séance', desc: "Déroulé minuté prêt à l'emploi : accroche, développement, application, synthèse.", duration: ['30 min', '45 min', '1h', '1h30', '2h'], classSize: true },
      { id: 'project', icon: Hammer, label: 'Projet pédagogique', desc: 'Un projet mobilisateur ancré dans la vie locale, réalisable sans numérique.', duration: ['1 semaine', '2 semaines', '1 mois'], classSize: true },
      { id: 'reading-text', icon: BookText, label: 'Textes de lecture à 3 niveaux', desc: 'Un texte original décliné en version accessible, standard et avancée, avec vocabulaire et questions.', count: { label: 'Longueur (mots)', options: ['150', '200', '300', '400'], def: '200' } },
    ],
  },
  {
    id: 'evaluer', title: 'Évaluer', subtitle: 'Quiz, sujets, grilles et retours aux élèves', color: 'var(--ink-soft)',
    tools: [
      { id: 'quiz', icon: ListChecks, label: 'Quiz / QCM express', desc: 'Questions à choix multiples ancrées dans des situations locales, avec corrigé.', count: { label: 'Nombre de questions', options: ['5', '8', '10', '15'], def: '8' } },
      { id: 'exam', icon: FileText, label: "Sujet d'évaluation complet", desc: 'Sujet type devoir / composition avec barème détaillé et corrigé.', duration: ['1h', '2h', '3h', '4h'], points: true },
      { id: 'rubric', icon: Table2, label: "Grille d'évaluation", desc: 'Critères, barème et niveaux de maîtrise formulés de façon observable.', points: true },
      { id: 'feedback', icon: MessageSquareText, label: 'Feedback sur une copie', desc: 'Un retour précis et bienveillant à partir du travail de l’élève : réussites, pistes, prochaine étape.', source: { label: "Travail de l'élève *", placeholder: "Collez ici la copie, le paragraphe ou la réponse de l'élève…" }, points: true },
      { id: 'report-comment', icon: ReceiptText, label: 'Appréciations de bulletin', desc: 'Des appréciations personnalisées, nuancées et jamais répétitives.', count: { label: "Nombre d'appréciations", options: ['1', '3', '5', '8'], def: '3' }, extra: { label: "Profil / observations sur l'élève", placeholder: "ex : participe peu à l'oral mais très soigneux, progrès en calcul…" } },
    ],
  },
  {
    id: 'differencier', title: 'Différencier', subtitle: 'Un même contenu pour des niveaux variés', color: 'var(--ink-soft)',
    tools: [
      { id: 'worksheet', icon: PencilLine, label: "Fiche d'exercices différenciée", desc: '3 paliers de difficulté + corrigé, pour une classe à niveaux hétérogènes.', classSize: true },
      { id: 'differentiation', icon: Shapes, label: 'Adapter un texte en 3 niveaux', desc: 'Simplifiez ou enrichissez n’importe quel texte ou exercice sans changer les notions clés.', noSubject: true, source: { label: 'Texte ou exercice source à adapter *', placeholder: "Collez ici le texte, l'énoncé ou l'exercice à décliner en 3 niveaux…" }, classSize: true },
    ],
  },
  {
    id: 'communiquer', title: 'Communiquer', subtitle: 'Familles et partenaires éducatifs', color: 'var(--ink-soft)',
    tools: [
      { id: 'parent-message', icon: Mail, label: 'Message aux parents', desc: 'Version courte (WhatsApp / SMS) et version complète pour le cahier de liaison.', subjectLabel: 'Objet du message', subjectPlaceholder: 'ex : réunion de rentrée, absences répétées, sortie scolaire…' },
    ],
  },
]

const ALL_TOOLS = CATEGORIES.flatMap(c => c.tools.map(t => ({ ...t, color: c.color })))

const NIVEAUX = ['Primaire (CP-CM2)', 'Collège (6e-3e)', 'Lycée (2nde-Term.)', 'Formation professionnelle', 'Université']
const PAYS = ['Sénégal', "Côte d'Ivoire", 'Cameroun', 'Bénin', 'Mali', 'Burkina Faso', 'Togo', 'RD Congo', 'Congo', 'Gabon', 'Niger', 'Guinée', 'Autre / non précisé']

const S = {
  card:  { background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 16 } as React.CSSProperties,
  inp:   { background: 'var(--surface)', color: 'var(--ink)', border: '1px solid var(--line)', borderRadius: 8, padding: '12px 16px', width: '100%', fontSize: '14px', fontFamily: 'var(--sans)', outline: 'none', boxSizing: 'border-box' as const } as React.CSSProperties,
  btn:   { background: 'var(--orange)', border: 'none', borderRadius: 10, padding: '12px 24px', color: '#fff', fontWeight: '500', fontSize: '15px', cursor: 'pointer' } as React.CSSProperties,
  ghost: { background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 8, padding: '8px 12px', color: 'var(--ink-mut)', fontSize: '14px', cursor: 'pointer', fontWeight: '500' as const, display: 'inline-flex', alignItems: 'center', gap: 8 } as React.CSSProperties,
  lbl:   { fontSize: '13px', color: 'var(--ink-mut)', display: 'block', marginBottom: '4px', fontWeight: '500' },
}

// ── Rendu texte structuré (# / ## / - / **gras**) sans dangerouslySetInnerHTML ──
function ResultView({ text }: { text: string }) {
  const renderInline = (s: string) => s.split(/(\*\*[^*]+\*\*)/g).map((p, i) =>
    p.startsWith('**') && p.endsWith('**') ? <strong key={i}>{p.slice(2, -2)}</strong> : <span key={i}>{p}</span>)
  return (
    <div style={{ fontFamily: 'var(--sans)', color: 'var(--ink)', lineHeight: 1.7, fontSize: '14px' }}>
      {text.split('\n').map((line, i) => {
        if (line.startsWith('# ')) return <h2 key={i} style={{ fontSize: '19px', fontWeight: 500, margin: '20px 0 8px' }}>{renderInline(line.slice(2))}</h2>
        if (line.startsWith('## ')) return <h3 key={i} style={{ fontSize: '16px', fontWeight: 500, margin: '16px 0 8px', color: 'var(--orange-700)' }}>{renderInline(line.slice(3))}</h3>
        if (line.startsWith('- ')) return <div key={i} style={{ paddingLeft: '14px', marginBottom: '4px' }}>• {renderInline(line.slice(2))}</div>
        if (!line.trim()) return <div key={i} style={{ height: '6px' }} />
        return <p key={i} style={{ margin: '4px 0' }}>{renderInline(line)}</p>
      })}
    </div>
  )
}

export default function AtelierBaobabPage() {
  const [active, setActive] = useState<ToolId | null>(null)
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

  const tool = ALL_TOOLS.find(t => t.id === active)

  function openTool(t: (typeof ALL_TOOLS)[number]) {
    setActive(t.id); setResult(null); setError(null)
    setDuration(t.duration?.[Math.min(2, t.duration.length - 1)] ?? '')
    setCount(t.count?.def ?? '')
    setTimeout(() => document.getElementById('baobab-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }

  async function generate() {
    if (!tool) return
    setLoading(true); setError(null); setResult(null)
    try {
      const res = await fetch('/api/ai-teacher-tools', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tool: tool.id, subject, level, country, classSize, duration, count, points, extra, sourceText }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.error || 'Erreur inconnue')
      setResult(data.result)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }

  async function copyResult() {
    if (!result) return
    try { await navigator.clipboard.writeText(result); setCopied(true); setTimeout(() => setCopied(false), 1800) } catch { /* presse-papiers indisponible */ }
  }

  const title = tool ? (subject.trim() ? `${tool.label} — ${subject.trim()}` : tool.label) : ''
  const needsSource = Boolean(tool?.source)

  return (
    <div style={{ maxWidth: 1100 }}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        .bao-card:hover { border-color: var(--ink-soft) !important; }
      `}</style>

      {/* ── En-tête ── */}
      <header style={{ marginBottom: 40, maxWidth: 720 }}>
        <h1 style={{ fontSize: 36, fontWeight: 500 }}>Atelier Baobab</h1>
        <p style={{ marginTop: 8, fontSize: 17, lineHeight: 1.6, color: 'var(--ink-mut)' }}>
          {ALL_TOOLS.length} outils IA pour préparer, évaluer et différencier. Ils tiennent compte des classes nombreuses, des ressources limitées et du contexte d’Afrique francophone. Chaque production s’imprime ou s’exporte en PDF.
        </p>
      </header>

      {/* ── Catégories ── */}
      {CATEGORIES.map(cat => (
        <section key={cat.id} style={{ marginBottom: '1.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 10 }}>
            <h2 style={{ fontSize: 20, fontWeight: 500 }}>{cat.title}</h2>
            <span style={{ fontSize: 14, color: 'var(--ink-soft)' }}>{cat.subtitle}</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))', gap: '1rem' }}>
            {cat.tools.map(t => (
              <div key={t.id} className="bao-card" role="button" tabIndex={0}
                onClick={() => openTool({ ...t, color: cat.color })}
                onKeyDown={e => { if (e.key === 'Enter') openTool({ ...t, color: cat.color }) }}
                style={{ ...S.card, padding: 20, cursor: 'pointer', borderColor: active === t.id ? 'var(--orange)' : 'var(--line)', boxShadow: active === t.id ? '0 0 0 1px var(--orange)' : 'none', transition: 'border-color .15s, box-shadow .15s' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                  <t.icon size={20} strokeWidth={1.5} color="var(--ink-mut)" aria-hidden />
                  <div style={{ fontWeight: 500, fontSize: 16, color: 'var(--ink)', lineHeight: 1.3 }}>{t.label}</div>
                </div>
                <p style={{ fontSize: 14, color: 'var(--ink-mut)', lineHeight: 1.55 }}>{t.desc}</p>
              </div>
            ))}
          </div>
        </section>
      ))}

      {/* ── Panneau de génération ── */}
      {tool && (
        <div id="baobab-panel" style={{ ...S.card, padding: 24, scrollMarginTop: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: '1.1rem' }}>
            <tool.icon size={22} strokeWidth={1.5} color="var(--ink-mut)" aria-hidden />
            <h2 style={{ fontSize: 20, fontWeight: 500 }}>{tool.label}</h2>
            <button onClick={() => setActive(null)} style={{ ...S.ghost, marginLeft: 'auto', padding: '8px 12px' }}><X size={14} strokeWidth={1.5} /> Fermer</button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))', gap: '0.9rem', marginBottom: '1rem' }}>
            {!tool.noSubject && (
              <div>
                <label style={S.lbl}>{tool.subjectLabel ?? 'Sujet / matière'}</label>
                <input style={S.inp} value={subject} onChange={e => setSubject(e.target.value)} placeholder={tool.subjectPlaceholder ?? 'ex : Les fractions, La photosynthèse…'} />
              </div>
            )}
            <div>
              <label style={S.lbl}>Niveau</label>
              <select style={S.inp} value={level} onChange={e => setLevel(e.target.value)}>
                {NIVEAUX.map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
            <div>
              <label style={S.lbl}>Pays / programme</label>
              <select style={S.inp} value={country} onChange={e => setCountry(e.target.value)}>
                {PAYS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            {tool.classSize && (
              <div>
                <label style={S.lbl}>Effectif de la classe</label>
                <input style={S.inp} value={classSize} onChange={e => setClassSize(e.target.value)} placeholder="ex : 65 élèves" />
              </div>
            )}
            {tool.duration && (
              <div>
                <label style={S.lbl}>Durée</label>
                <select style={S.inp} value={duration} onChange={e => setDuration(e.target.value)}>
                  {tool.duration.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
            )}
            {tool.count && (
              <div>
                <label style={S.lbl}>{tool.count.label}</label>
                <select style={S.inp} value={count} onChange={e => setCount(e.target.value)}>
                  {tool.count.options.map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
            )}
            {tool.points && (
              <div>
                <label style={S.lbl}>Barème</label>
                <input style={S.inp} value={points} onChange={e => setPoints(e.target.value)} placeholder="ex : sur 20" />
              </div>
            )}
          </div>

          {tool.source && (
            <div style={{ marginBottom: '1rem' }}>
              <label style={S.lbl}>{tool.source.label}</label>
              <textarea style={{ ...S.inp, minHeight: 120, resize: 'vertical' as const }} value={sourceText} onChange={e => setSourceText(e.target.value)} placeholder={tool.source.placeholder} />
            </div>
          )}

          <div style={{ marginBottom: '1.1rem' }}>
            <label style={S.lbl}>{tool.extra?.label ?? 'Précisions supplémentaires (optionnel)'}</label>
            <textarea style={{ ...S.inp, minHeight: 60, resize: 'vertical' as const }} value={extra} onChange={e => setExtra(e.target.value)} placeholder={tool.extra?.placeholder ?? 'Contraintes, objectifs particuliers, contexte…'} />
          </div>

          <button onClick={generate} disabled={loading || (needsSource && !sourceText.trim())}
            style={{ ...S.btn, opacity: loading || (needsSource && !sourceText.trim()) ? 0.65 : 1, cursor: loading ? 'wait' : 'pointer', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            {loading ? <><span style={{ width: 12, height: 12, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin .7s linear infinite', display: 'inline-block' }} /> Génération…</> : 'Générer'}
          </button>

          {error && (
            <div style={{ marginTop: '1rem', padding: '10px 14px', background: 'var(--orange-50)', border: '1px solid var(--orange-100)', borderRadius: 10, fontSize: 14, color: 'var(--orange-700)' }}>{error}</div>
          )}

          {result && (
            <div style={{ marginTop: '1.5rem', borderTop: '1px solid var(--line)', paddingTop: '1.2rem' }}>
              <div style={{ display: 'flex', gap: 8, marginBottom: '1rem', flexWrap: 'wrap' }}>
                <button onClick={() => printHtml(title, textToHtml(result))} style={{ ...S.ghost, background: 'var(--ink)', color: '#fff', borderColor: 'var(--ink)' }}><Printer size={14} strokeWidth={1.5} /> Imprimer / PDF</button>
                <button onClick={copyResult} style={S.ghost}>{copied ? <><Check size={14} strokeWidth={1.5} /> Copié</> : <><Copy size={14} strokeWidth={1.5} /> Copier</>}</button>
                <button onClick={() => downloadText(`${slug(title)}.txt`, result)} style={S.ghost}><Download size={14} strokeWidth={1.5} /> Texte (.txt)</button>
                <button onClick={generate} disabled={loading} style={S.ghost}><RotateCcw size={14} strokeWidth={1.5} /> Régénérer</button>
              </div>
              <ResultView text={result} />
              <p style={{ marginTop: 16, fontSize: 13, color: 'var(--ink-soft)' }}>Contenu généré par IA : relisez-le et adaptez-le à votre classe avant de l’utiliser.</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
