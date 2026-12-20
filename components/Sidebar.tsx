'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import {
  LayoutGrid, BookOpen, NotebookPen, MessagesSquare, GraduationCap, Brain, ClipboardCheck,
  Radio, Star, User, TreePine, CalendarDays, Users, Upload, Bot, NotebookText, LineChart,
  Building2, Receipt, Handshake, Store, CreditCard, TrendingUp, UserCog, Download, Plug, Palette, Presentation,
  Flame, Images, PenTool, type LucideIcon,
} from 'lucide-react'
import { useGame, progress, fresh } from '@/lib/game/store'
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase/client'
import { authenticatedFetch } from '@/lib/supabase/authenticated-fetch'
import { UNESCO_PATHS } from '@/lib/modules/unesco-v5'

/* ─────────────────────────────────────────────
   Navigation latérale
   Surfaces neutres, un seul accent (ocre) pour la page active.
   Lignes de 36px sur une grille de 4px, icônes alignées en colonne.
   ───────────────────────────────────────────── */

type NavItem = { href: string; icon: LucideIcon; label: string; tag?: string; featured?: boolean }

const navApprenant: NavItem[] = [
  { href: UNESCO_PATHS.learner, icon: BookOpen, label: 'Initiation à l’IA responsable' },
  { href: '/dashboard',                icon: LayoutGrid,     label: 'Tableau de bord' },
  { href: '/cours',                    icon: BookOpen,       label: 'Mes cours' },
  { href: '/apprenant/studio',         icon: NotebookPen,    label: "Studio d'étude",    tag: 'IA' },
  { href: '/tutor',                    icon: MessagesSquare, label: 'Kocc Barma', tag: 'IA' },
  { href: '/apprenant/sitoe',           icon: Bot,            label: 'Sitoë', tag: 'Pilote' },
  { href: '/apprenant/khan-academy',   icon: GraduationCap,  label: 'Khan Academy',      tag: 'Gratuit' },
  { href: '/apprenant/adaptive',       icon: Brain,          label: 'Parcours adaptatif' },
  { href: '/apprenant/diagnostic',     icon: ClipboardCheck, label: 'Évaluation diagnostique' },
  { href: '/live',                     icon: Radio,          label: 'Classes en direct', tag: 'Live' },
  { href: '/apprenant/satisfaction',   icon: Star,           label: 'Satisfaction' },
  { href: '/profil',                   icon: User,           label: 'Profil' },
]

// « Atelier Baobab » : la boîte à outils IA de l'enseignant, en tête du menu.
const navFormateur: NavItem[] = [
  { href: UNESCO_PATHS.trainer, icon: BookOpen, label: 'Initiation à l’IA responsable' },
  { href: '/formateur',                icon: LayoutGrid,     label: 'Tableau de bord' },
  { href: '/formateur/outils-ia',      icon: TreePine,       label: 'Atelier Baobab',    tag: 'IA', featured: true },
  { href: '/formateur/pedagogie-illustree', icon: Images,    label: 'Pédagogie illustrée', tag: 'Nouveau', featured: true },
  { href: '/formateur/tableau-blanc',  icon: PenTool,        label: 'Tableau blanc',     tag: 'Nouveau', featured: true },
  { href: '/live',                     icon: Presentation,   label: 'Classe virtuelle',  tag: 'Live' },
  { href: '/formateur/calendrier',     icon: CalendarDays,   label: 'Calendrier' },
  { href: '/formateur/sessions',       icon: Users,          label: 'Sessions' },
  { href: '/formateur/apprenants',     icon: User,           label: 'Apprenants' },
  { href: '/formateur/import',         icon: Upload,         label: 'Importer SCORM / H5P' },
  { href: '/formateur/edugears',       icon: Bot,            label: 'EduGears',          tag: 'IA' },
  { href: '/formateur/notes',          icon: NotebookText,   label: 'Notes de cours' },
  { href: '/formateur/stats',          icon: LineChart,      label: 'Statistiques' },
]

