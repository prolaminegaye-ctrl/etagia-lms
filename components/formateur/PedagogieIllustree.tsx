'use client'
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowLeft, ArrowRight, CheckCircle2, Download, ExternalLink, Search, X } from 'lucide-react'
import {
  AFFICHES, CATEGORIES, SOURCE_NOM, SOURCE_URL, categorieDe, imageUrl, pdfUrl,
  type Affiche, type CategorieId,
} from '@/lib/pedagogie-illustree'

const NAVY = '#0F2237', GOLD = '#D4A24C'
export const VUES_KEY = 'etagia_pedagogie_vues_v1'

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

const EVT = 'etagia-pedagogie-vues'

function lireBrut(): string {
  try { return localStorage.getItem(VUES_KEY) ?? '[]' } catch { return '[]' }
}

function analyser(brut: string): number[] {
  try {
    const v = JSON.parse(brut)
    return Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number') : []
  } catch { return [] }
}

export function lireVues(): number[] { return analyser(lireBrut()) }

/** Affiches déjà consultées, stockées dans ce navigateur (localStorage). */
export function useVues(): number[] {
  const brut = useSyncExternalStore(
    cb => { window.addEventListener(EVT, cb); window.addEventListener('storage', cb); return () => { window.removeEventListener(EVT, cb); window.removeEventListener('storage', cb) } },
    lireBrut,
    () => '[]',
  )
  return useMemo(() => analyser(brut), [brut])
}

function ajouterVue(n: number) {
  const prev = lireVues()
  if (prev.includes(n)) return
  try { localStorage.setItem(VUES_KEY, JSON.stringify([...prev, n])) } catch { /* stockage indisponible */ }
  window.dispatchEvent(new Event(EVT))
}

