'use client'
// Catalogue de modules IA : une seule vue, filtrée selon l'espace (accueil, apprenant, formateur, admin).
import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  NotebookPen, MessagesSquare, Mic, Brain, ClipboardCheck, TreePine, Presentation, Route, Target, Gauge, ListChecks, Sparkles,
  FileStack, Bot, LayoutDashboard, FolderKanban, Search, ClipboardList, Layout, PlayCircle, GaugeCircle, BookMarked, ShieldCheck,
  FolderOpen, Store, ArrowUpRight, ArrowRight, Blocks, PenTool, type LucideIcon,
} from 'lucide-react'
import { CATEGORIES, STATUS_LABEL, countByStatus, forAudience, type Audience, type Category, type IaModule } from '@/lib/modules/registry'

const ICONS: Record<string, LucideIcon> = {
  NotebookPen, MessagesSquare, Mic, Brain, ClipboardCheck, TreePine, Presentation, Route, Target, Gauge, ListChecks, Sparkles,
  FileStack, Bot, LayoutDashboard, FolderKanban, Search, ClipboardList, Layout, PlayCircle, GaugeCircle, BookMarked, ShieldCheck,
  FolderOpen, Store, PenTool,
}

const CAT_COLOR: Record<Category, { bg: string; ink: string }> = {
  apprendre: { bg: '#1E7F74', ink: '#fff' },
  enseigner: { bg: '#D4A24C', ink: '#0F2237' },
  concevoir: { bg: '#8A6212', ink: '#fff' },
  outils:    { bg: '#C65D47', ink: '#fff' },
  qualite:   { bg: '#2B4A7A', ink: '#fff' },
}

type Props = { audience: Audience | 'all'; admin?: boolean }