const navAdmin: NavItem[] = [
  { href: '/admin',              icon: LayoutGrid,  label: 'Tableau de bord' },
  { href: '/admin/users',        icon: Users,       label: 'Utilisateurs' },
  { href: '/admin/cours',        icon: BookOpen,    label: 'Cours' },
  { href: '/admin/orgs',         icon: Building2,   label: 'Organisations' },
  { href: '/admin/crm',          icon: Handshake,   label: 'CRM' },
  { href: '/admin/market',       icon: Store,       label: 'Marketplace' },
  { href: '/admin/commandes',    icon: CreditCard,  label: 'Commandes' },
  { href: '/admin/analytics',    icon: LineChart,   label: 'Analytique' },
  { href: '/admin/revenus',      icon: TrendingUp,  label: 'Revenus' },
  { href: '/admin/factures',     icon: Receipt,     label: 'Facturation' },
  { href: '/admin/team',         icon: UserCog,     label: 'Équipe' },
  { href: '/admin/export',       icon: Download,    label: 'Export CSV' },
  { href: '/admin/plugins',      icon: Plug,        label: 'Plugins et LTI' },
  { href: '/admin/white-label',  icon: Palette,     label: 'Marque blanche' },
]

// Les tableaux de bord racine ne s'activent que sur leur propre page.
const ROOTS = ['/dashboard', '/formateur', '/admin']

const ROLES: { id: string; label: string; href: string }[] = [
  { id: 'apprenant', label: 'Apprenant', href: '/dashboard' },
  { id: 'formateur', label: 'Formateur', href: '/formateur' },
  { id: 'admin',     label: 'Admin',     href: '/admin' },
]

const ROLE_LABEL: Record<string, string> = { apprenant: 'Apprenant', formateur: 'Formateur', admin: 'Administrateur' }

