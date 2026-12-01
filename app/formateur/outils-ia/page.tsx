'use client'
import { useState } from 'react'
import { printHtml, textToHtml, downloadText, slug } from '@/lib/ia/export'

type ToolId =
  | 'lesson-plan' | 'project' | 'reading-text'
  | 'quiz' | 'exam' | 'rubric' | 'feedback' | 'report-comment'
  | 'worksheet' | 'differentiation'
  | 'parent-message'

type Tool = {
  id: ToolId; icon: string; label: string; desc: string
  subjectLabel?: string; subjectPlaceholder?: string
  noSubject?: boolean
  source?: { label: string; placeholder: string }
  duration?: string[]; count?: { label: string; options: string[]; def: string }
  points?: boolean; classSize?: boolean
  extra?: { label: string; placeholder: string }
}

const CATEGORIES: { id: string; title: string; subtitle: string; color: string; tools: Tool[] }[] = [
  {
    id: 'preparer', title: 'Préparer', subtitle: 'Séances, projets et supports de lecture', color: '#F4B01E',
    tools: [
      { id: 'lesson-plan', icon: '📅', label: 'Plan de séance', desc: "Déroulé minuté prêt à l'emploi : accroche, développement, application, synthèse.", duration: ['30 min', '45 min', '1h', '1h30', '2h'], classSize: true },
      { id: 'project', icon: '🧱', label: 'Projet pédagogique', desc: 'Un projet mobilisateur ancré dans la vie locale, réalisable sans numérique.', duration: ['1 semaine', '2 semaines', '1 mois'], classSize: true },
      { id: 'reading-text', icon: '📖', label: 'Textes de lecture à 3 niveaux', desc: 'Un texte original décliné en version accessible, standard et avancée, avec vocabulaire et questions.', count: { label: 'Longueur (mots)', options: ['150', '200', '300', '400'], def: '200' } },
    ],
  },
  {
    id: 'evaluer', title: 'Évaluer', subtitle: 'Quiz, sujets, grilles et retours aux élèves', color: '#0FB6CC',
    tools: [
      { id: 'quiz', icon: '❓', label: 'Quiz / QCM express', desc: 'Questions à choix multiples ancrées dans des situations locales, avec corrigé.', count: { label: 'Nombre de questions', options: ['5', '8', '10', '15'], def: '8' } },
      { id: 'exam', icon: '📝', label: "Sujet d'évaluation complet", desc: 'Sujet type devoir / composition avec barème détaillé et corrigé.', duration: ['1h', '2h', '3h', '4h'], points: true },
      { id: 'rubric', icon: '📊', label: "Grille d'évaluation", desc: 'Critères, barème et niveaux de maîtrise formulés de façon observable.', points: true },
      { id: 'feedback', icon: '💬', label: 'Feedback sur une copie', desc: 'Un retour précis et bienveillant à partir du travail de l’élève : réussites, pistes, prochaine étape.', source: { label: "Travail de l'élève *", placeholder: "Collez ici la copie, le paragraphe ou la réponse de l'élève…" }, points: true },
      { id: 'report-comment', icon: '🧾', label: 'Appréciations de bulletin', desc: 'Des appréciations personnalisées, nuancées et jamais répétitives.', count: { label: "Nombre d'appréciations", options: ['1', '3', '5', '8'], def: '3' }, extra: { label: "Profil / observations sur l'élève", placeholder: "ex : participe peu à l'oral mais très soigneux, progrès en calcul…" } },
    ],
  },
  {
    id: 'differencier', title: 'Différencier', subtitle: 'Un même contenu pour des niveaux variés', color: '#FB6514',
    tools: [
      { id: 'worksheet', icon: '✏️', label: "Fiche d'exercices différenciée", desc: '3 paliers de difficulté + corrigé, pour une classe à niveaux hétérogènes.', classSize: true },
      { id: 'differentiation', icon: '🧩', label: 'Adapter un texte en 3 niveaux', desc: 'Simplifiez ou enrichissez n’importe quel texte ou exercice sans changer les notions clés.', noSubject: true, source: { label: 'Texte ou exercice source à adapter *', placeholder: "Collez ici le texte, l'énoncé ou l'exercice à décliner en 3 niveaux…" }, classSize: true },
    ],
  },
  {
    id: 'communiquer', title: 'Communiquer', subtitle: 'Familles et partenaires éducatifs', color: '#7A45FF',
    tools: [
      { id: 'parent-message', icon: '✉️', label: 'Message aux parents', desc: 'Version courte (WhatsApp / SMS) et version complète pour le cahier de liaison.', subjectLabel: 'Objet du message', subjectPlaceholder: 'ex : réunion de rentrée, absences répétées, sortie scolaire…' },
    ],
  },
]

