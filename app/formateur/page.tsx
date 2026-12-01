'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  TreePine, Presentation, Route, Target, Gauge, ListChecks, CalendarDays, MessageSquareText, ArrowRight, BookOpen, FileText, Library,
  Blocks, Clock, Plus, type LucideIcon,
} from 'lucide-react'
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase/client'
import { lireListeCours, normaliserCours, type CarteCours } from '@/lib/cours/normaliser'
import { countByStatus, forAudience } from '@/lib/modules/registry'

const NAVY = '#0F2237', GOLD = '#D4A24C'

const QUICK: { tool: string; icon: LucideIcon; title: string; desc: string; color: string; ink: string }[] = [
  { tool: 'sequence',   icon: Route,             title: 'Déroulé pédagogique',  desc: 'Séquence minutée, exportable',     color: '#8A6212', ink: '#fff' },
  { tool: 'bloom',      icon: Target,            title: 'Objectifs et alignement', desc: 'Taxonomie de Bloom',            color: '#D4A24C', ink: NAVY },
  { tool: 'kirkpatrick',icon: Gauge,             title: 'Évaluation Kirkpatrick', desc: '4 niveaux, plan et outils',     color: '#1E7F74', ink: '#fff' },
  { tool: 'quiz',       icon: ListChecks,        title: 'Quiz et QCM',          desc: 'Avec corrigé',                      color: '#C65D47', ink: '#fff' },
  { tool: 'lesson-plan',icon: CalendarDays,      title: 'Plan de séance',       desc: 'Accroche à synthèse',               color: '#2B4A7A', ink: '#fff' },
  { tool: 'feedback',   icon: MessageSquareText, title: 'Feedback sur copie',   desc: 'Pistes et prochaine étape',         color: '#5E4B8B', ink: '#fff' },
]

type Hist = { id: string; tool: string; title: string; date: string }