export default function ModuleCatalogue({ audience, admin }: Props) {
  const [q, setQ] = useState('')
  const [aud, setAud] = useState<Audience | 'all'>(audience)
  const list = useMemo(() => forAudience(aud), [aud])
  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase()
    return list.filter(m => !t || m.title.toLowerCase().includes(t) || m.desc.toLowerCase().includes(t))
  }, [list, q])
  const stats = countByStatus(list)
  const cats = (Object.keys(CATEGORIES) as Category[]).filter(c => filtered.some(m => m.category === c))

  const open = (m: IaModule) => m.status === 'disponible' && m.href
    ? <Link href={m.href} style={cta}>Ouvrir <ArrowRight size={15} strokeWidth={2} /></Link>
    : m.status === 'externe' && m.url
      ? <a href={m.url} target="_blank" rel="noopener noreferrer" style={cta}>Ouvrir <ArrowUpRight size={15} strokeWidth={2} /></a>
      : <span style={{ ...cta, background: 'var(--surface-2)', color: 'var(--ink-soft)', cursor: 'default' }}>Bientôt</span>

  return (
    <div style={{ maxWidth: 1180 }}>
      <header style={{ marginBottom: 28 }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: '#8A6212', display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}><span style={{ width: 28, height: 2, background: '#D4A24C' }} /> Catalogue</div>
        <h1 style={{ fontSize: 38, fontWeight: 500, color: '#0F2237' }}>Modules IA</h1>
        <p style={{ marginTop: 8, fontSize: 16, lineHeight: 1.6, color: 'var(--ink-mut)', maxWidth: 680 }}>
          Tous les modules d’EtagIA au même endroit : {stats.disponible} disponible{stats.disponible > 1 ? 's' : ''}{stats.externe ? `, ${stats.externe} externe${stats.externe > 1 ? 's' : ''}` : ''}{stats.bientot ? `, ${stats.bientot} à venir` : ''}.
        </p>
      </header>

      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', marginBottom: 28 }}>
        <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: 380 }}>
          <Search size={16} strokeWidth={1.75} style={{ position: 'absolute', left: 12, top: 13, color: 'var(--ink-soft)' }} aria-hidden />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Rechercher un module" aria-label="Rechercher un module" style={{ width: '100%', padding: '10px 12px 10px 36px', borderRadius: 10, border: '1px solid var(--line)', fontSize: 15 }} />
        </div>
        {audience === 'all' && (
          <div role="tablist" aria-label="Public" style={{ display: 'flex', gap: 4, background: 'var(--surface-2)', padding: 3, borderRadius: 10 }}>
            {([['all', 'Tous'], ['apprenant', 'Apprenants'], ['formateur', 'Enseignants'], ['admin', 'Administrateurs']] as const).map(([id, label]) => (
              <button key={id} role="tab" aria-selected={aud === id} onClick={() => setAud(id)} style={{ border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 14, fontWeight: 500, padding: '7px 14px', borderRadius: 8, background: aud === id ? '#D4A24C' : 'transparent', color: aud === id ? '#0F2237' : 'var(--ink-mut)' }}>{label}</button>
            ))}
          </div>
        )}
      </div>

      {cats.map(c => {
        const items = filtered.filter(m => m.category === c)
        return (
          <section key={c} style={{ marginBottom: 36 }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 14 }}>
              <h2 style={{ fontSize: 22, fontWeight: 500 }}>{CATEGORIES[c].label}</h2>
              <span style={{ fontSize: 14, color: 'var(--ink-soft)' }}>{CATEGORIES[c].blurb}</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 16 }}>
              {items.map(m => {
                const Icon = ICONS[m.icon] ?? Blocks
                const col = CAT_COLOR[m.category]
                return (
                  <article key={m.id} style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ width: 40, height: 40, borderRadius: 10, background: col.bg, color: col.ink, display: 'grid', placeItems: 'center' }}><Icon size={20} strokeWidth={1.75} aria-hidden /></span>
                      <span style={{ fontSize: 12, fontWeight: 600, padding: '3px 10px', borderRadius: 6, background: m.status === 'disponible' ? '#F6EBD3' : 'var(--surface-2)', color: m.status === 'disponible' ? '#8A6212' : 'var(--ink-mut)' }}>{STATUS_LABEL[m.status]}</span>
                    </div>
                    <div>
                      <h3 style={{ fontSize: 18, fontWeight: 600, color: '#0F2237', fontFamily: 'var(--sans)', letterSpacing: 0 }}>{m.title}</h3>
                      <p style={{ marginTop: 6, fontSize: 14, lineHeight: 1.55, color: 'var(--ink-mut)' }}>{m.desc}</p>
                    </div>
                    <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <span style={{ fontSize: 12, color: 'var(--ink-soft)' }}>{m.audience.map(a => a === 'formateur' ? 'Enseignants' : a === 'apprenant' ? 'Apprenants' : 'Admin').join(' · ')}</span>
                      {open(m)}
                    </div>
                  </article>
                )
              })}
            </div>
          </section>
        )
      })}

      {filtered.length === 0 && <p style={{ color: 'var(--ink-mut)' }}>Aucun module ne correspond à votre recherche.</p>}

      <aside style={{ marginTop: 8, padding: 20, border: '1px dashed #D4A24C', borderRadius: 16, background: '#FBF5E6', display: 'flex', gap: 14, alignItems: 'flex-start' }}>
        <Blocks size={22} strokeWidth={1.75} color="#8A6212" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden />
        <div style={{ fontSize: 14, lineHeight: 1.6, color: 'var(--ink-mut)' }}>
          <b style={{ color: '#0F2237' }}>Le catalogue s’agrandit.</b>{' '}
          {admin
            ? 'Pour ajouter un module, déclarez-le dans lib/modules/registry.ts (titre, public visé, lien interne ou externe) : il apparaît aussitôt chez les apprenants, les enseignants et sur l’accueil.'
            : 'De nouveaux modules rejoignent régulièrement la plateforme. Ils apparaîtront ici dès leur mise en service.'}
        </div>
      </aside>
    </div>
  )
}

const cta: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 6, background: '#D4A24C', color: '#0F2237', fontWeight: 600, fontSize: 14, padding: '8px 14px', borderRadius: 8, textDecoration: 'none' }