const ALL_TOOLS = CATEGORIES.flatMap(c => c.tools.map(t => ({ ...t, color: c.color })))

const NIVEAUX = ['Primaire (CP-CM2)', 'Collège (6e-3e)', 'Lycée (2nde-Term.)', 'Formation professionnelle', 'Université']
const PAYS = ['Sénégal', "Côte d'Ivoire", 'Cameroun', 'Bénin', 'Mali', 'Burkina Faso', 'Togo', 'RD Congo', 'Congo', 'Gabon', 'Niger', 'Guinée', 'Autre / non précisé']

const S = {
  card:  { background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-lg)', boxShadow: 'var(--sh-1)' } as React.CSSProperties,
  inp:   { background: 'var(--gold-50)', color: 'var(--ink)', border: '1px solid var(--line)', borderRadius: 'var(--r-sm)', padding: '10px 14px', width: '100%', fontSize: '14px', fontFamily: 'var(--sans)', outline: 'none', boxSizing: 'border-box' as const } as React.CSSProperties,
  btn:   { background: 'var(--grad-signature)', border: 'none', borderRadius: 999, padding: '11px 24px', color: '#fff', fontWeight: '700', fontSize: '14px', cursor: 'pointer', boxShadow: 'var(--sh-1)' } as React.CSSProperties,
  ghost: { background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 999, padding: '8px 16px', color: 'var(--ink-mut)', fontSize: '13px', cursor: 'pointer', fontWeight: '600' as const } as React.CSSProperties,
  lbl:   { fontSize: '11px', color: 'var(--ink-soft)', display: 'block', marginBottom: '5px', fontWeight: '700', textTransform: 'uppercase' as const, letterSpacing: '0.7px' },
}