export default function FormateurPage() {
  const [name, setName] = useState('')
  const [courses, setCourses] = useState<CarteCours[]>([])
  const [hist, setHist] = useState<Hist[]>([])
  const [docs, setDocs] = useState(0)

  useEffect(() => {
    try {
      setCourses(lireListeCours(localStorage.getItem('etagia_courses')).map(normaliserCours))
      const h = JSON.parse(localStorage.getItem('etagia_atelier_history_v1') ?? '[]'); if (Array.isArray(h)) setHist(h)
      const d = JSON.parse(localStorage.getItem('etagia_atelier_docs_v1') ?? '[]'); if (Array.isArray(d)) setDocs(d.length)
    } catch { /* stockage indisponible */ }
    if (isSupabaseConfigured) {
      getSupabase().auth.getUser().then(({ data }) => {
        const m = (data.user?.user_metadata ?? {}) as Record<string, unknown>
        if (typeof m.prenom === 'string') setName(m.prenom)
      }).catch(() => {})
    }
  }, [])

  const published = courses.filter(c => c.published).length
  const mods = countByStatus(forAudience('formateur'))
  const stats = [
    { label: 'Cours enregistrés', value: courses.length },
    { label: 'Cours publiés', value: published },
    { label: 'Productions IA récentes', value: hist.length },
    { label: 'Documents de référence', value: docs },
  ]

  const card: React.CSSProperties = { background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 16 }

  return (
    <div style={{ maxWidth: 1180 }}>
      {/* Héros */}
      <section style={{ position: 'relative', overflow: 'hidden', borderRadius: 24, padding: '36px 40px', background: 'linear-gradient(140deg,#E6BB66 0%,#D4A24C 50%,#B88730 100%)', color: NAVY, boxShadow: '0 24px 50px rgba(122,84,16,.25)' }}>
        <div aria-hidden style={{ position: 'absolute', inset: 0, backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='72' height='72' viewBox='0 0 72 72'%3E%3Cg fill='none' stroke='%230F2237' stroke-opacity='.12' stroke-width='1.2'%3E%3Cpath d='M36 6 L66 36 L36 66 L6 36 Z'/%3E%3Cpath d='M36 22 L50 36 L36 50 L22 36 Z'/%3E%3C/g%3E%3C/svg%3E\")", maskImage: 'linear-gradient(100deg,transparent,#000)', WebkitMaskImage: 'linear-gradient(100deg,transparent,#000)' }} />
        <div style={{ position: 'relative', display: 'flex', gap: 32, alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 420px', maxWidth: 580 }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#4A3207' }}>Espace enseignant</div>
            <h1 style={{ fontSize: 'clamp(30px,3.4vw,44px)', fontWeight: 500, color: NAVY, margin: '6px 0 10px' }}>{name ? `Bonjour ${name}` : 'Bonjour'}, que préparez-vous aujourd’hui ?</h1>
            <p style={{ fontSize: 16, lineHeight: 1.6, color: 'rgba(15,34,55,.85)' }}>Concevez un déroulé, alignez vos objectifs, évaluez l’impact : l’Atelier Baobab s’occupe de la mise en forme, vous gardez la main.</p>
            <div style={{ display: 'flex', gap: 12, marginTop: 24, flexWrap: 'wrap' }}>
              <Link href="/formateur/outils-ia" style={{ background: NAVY, color: '#fff', fontWeight: 600, fontSize: 15, padding: '12px 22px', borderRadius: 10, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 8 }}><TreePine size={18} strokeWidth={1.75} /> Ouvrir l’Atelier Baobab</Link>
              <Link href="/live" style={{ border: '1px solid rgba(15,34,55,.5)', color: NAVY, fontWeight: 600, fontSize: 15, padding: '12px 22px', borderRadius: 10, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 8 }}><Presentation size={18} strokeWidth={1.75} /> Lancer une classe virtuelle</Link>
            </div>
          </div>
          <dl style={{ flex: '0 1 320px', display: 'grid', gridTemplateColumns: 'repeat(2,minmax(130px,1fr))', gap: 12, margin: 0 }}>
            {stats.map(s => (
              <div key={s.label} style={{ background: 'rgba(255,255,255,.42)', border: '1px solid rgba(15,34,55,.14)', borderRadius: 14, padding: '14px 18px' }}>
                <dd style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: 32, fontWeight: 500, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{s.value}</dd>
                <dt style={{ fontSize: 13, marginTop: 6, color: 'rgba(15,34,55,.8)' }}>{s.label}</dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Démarrer un outil */}
      <section style={{ marginTop: 32 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 14, gap: 12, flexWrap: 'wrap' }}>
          <h2 style={{ fontSize: 22, fontWeight: 500 }}>Démarrer un outil</h2>
          <Link href="/formateur/outils-ia" style={{ fontSize: 14, fontWeight: 600, color: '#8A6212', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}>Les 14 outils <ArrowRight size={15} strokeWidth={2} /></Link>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(250px,1fr))', gap: 14 }}>
          {QUICK.map(q => (
            <Link key={q.tool} href={`/formateur/outils-ia?tool=${q.tool}`} className="fm-tile" style={{ ...card, overflow: 'hidden', textDecoration: 'none', color: 'inherit', display: 'block' }}>
              <div style={{ background: q.color, color: q.ink, padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <q.icon size={22} strokeWidth={1.75} aria-hidden />
                <ArrowRight size={16} strokeWidth={2} aria-hidden style={{ opacity: .8 }} />
              </div>
              <div style={{ padding: '14px 18px 16px' }}>
                <div style={{ fontWeight: 600, fontSize: 16, color: NAVY }}>{q.title}</div>
                <div style={{ fontSize: 14, color: 'var(--ink-mut)', marginTop: 2 }}>{q.desc}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Reprendre + cours */}
      <div className="fm-cols" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: 20, marginTop: 32 }}>
        <section style={{ ...card, padding: 24 }}>
          <h2 style={{ fontSize: 20, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}><Clock size={20} strokeWidth={1.75} /> Reprendre</h2>
          {hist.length === 0 ? (
            <Empty icon={FileText} text="Vos productions de l’Atelier apparaîtront ici." href="/formateur/outils-ia" cta="Créer une première production" />
          ) : (
            <div style={{ display: 'grid', gap: 8 }}>
              {hist.slice(0, 5).map(h => (
                <Link key={h.id} href={`/formateur/outils-ia?tool=${h.tool}`} className="fm-row" style={row}>
                  <FileText size={18} strokeWidth={1.5} color="#8A6212" aria-hidden />
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', fontWeight: 500, fontSize: 15, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{h.title}</span>
                    <span style={{ fontSize: 13, color: 'var(--ink-soft)' }}>{new Date(h.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}</span>
                  </span>
                  <ArrowRight size={15} color="var(--ink-soft)" aria-hidden />
                </Link>
              ))}
            </div>
          )}
        </section>

        <section style={{ ...card, padding: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h2 style={{ fontSize: 20, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 8 }}><BookOpen size={20} strokeWidth={1.75} /> Mes cours</h2>
            <Link href="/formateur/mes-cours" style={{ fontSize: 14, fontWeight: 600, color: '#8A6212', textDecoration: 'none' }}>Tout voir</Link>
          </div>
          {courses.length === 0 ? (
            <Empty icon={Plus} text="Aucun cours enregistré dans ce navigateur." href="/formateur/creer" cta="Créer un cours" />
          ) : (
            <div style={{ display: 'grid', gap: 8 }}>
              {courses.slice(0, 5).map(c => (
                <Link key={c.id} href="/formateur/mes-cours" className="fm-row" style={row}>
                  <span style={{ width: 8, height: 8, borderRadius: 4, background: c.published ? '#1E7F74' : '#D4A24C', flexShrink: 0 }} aria-hidden />
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', fontWeight: 500, fontSize: 15, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.title}</span>
                    <span style={{ fontSize: 13, color: 'var(--ink-soft)' }}>{c.published ? 'Publié' : 'Brouillon'} · {c.modules} module{c.modules > 1 ? 's' : ''}</span>
                  </span>
                  <ArrowRight size={15} color="var(--ink-soft)" aria-hidden />
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Catalogue */}
      <Link href="/formateur/modules" style={{ display: 'flex', alignItems: 'center', gap: 20, marginTop: 20, padding: '22px 26px', borderRadius: 16, background: 'linear-gradient(120deg,#FBF1D6,#F3E2B2)', border: '1px solid #E4CF96', textDecoration: 'none', color: NAVY, flexWrap: 'wrap' }}>
        <span style={{ width: 48, height: 48, borderRadius: 12, background: NAVY, color: GOLD, display: 'grid', placeItems: 'center', flexShrink: 0 }}><Blocks size={24} strokeWidth={1.75} /></span>
        <span style={{ flex: 1, minWidth: 220 }}>
          <span style={{ display: 'block', fontFamily: 'var(--serif)', fontSize: 22, fontWeight: 500 }}>Catalogue de modules IA</span>
          <span style={{ fontSize: 14, color: 'rgba(15,34,55,.8)' }}>{mods.disponible} module{mods.disponible > 1 ? 's' : ''} disponible{mods.disponible > 1 ? 's' : ''} pour les enseignants. D’autres arrivent.</span>
        </span>
        <span style={{ fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 8 }}>Explorer <ArrowRight size={16} strokeWidth={2} /></span>
      </Link>

      <p style={{ marginTop: 20, fontSize: 13, color: 'var(--ink-soft)', display: 'flex', alignItems: 'center', gap: 8 }}><Library size={14} strokeWidth={1.5} /> Ces chiffres viennent de ce navigateur : cours enregistrés, productions de l’Atelier et documents de référence.</p>

      <style>{`
        .fm-tile{transition:transform .18s ease,box-shadow .18s ease;}
        .fm-tile:hover{transform:translateY(-3px);box-shadow:0 14px 30px rgba(15,34,55,.12);}
        .fm-row:hover{background:var(--surface-2);}
        @media (max-width: 980px){ .fm-cols{grid-template-columns:1fr !important;} }
        @media (prefers-reduced-motion: reduce){ .fm-tile{transition:none;} }
      `}</style>
    </div>
  )
}

const row: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', borderRadius: 10, textDecoration: 'none', color: 'var(--ink)' }

function Empty({ icon: Icon, text, href, cta }: { icon: LucideIcon; text: string; href: string; cta: string }) {
  return (
    <div style={{ textAlign: 'center', padding: '24px 8px' }}>
      <Icon size={28} strokeWidth={1.5} color="var(--ink-soft)" style={{ margin: '0 auto 10px' }} aria-hidden />
      <p style={{ fontSize: 15, color: 'var(--ink-mut)', marginBottom: 14 }}>{text}</p>
      <Link href={href} style={{ background: GOLD, color: NAVY, fontWeight: 600, fontSize: 14, padding: '9px 16px', borderRadius: 8, textDecoration: 'none' }}>{cta}</Link>
    </div>
  )
}