export default function PedagogieIllustree({ ouvrirN }: { ouvrirN?: number }) {
  const [cat, setCat] = useState<CategorieId | 'toutes'>('toutes')
  const [q, setQ] = useState('')
  const [ouverte, setOuverte] = useState<Affiche | null>(() => (ouvrirN ? AFFICHES.find(x => x.n === ouvrirN) ?? null : null))
  const vues = useVues()
  const grille = useRef<HTMLDivElement>(null)
  const racine = useRef<HTMLDivElement>(null)

  const liste = useMemo(() => {
    const nq = norm(q.trim())
    return AFFICHES.filter(a =>
      (cat === 'toutes' || a.categorie === cat) && (!nq || norm(a.titre).includes(nq)))
  }, [cat, q])

  const marquerVue = useCallback((n: number) => ajouterVue(n), [])

  // Entrée du bandeau + apparition des cartes au défilement
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger)
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('[data-pi-hero] > *', { autoAlpha: 0, y: 18, duration: .6, stagger: .09, ease: 'power3.out' })
    })
    return () => mm.revert()
  }, [])

  // Animation de la grille à chaque changement de filtre
  useEffect(() => {
    const el = grille.current
    if (!el) return
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const cartes = el.querySelectorAll<HTMLElement>('[data-carte]')
      ScrollTrigger.batch(cartes, {
        start: 'top 92%',
        once: true,
        onEnter: batch => gsap.fromTo(batch,
          { autoAlpha: 0, y: 28, scale: .96 },
          { autoAlpha: 1, y: 0, scale: 1, duration: .55, stagger: .06, ease: 'power3.out', overwrite: true }),
      })
      gsap.set(cartes, { autoAlpha: 0 })
      ScrollTrigger.refresh()
    })
    return () => mm.revert()
  }, [liste])

  const progression = Math.round((vues.length / AFFICHES.length) * 100)

  return (
    <div ref={racine} style={{ maxWidth: 1240 }}>
      {/* Héros */}
      <section data-pi-hero style={{ position: 'relative', overflow: 'hidden', borderRadius: 24, padding: '34px 40px', background: `linear-gradient(140deg,${NAVY} 0%,#17324E 60%,#21456B 100%)`, color: '#fff', boxShadow: '0 24px 50px rgba(15,34,55,.28)' }}>
        <div aria-hidden style={{ position: 'absolute', right: -60, top: -60, width: 260, height: 260, borderRadius: '50%', background: `radial-gradient(circle,${GOLD}55,transparent 70%)` }} />
        <div style={{ position: 'relative', fontSize: 13, fontWeight: 600, color: GOLD, letterSpacing: '.02em' }}>Bibliothèque de l’enseignant · 34 affiches</div>
        <h1 style={{ position: 'relative', fontSize: 'clamp(28px,3.2vw,42px)', fontWeight: 500, margin: '8px 0 10px', color: '#fff' }}>La pédagogie illustrée</h1>
        <p style={{ position: 'relative', fontSize: 16, lineHeight: 1.6, maxWidth: 640, color: 'rgba(255,255,255,.85)' }}>
          Des objectifs d’apprentissage à l’enseignement à distance : un regard scientifique et ludique, en une affiche par notion. Touchez une carte pour l’agrandir, puis naviguez au clavier.
        </p>
        <div style={{ position: 'relative', marginTop: 20, display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div role="progressbar" aria-label="Affiches consultées" aria-valuemin={0} aria-valuemax={AFFICHES.length} aria-valuenow={vues.length}
            style={{ flex: '0 1 280px', height: 8, borderRadius: 99, background: 'rgba(255,255,255,.18)', overflow: 'hidden' }}>
            <div style={{ width: `${progression}%`, height: '100%', background: GOLD, borderRadius: 99, transition: 'width .5s ease' }} />
          </div>
          <span style={{ fontSize: 14, color: 'rgba(255,255,255,.85)' }}>{vues.length} / {AFFICHES.length} consultées</span>
        </div>
      </section>

      {/* Filtres */}
      <div style={{ marginTop: 24, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <label style={{ position: 'relative', flex: '1 1 260px', maxWidth: 360 }}>
          <span className="sr-only" style={srOnly}>Rechercher une affiche</span>
          <Search size={16} aria-hidden style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-soft)' }} />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Rechercher : rétroaction, Bloom, classe…"
            style={{ width: '100%', padding: '10px 12px 10px 36px', borderRadius: 10, border: '1px solid var(--line)', background: 'var(--surface)', fontSize: 15 }} />
        </label>
        <div role="group" aria-label="Filtrer par thème" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Chip actif={cat === 'toutes'} onClick={() => setCat('toutes')}>Toutes ({AFFICHES.length})</Chip>
          {CATEGORIES.map(c => {
            const nb = AFFICHES.filter(a => a.categorie === c.id).length
            return <Chip key={c.id} actif={cat === c.id} couleur={c.couleur} onClick={() => setCat(c.id)}>{c.label} ({nb})</Chip>
          })}
        </div>
      </div>

      {/* Grille */}
      <div ref={grille} style={{ marginTop: 20, display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))', gap: 16 }}>
        {liste.map(a => {
          const c = categorieDe(a); const vue = vues.includes(a.n)
          return (
            <button key={a.n} data-carte type="button" onClick={() => setOuverte(a)} className="pi-carte"
              aria-label={`Ouvrir l’affiche ${a.n} : ${a.titre}`}
              style={{ textAlign: 'left', padding: 0, cursor: 'pointer', overflow: 'hidden', background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 16, display: 'block' }}>
              <div style={{ position: 'relative', aspectRatio: '4 / 3', background: 'var(--surface-2)' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imageUrl(a)} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer"
                  style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }} />
                <span style={{ position: 'absolute', top: 10, left: 10, background: c.couleur, color: '#fff', fontSize: 12, fontWeight: 600, padding: '3px 9px', borderRadius: 99 }}>{String(a.n).padStart(2, '0')}</span>
                {vue && <CheckCircle2 size={20} aria-label="Déjà consultée" style={{ position: 'absolute', top: 9, right: 9, color: '#1E7F74', background: '#fff', borderRadius: '50%' }} />}
              </div>
              <div style={{ padding: '12px 16px 14px' }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: c.couleur }}>{c.label}</div>
                <div style={{ fontWeight: 600, fontSize: 15, color: NAVY, marginTop: 3, lineHeight: 1.35 }}>{a.titre}</div>
              </div>
            </button>
          )
        })}
      </div>

      {liste.length === 0 && (
        <p style={{ marginTop: 28, textAlign: 'center', color: 'var(--ink-mut)' }}>Aucune affiche ne correspond à votre recherche.</p>
      )}

      <p style={{ marginTop: 28, fontSize: 13, lineHeight: 1.6, color: 'var(--ink-soft)' }}>
        Affiches © {SOURCE_NOM}, présentées avec leur lien d’origine. <a href={SOURCE_URL} target="_blank" rel="noopener noreferrer" style={{ color: '#8A6212', fontWeight: 600 }}>Voir la série complète sur enseigner.hec.ca</a>.
      </p>

      {ouverte && (
        <Visionneuse affiche={ouverte} onFermer={() => setOuverte(null)} onChoisir={setOuverte} onVue={marquerVue} />
      )}

      <style>{`
        .pi-carte{transition:transform .2s ease,box-shadow .2s ease,border-color .2s ease;}
        .pi-carte:hover,.pi-carte:focus-visible{transform:translateY(-4px) rotate(-.4deg);box-shadow:0 18px 36px rgba(15,34,55,.16);border-color:${GOLD};outline:none;}
        @media (prefers-reduced-motion: reduce){ .pi-carte{transition:none;} .pi-carte:hover{transform:none;} }
      `}</style>
    </div>
  )
}

