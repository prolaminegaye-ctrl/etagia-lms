'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import gsap from 'gsap'
import { Flame, Zap, Trophy, Target, NotebookPen, MessagesSquare, Compass, BookOpen, Radio, Lock, Award, ChevronRight, CheckCircle2 } from 'lucide-react'
import { useGame, progress, fresh, award, todayKey, QUESTS, BADGES } from '@/lib/game/store'
import { countUp, reduced } from '@/components/game/fx'
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase/client'

const MISSIONS = [
  { href: '/apprenant/sitoe', icon: Compass, title: 'Sitoë', desc: 'Comprenez une consigne et organisez vos révisions', xp: 'Guide de révision', color: '#A8C6AE' },
  { href: '/apprenant/studio', icon: NotebookPen,    title: "Studio d'étude",    desc: 'Déposez un cours, faites un quiz',    xp: 'jusqu’à +60 XP', color: '#3FB5A4' },
  { href: '/tutor',            icon: MessagesSquare, title: 'Kocc Barma',  desc: 'Trouvez la réponse par vos questions', xp: '+5 XP par échange', color: '#D4A24C' },
  { href: '/cours',            icon: BookOpen,       title: 'Mes cours',          desc: 'Avancez dans vos formations',          xp: 'Coach IA inclus', color: '#8FA9DB' },
  { href: '/live',             icon: Radio,          title: 'Classes en direct',  desc: 'Rejoignez une séance',                 xp: 'Séance en groupe', color: '#E5806A' },
]

const R = 54, C = 2 * Math.PI * R