// ── Rendu texte structuré (# / ## / - / **gras**) sans dangerouslySetInnerHTML ──
function ResultView({ text }: { text: string }) {
  const renderInline = (s: string) => s.split(/(\*\*[^*]+\*\*)/g).map((p, i) =>
    p.startsWith('**') && p.endsWith('**') ? <strong key={i}>{p.slice(2, -2)}</strong> : <span key={i}>{p}</span>)
  return (
    <div style={{ fontFamily: 'var(--sans)', color: 'var(--ink)', lineHeight: 1.7, fontSize: '14px' }}>
      {text.split('\n').map((line, i) => {
        if (line.startsWith('# ')) return <h2 key={i} style={{ fontSize: '19px', fontWeight: 700, margin: '18px 0 8px' }}>{renderInline(line.slice(2))}</h2>
        if (line.startsWith('## ')) return <h3 key={i} style={{ fontSize: '15px', fontWeight: 700, margin: '14px 0 6px', color: 'var(--orange-700)' }}>{renderInline(line.slice(3))}</h3>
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
        .bao-card { transition: transform .16s ease, box-shadow .16s ease; }
        .bao-card:hover { transform: translateY(-3px); box-shadow: var(--sh-2); }
      `}</style>

      {/* ── Héros ── */}
      <div style={{ marginBottom: '2rem', padding: '2rem 2.25rem', background: 'var(--grad-signature)', borderRadius: 26, color: '#fff', position: 'relative', overflow: 'hidden', boxShadow: '0 10px 36px rgba(221,94,58,.28)' }}>
        <div style={{ position: 'absolute', top: -80, right: -50, width: 280, height: 280, borderRadius: '50%', background: 'rgba(255,255,255,.12)' }} />
        <div style={{ position: 'absolute', bottom: -90, right: '22%', width: 200, height: 200, borderRadius: '50%', background: 'rgba(255,255,255,.08)' }} />
        <div style={{ position: 'relative', display: 'flex', gap: '1.25rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ width: 64, height: 64, borderRadius: 18, background: 'rgba(255,255,255,.22)', border: '1.5px solid rgba(255,255,255,.4)', display: 'grid', placeItems: 'center', fontSize: 32, flexShrink: 0 }}>🌳</div>
          <div style={{ flex: 1, minWidth: 260 }}>
            <div style={{ fontSize: 10.5, fontWeight: 800, letterSpacing: 2, textTransform: 'uppercase', opacity: .85 }}>La boîte à outils IA de l’enseignant</div>
            <h1 style={{ color: '#fff', fontSize: 'clamp(1.7rem,3vw,2.3rem)', margin: '4px 0 6px' }}>Atelier Baobab</h1>
            <p style={{ fontSize: 14.5, lineHeight: 1.6, maxWidth: 640, opacity: .95 }}>
              {ALL_TOOLS.length} outils pour préparer, évaluer et différencier en quelques secondes — pensés pour les classes nombreuses, les ressources limitées et la réalité de l’Afrique francophone. Chaque production s’imprime ou s’exporte en PDF.
            </p>
          </div>
        </div>
      </div>

      {/* ── Catégories ── */}
      {CATEGORIES.map(cat => (
        <section key={cat.id} style={{ marginBottom: '1.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 10 }}>
            <span style={{ width: 10, height: 10, borderRadius: 3, background: cat.color, display: 'inline-block' }} />
            <h2 style={{ fontSize: 17 }}>{cat.title}</h2>
            <span style={{ fontSize: 12.5, color: 'var(--ink-soft)' }}>{cat.subtitle}</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))', gap: '1rem' }}>
            {cat.tools.map(t => (
              <div key={t.id} className="bao-card" role="button" tabIndex={0}
                onClick={() => openTool({ ...t, color: cat.color })}
                onKeyDown={e => { if (e.key === 'Enter') openTool({ ...t, color: cat.color }) }}
                style={{ ...S.card, padding: '1.1rem', cursor: 'pointer', position: 'relative', overflow: 'hidden', outline: active === t.id ? `2px solid ${cat.color}` : 'none' }}>
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: cat.color }} />
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 11, background: `${cat.color}26`, display: 'grid', placeItems: 'center', fontSize: 18, flexShrink: 0 }}>{t.icon}</div>
                  <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--ink)', lineHeight: 1.3 }}>{t.label}</div>
                </div>
                <p style={{ fontSize: 12.5, color: 'var(--ink-mut)', lineHeight: 1.55 }}>{t.desc}</p>
              </div>
            ))}
          </div>
        </section>
      ))}

      {/* ── Panneau de génération ── */}
      {tool && (
        <div id="baobab-panel" style={{ ...S.card, padding: '1.5rem', scrollMarginTop: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: '1.1rem' }}>
            <span style={{ fontSize: 22 }}>{tool.icon}</span>
            <h2 style={{ fontSize: 17 }}>{tool.label}</h2>
            <button onClick={() => setActive(null)} style={{ ...S.ghost, marginLeft: 'auto', padding: '5px 12px' }}>✕ Fermer</button>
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
            {loading ? <><span style={{ width: 12, height: 12, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin .7s linear infinite', display: 'inline-block' }} /> Génération…</> : 'Générer →'}
          </button>

          {error && (
            <div style={{ marginTop: '1rem', padding: '10px 14px', background: 'var(--orange-50)', border: '1px solid var(--orange-100)', borderRadius: 12, fontSize: 13, color: 'var(--orange-700)' }}>⚠️ {error}</div>
          )}

          {result && (
            <div style={{ marginTop: '1.5rem', borderTop: '1px solid var(--line)', paddingTop: '1.2rem' }}>
              <div style={{ display: 'flex', gap: 8, marginBottom: '1rem', flexWrap: 'wrap' }}>
                <button onClick={() => printHtml(title, textToHtml(result))} style={{ ...S.ghost, background: 'var(--turq-50)', color: 'var(--turq-900)', border: '1px solid var(--turq-100)' }}>🖨 Imprimer / PDF</button>
                <button onClick={copyResult} style={S.ghost}>{copied ? '✓ Copié' : '📋 Copier'}</button>
                <button onClick={() => downloadText(`${slug(title)}.txt`, result)} style={S.ghost}>⬇ Texte (.txt)</button>
                <button onClick={generate} disabled={loading} style={S.ghost}>↻ Régénérer</button>
              </div>
              <ResultView text={result} />
              <p style={{ marginTop: 16, fontSize: 11.5, color: 'var(--ink-soft)' }}>Contenu généré par IA : relisez-le et adaptez-le à votre classe avant de l’utiliser.</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