const srOnly: React.CSSProperties = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' }

function Chip({ actif, couleur = NAVY, onClick, children }: { actif: boolean; couleur?: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={actif}
      style={{ cursor: 'pointer', fontSize: 14, fontWeight: 500, padding: '7px 14px', borderRadius: 99, border: `1px solid ${actif ? couleur : 'var(--line)'}`, background: actif ? couleur : 'var(--surface)', color: actif ? '#fff' : 'var(--ink)', transition: 'background .15s ease' }}>
      {children}
    </button>
  )
}

function Visionneuse({ affiche, onFermer, onChoisir, onVue }: {
  affiche: Affiche; onFermer: () => void; onChoisir: (a: Affiche) => void; onVue: (n: number) => void
}) {
  const fond = useRef<HTMLDivElement>(null)
  const boite = useRef<HTMLDivElement>(null)
  const img = useRef<HTMLImageElement>(null)
  const fermer = useRef<HTMLButtonElement>(null)
  const idx = AFFICHES.findIndex(a => a.n === affiche.n)
  const c = categorieDe(affiche)

  const aller = useCallback((d: number) => {
    onChoisir(AFFICHES[(idx + d + AFFICHES.length) % AFFICHES.length])
  }, [idx, onChoisir])

  // Ouverture : fondu du voile + zoom de la boîte
  useEffect(() => {
    const dernier = document.activeElement as HTMLElement | null
    fermer.current?.focus()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from(fond.current, { autoAlpha: 0, duration: .25 })
      gsap.from(boite.current, { autoAlpha: 0, y: 30, scale: .94, duration: .4, ease: 'back.out(1.4)' })
    })
    return () => { mm.revert(); document.body.style.overflow = prev; dernier?.focus?.() }
  }, [])

  // Changement d'affiche : glissement de l'image + marquage « vue »
  useEffect(() => {
    onVue(affiche.n)
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo(img.current, { autoAlpha: 0, x: 24 }, { autoAlpha: 1, x: 0, duration: .35, ease: 'power2.out' })
    })
    return () => mm.revert()
  }, [affiche.n, onVue])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFermer()
      else if (e.key === 'ArrowRight') aller(1)
      else if (e.key === 'ArrowLeft') aller(-1)
      else if (e.key === 'Tab') {
        const f = boite.current?.querySelectorAll<HTMLElement>('button,a[href]')
        if (!f?.length) return
        const first = f[0], last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [aller, onFermer])

  const btn: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 8, padding: '9px 16px', borderRadius: 10, fontSize: 14, fontWeight: 600, cursor: 'pointer', textDecoration: 'none', border: '1px solid var(--line)', background: 'var(--surface)', color: NAVY }

  return (
    <div ref={fond} onClick={e => { if (e.target === e.currentTarget) onFermer() }}
      style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(10,20,32,.78)', display: 'grid', placeItems: 'center', padding: 16 }}>
      <div ref={boite} role="dialog" aria-modal="true" aria-label={affiche.titre}
        style={{ width: 'min(1040px,100%)', maxHeight: '94vh', overflow: 'auto', background: 'var(--surface)', borderRadius: 20, padding: 20, display: 'grid', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: c.couleur }}>{String(affiche.n).padStart(2, '0')} / {AFFICHES.length} · {c.label}</div>
            <h2 style={{ fontSize: 22, fontWeight: 500, color: NAVY, marginTop: 2 }}>{affiche.titre}</h2>
          </div>
          <button ref={fermer} type="button" onClick={onFermer} aria-label="Fermer" style={{ ...btn, padding: 8 }}><X size={18} /></button>
        </div>
        <div style={{ background: 'var(--surface-2)', borderRadius: 12, display: 'grid', placeItems: 'center', minHeight: 240 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={img} src={imageUrl(affiche)} alt={`Affiche : ${affiche.titre}`} referrerPolicy="no-referrer"
            style={{ maxWidth: '100%', maxHeight: '66vh', objectFit: 'contain', display: 'block' }} />
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" onClick={() => aller(-1)} style={btn}><ArrowLeft size={16} /> Précédente</button>
            <button type="button" onClick={() => aller(1)} style={btn}>Suivante <ArrowRight size={16} /></button>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <a href={pdfUrl(affiche)} target="_blank" rel="noopener noreferrer" style={{ ...btn, background: GOLD, borderColor: GOLD }}><Download size={16} /> Ouvrir le PDF</a>
            <a href={SOURCE_URL} target="_blank" rel="noopener noreferrer" style={btn}><ExternalLink size={16} /> Source HEC</a>
          </div>
        </div>
      </div>
    </div>
  )
}