export default function DashboardPage() {
  const raw = useGame()
  const g = fresh(raw)
  const p = progress(g.xp)
  const root = useRef<HTMLDivElement>(null)
  const xpRef = useRef<HTMLSpanElement>(null)
  const [name, setName] = useState('')

  // Prénom de la personne connectée (lecture seule).
  useEffect(() => {
    if (!isSupabaseConfigured) return
    getSupabase().auth.getUser().then(({ data }) => {
      const m = (data.user?.user_metadata ?? {}) as Record<string, unknown>
      const n = typeof m.prenom === 'string' && m.prenom ? m.prenom : ''
      setName(n)
    }).catch(() => {})
  }, [])

  // Bonus de connexion, une fois par jour.
  useEffect(() => { if (raw.lastDay !== todayKey()) award('daily_login') }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Animations d'entrée (GSAP), désactivées si l'utilisateur préfère moins de mouvement.
  useEffect(() => {
    const ctx = gsap.context(() => {
      if (!reduced()) {
        gsap.from('.g-hero', { y: 24, opacity: 0, duration: 0.6, ease: 'power3.out' })
        gsap.from('.g-ring-arc', { strokeDashoffset: C, duration: 1.2, ease: 'power3.out', delay: 0.15 })
        gsap.from('.g-flame-dot', { scale: 0, opacity: 0, duration: 0.4, stagger: 0.07, ease: 'back.out(2)', delay: 0.4 })
        gsap.from('.g-quest', { x: -24, opacity: 0, duration: 0.5, stagger: 0.08, ease: 'power2.out', delay: 0.3 })
        gsap.from('.g-quest-bar', { scaleX: 0, transformOrigin: 'left center', duration: 0.8, stagger: 0.08, ease: 'power2.out', delay: 0.5 })
        gsap.from('.g-mission', { y: 28, opacity: 0, duration: 0.55, stagger: 0.09, ease: 'power3.out', delay: 0.45 })
        gsap.from('.g-badge', { scale: 0.6, opacity: 0, duration: 0.45, stagger: 0.05, ease: 'back.out(2)', delay: 0.7 })
      }
      countUp(xpRef.current, g.xp, 1.1)
    }, root)
    return () => ctx.revert()
  }, [g.xp])

  const missionHover = (e: React.MouseEvent<HTMLElement>, over: boolean) => {
    if (reduced()) return
    gsap.to(e.currentTarget, { y: over ? -6 : 0, duration: 0.25, ease: 'power2.out' })
  }

  const done = g.questsDone.length
  const week = Array.from({ length: 7 }, (_, i) => i < Math.min(7, g.streak))

  return (
    <div ref={root} style={{ maxWidth: 1120 }}>
      {/* Héros : niveau, XP, série */}
      <section className="g-hero" style={{ position: 'relative', overflow: 'hidden', borderRadius: 24, padding: '32px 36px', background: 'linear-gradient(135deg,#E6BB66 0%,#D4A24C 55%,#B88730 100%)', color: '#0F2237', boxShadow: '0 24px 50px rgba(122,84,16,.28)' }}>
        <div aria-hidden style={{ position: 'absolute', inset: 0, opacity: .5, backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='72' height='72' viewBox='0 0 72 72'%3E%3Cg fill='none' stroke='%230F2237' stroke-opacity='.12' stroke-width='1.2'%3E%3Cpath d='M36 6 L66 36 L36 66 L6 36 Z'/%3E%3Cpath d='M36 22 L50 36 L36 50 L22 36 Z'/%3E%3C/g%3E%3C/svg%3E\")", maskImage: 'linear-gradient(100deg,transparent,#000)', WebkitMaskImage: 'linear-gradient(100deg,transparent,#000)' }} />
        <div style={{ position: 'relative', display: 'flex', gap: 32, alignItems: 'center', flexWrap: 'wrap' }}>
          {/* Anneau de niveau */}
          <div style={{ position: 'relative', width: 140, height: 140, flexShrink: 0 }}>
            <svg width="140" height="140" viewBox="0 0 140 140" role="img" aria-label={`Niveau ${p.level}, ${Math.round(p.pct * 100)} % vers le niveau suivant`}>
              <circle cx="70" cy="70" r={R} fill="none" stroke="rgba(15,34,55,.18)" strokeWidth="10" />
              <circle className="g-ring-arc" cx="70" cy="70" r={R} fill="none" stroke="#0F2237" strokeWidth="10" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - p.pct)} transform="rotate(-90 70 70)" />
            </svg>
            <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center' }}>
              <div><div style={{ fontSize: 12, opacity: .75 }}>Niveau</div><div style={{ fontFamily: 'var(--serif)', fontSize: 44, lineHeight: 1, fontWeight: 500 }}>{p.level}</div></div>
            </div>
          </div>

          <div style={{ flex: 1, minWidth: 260 }}>
            <div style={{ fontSize: 14, color: '#4A3207', fontWeight: 600 }}>{name ? `Bonjour ${name}` : 'Bonjour'} · {p.title}</div>
            <h1 style={{ color: '#0F2237', fontSize: 'clamp(28px,3.2vw,40px)', fontWeight: 500, margin: '6px 0 12px' }}>
              <span ref={xpRef}>0</span> XP
            </h1>
            <div style={{ height: 10, borderRadius: 5, background: 'rgba(15,34,55,.18)', overflow: 'hidden', maxWidth: 440 }}>
              <div style={{ height: '100%', width: `${p.pct * 100}%`, background: '#0F2237', borderRadius: 5, transition: 'width .8s cubic-bezier(.2,.8,.2,1)' }} />
            </div>
            <div style={{ marginTop: 8, fontSize: 14, opacity: .8 }}>Encore {Math.max(0, p.to - g.xp)} XP pour le niveau {p.level + 1}</div>
          </div>

          {/* Série */}
          <div style={{ background: 'rgba(255,255,255,.4)', border: '1px solid rgba(15,34,55,.18)', borderRadius: 16, padding: '16px 20px', minWidth: 230 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
              <Flame size={20} color="#8F3A28" strokeWidth={2} /> <b style={{ fontSize: 22, fontFamily: 'var(--serif)', fontWeight: 500 }}>{g.streak}</b> jour{g.streak > 1 ? 's' : ''} de suite
            </div>
            <div style={{ display: 'flex', gap: 6, margin: '12px 0 8px' }}>
              {week.map((on, i) => <span key={i} className="g-flame-dot" style={{ width: 22, height: 22, borderRadius: 11, background: on ? '#0F2237' : 'rgba(15,34,55,.15)', display: 'grid', placeItems: 'center' }}>{on && <Flame size={12} color="#D4A24C" strokeWidth={2.5} />}</span>)}
            </div>
            <div style={{ fontSize: 13, opacity: .75 }}>Record : {Math.max(g.best, g.streak)} j · Aujourd’hui : +{g.today} XP</div>
          </div>
        </div>
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.15fr) minmax(0,1fr)', gap: 24, marginTop: 24 }} className="g-cols">
        {/* Quêtes */}
        <section style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 20, padding: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ fontSize: 20, display: 'flex', alignItems: 'center', gap: 8 }}><Target size={20} strokeWidth={1.75} /> Quêtes du jour</h2>
            <span style={{ fontSize: 14, color: 'var(--ink-soft)' }}>{done}/{QUESTS.length} terminées</span>
          </div>
          <div style={{ display: 'grid', gap: 12 }}>
            {QUESTS.map(q => {
              const val = g.quests[q.id]; const ok = g.questsDone.includes(q.id)
              return (
                <div key={q.id} className="g-quest" style={{ padding: '12px 16px', borderRadius: 12, background: ok ? '#F6EBD3' : 'var(--surface-2)', border: `1px solid ${ok ? '#D4A24C' : 'transparent'}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, fontSize: 15 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 500 }}>{ok ? <CheckCircle2 size={18} color="#8A6212" /> : <Zap size={18} color="var(--ink-soft)" />} {q.label}</span>
                    <span style={{ fontSize: 13, color: ok ? '#8A6212' : 'var(--ink-soft)', fontWeight: 600, whiteSpace: 'nowrap' }}>+{q.bonus} XP</span>
                  </div>
                  <div style={{ height: 6, borderRadius: 3, background: 'rgba(15,34,55,.1)', marginTop: 10, overflow: 'hidden' }}>
                    <div className="g-quest-bar" style={{ height: '100%', width: `${(val / q.goal) * 100}%`, background: ok ? '#D4A24C' : '#3FB5A4', borderRadius: 3 }} />
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* Missions */}
        <section>
          <h2 style={{ fontSize: 20, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}><Trophy size={20} strokeWidth={1.75} /> Missions</h2>
          <div style={{ display: 'grid', gap: 12 }}>
            {MISSIONS.map(m => (
              <Link key={m.href} href={m.href} className="g-mission" onMouseEnter={e => missionHover(e, true)} onMouseLeave={e => missionHover(e, false)}
                style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '16px 18px', background: 'var(--surface)', border: '1px solid var(--line)', borderLeft: `4px solid ${m.color}`, borderRadius: 14, textDecoration: 'none', color: 'var(--ink)' }}>
                <span style={{ width: 44, height: 44, borderRadius: 12, background: m.color, display: 'grid', placeItems: 'center', color: '#0F2237', flexShrink: 0 }}><m.icon size={22} strokeWidth={1.75} /></span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'block', fontWeight: 600, fontSize: 16 }}>{m.title}</span>
                  <span style={{ display: 'block', fontSize: 14, color: 'var(--ink-mut)' }}>{m.desc}</span>
                </span>
                <span style={{ fontSize: 13, color: '#8A6212', fontWeight: 600, textAlign: 'right' }}>{m.xp}</span>
                <ChevronRight size={18} color="var(--ink-soft)" />
              </Link>
            ))}
          </div>
        </section>
      </div>

      {/* Badges */}
      <section style={{ marginTop: 24, background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 20, padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ fontSize: 20, display: 'flex', alignItems: 'center', gap: 8 }}><Award size={20} strokeWidth={1.75} /> Badges</h2>
          <span style={{ fontSize: 14, color: 'var(--ink-soft)' }}>{g.badges.length}/{BADGES.length} débloqués</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(160px,1fr))', gap: 12 }}>
          {BADGES.map(b => {
            const on = g.badges.includes(b.id)
            return (
              <div key={b.id} className="g-badge" style={{ textAlign: 'center', padding: '18px 12px', borderRadius: 14, background: on ? 'linear-gradient(160deg,#F6EBD3,#EBD6A6)' : 'var(--surface-2)', border: `1px solid ${on ? '#D4A24C' : 'var(--line)'}`, opacity: on ? 1 : .7 }}>
                <div style={{ width: 48, height: 48, borderRadius: 24, margin: '0 auto 10px', display: 'grid', placeItems: 'center', background: on ? '#B07F2A' : 'rgba(15,34,55,.12)', color: on ? '#fff' : 'var(--ink-soft)' }}>
                  {on ? <Award size={24} strokeWidth={1.75} /> : <Lock size={20} strokeWidth={1.75} />}
                </div>
                <div style={{ fontWeight: 600, fontSize: 15 }}>{b.label}</div>
                <div style={{ fontSize: 13, color: 'var(--ink-mut)', marginTop: 2 }}>{b.hint}</div>
              </div>
            )
          })}
        </div>
      </section>
      <style>{`@media (max-width: 980px){ .g-cols{ grid-template-columns: 1fr !important; } }`}</style>
    </div>
  )
}