export default function Sidebar({ role = 'apprenant', profileMode = false }: { role?: string; profileMode?: boolean }) {
  const path = usePathname()
  const nav = role === 'formateur' ? navFormateur : role === 'admin' ? navAdmin : navApprenant
  const [who, setWho] = useState<string | null>(null)
  const [adminAllowed, setAdminAllowed] = useState(false)
  const game = fresh(useGame())
  const lv = progress(game.xp)

  // Nom de la personne connectée (lecture seule de la session, aucune écriture).
  useEffect(() => {
    if (!isSupabaseConfigured) return
    getSupabase().auth.getUser().then(({ data }) => {
      const u = data.user
      if (!u) return
      const meta = (u.user_metadata ?? {}) as Record<string, unknown>
      const name = [meta.prenom, meta.nom].filter(x => typeof x === 'string' && x).join(' ')
        || (typeof meta.full_name === 'string' ? meta.full_name : '')
        || (u.email ?? '').split('@')[0]
      setWho(name || null)
    }).catch(() => { /* hors connexion : on affiche « Mon compte » */ })
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured || profileMode || role === 'admin') return
    let disposed = false
    let revision = 0
    const { data } = getSupabase().auth.onAuthStateChange((_event, session) => {
      const current = ++revision
      setAdminAllowed(false)
      if (!session) return
      window.setTimeout(() => {
        if (disposed || current !== revision) return
        void authenticatedFetch('/api/admin/access', { cache: 'no-store' }).then(response => {
          if (!disposed && current === revision) setAdminAllowed(response.ok)
        }).catch(() => { /* Keep the link hidden. */ })
      }, 0)
    })
    return () => { disposed = true; data.subscription.unsubscribe() }
  }, [profileMode, role])

  const initials = (who ?? 'EA').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase()

  return (
    <aside style={{
      width: 240, minHeight: '100vh', background: 'var(--surface)',
      borderRight: '1px solid var(--line)', display: 'flex', flexDirection: 'column',
      position: 'fixed', top: 0, left: 0, zIndex: 10,
    }}>
      {/* Logo : le nom du produit, sans décor */}
      <div style={{ padding: '20px 16px 16px' }}>
        <Link href="/" style={{ textDecoration: 'none', display: 'block' }}>
          <div style={{ fontFamily: 'var(--serif)', fontWeight: 600, fontSize: 22, color: 'var(--ink)', letterSpacing: '-0.02em', lineHeight: 1 }}>
            EtagIA<span style={{ color: 'var(--orange)' }}>.</span>
          </div>
          <div style={{ fontSize: 12, color: 'var(--ink-soft)', marginTop: 4 }}>Académie numérique</div>
        </Link>
      </div>

      {/* Sélecteur de rôle */}
      <div style={{ padding: '0 12px 12px' }}>
        <div style={{ display: 'flex', gap: 2, background: 'var(--surface-2)', borderRadius: 10, padding: 2 }}>
          {ROLES.filter(r => r.id !== 'admin' || (!profileMode && (role === 'admin' || adminAllowed))).map(r => {
            const on = role === r.id
            return (
              <Link key={r.id} href={r.href} aria-current={on ? 'page' : undefined} style={{
                flex: 1, textAlign: 'center', padding: '6px 4px', borderRadius: 8, fontSize: 12, fontWeight: 500,
                background: on ? 'var(--surface)' : 'transparent', color: on ? 'var(--ink)' : 'var(--ink-mut)',
                boxShadow: on ? '0 0 0 1px var(--line)' : 'none', textDecoration: 'none', transition: 'background-color .15s, color .15s',
              }}>{r.label}</Link>
            )
          })}
        </div>
      </div>

      {/* Progression de l'apprenant (jeu) */}
      {role === 'apprenant' && !profileMode && (
        <Link href="/dashboard" aria-label={`Niveau ${lv.level}, ${game.xp} XP, série de ${game.streak} jours`} style={{ display: 'block', margin: '0 12px 12px', padding: '12px 14px', borderRadius: 12, textDecoration: 'none', background: 'linear-gradient(135deg,#E6BB66,#D4A24C)', color: '#0F2237' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13 }}>
            <span style={{ fontWeight: 600 }}>Niv. {lv.level} · {lv.title}</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#0F2237', fontWeight: 700 }}><Flame size={14} strokeWidth={2} /> {game.streak}</span>
          </div>
          <div style={{ height: 6, borderRadius: 3, background: 'rgba(15,34,55,.2)', margin: '8px 0 6px', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${lv.pct * 100}%`, background: '#0F2237', borderRadius: 3, transition: 'width .6s cubic-bezier(.2,.8,.2,1)' }} />
          </div>
          <div style={{ fontSize: 12, opacity: .8, fontVariantNumeric: 'tabular-nums' }}>{game.xp.toLocaleString('fr-FR')} XP</div>
        </Link>
      )}

      {/* Navigation */}
      <nav aria-label="Navigation" style={{ flex: 1, padding: '8px 12px', overflowY: 'auto', borderTop: '1px solid var(--line-soft)' }}>
        <div style={{ fontSize: 12, color: 'var(--ink-soft)', padding: '8px 8px 8px' }}>Navigation</div>
        {nav.map(item => {
          const isRoot = ROOTS.includes(item.href)
          const active = path === item.href || (!isRoot && path.startsWith(item.href + '/'))
          const Icon = item.icon
          return (
            <Link key={item.href} href={item.href} aria-current={active ? 'page' : undefined} className="nav-row" style={{
              display: 'flex', alignItems: 'center', gap: 12, height: 36, padding: '0 8px', borderRadius: 8, marginBottom: 2,
              background: active ? 'var(--surface-2)' : 'transparent',
              boxShadow: active ? 'inset 3px 0 0 #D4A24C' : 'none',
              color: active ? 'var(--ink)' : 'var(--ink-mut)',
              fontSize: 14, fontWeight: active || item.featured ? 500 : 400,
              textDecoration: 'none', transition: 'background-color .15s, color .15s',
            }}>
              <Icon size={18} strokeWidth={1.5} style={{ flexShrink: 0, color: active ? '#8A6212' : 'var(--ink-soft)' }} aria-hidden />
              <span style={{ flex: 1, lineHeight: 1.3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.label}</span>
              {item.tag && (
                <span style={{
                  fontSize: 11, fontWeight: 500, color: item.tag === 'Live' ? 'var(--orange-700)' : 'var(--ink-soft)',
                  fontVariantNumeric: 'tabular-nums',
                }}>{item.tag === 'Live' ? '● Live' : item.tag}</span>
              )}
            </Link>
          )
        })}
      </nav>

      {/* Compte */}
      <div style={{ padding: 12, borderTop: '1px solid var(--line-soft)' }}>
        <Link href="/profil" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 8, borderRadius: 10, textDecoration: 'none' }}>
          <div style={{
            width: 32, height: 32, borderRadius: 16, flexShrink: 0, background: 'var(--surface-2)', color: 'var(--ink-mut)',
            display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 500,
          }}>{initials}</div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--ink)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{who ?? 'Mon compte'}</div>
            <div style={{ fontSize: 12, color: 'var(--ink-soft)' }}>{ROLE_LABEL[role] ?? 'Apprenant'}</div>
          </div>
        </Link>
      </div>

      <style>{`.nav-row:hover{background:var(--surface-2)!important;color:var(--ink)!important;}`}</style>
    </aside>
  )
}
