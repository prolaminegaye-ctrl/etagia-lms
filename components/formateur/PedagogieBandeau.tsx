'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import gsap from 'gsap'
import { ArrowRight, Sparkles } from 'lucide-react'
import { AFFICHES, categorieDe, imageUrl } from '@/lib/pedagogie-illustree'
import { useVues } from './PedagogieIllustree'

const NAVY = '#0F2237', GOLD = '#D4A24C'

/** Affiche du jour : change chaque jour, identique pour tous les visiteurs ce jour-là. */
function afficheDuJour() {
  const jour = Math.floor(Date.now() / 86_400_000)
  return AFFICHES[jour % AFFICHES.length]
}

export default function PedagogieBandeau() {
  const piste = useRef<HTMLDivElement>(null)
  const vues = useVues().length
  const [duJour] = useState(afficheDuJour)

  // Défilement continu, en pause au survol ou au focus
  useEffect(() => {
    const el = piste.current
    if (!el) return
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const tween = gsap.to(el, { xPercent: -50, duration: 90, ease: 'none', repeat: -1 })
      const stop = () => tween.pause(), go = () => tween.resume()
      el.addEventListener('mouseenter', stop); el.addEventListener('mouseleave', go)
      el.addEventListener('focusin', stop); el.addEventListener('focusout', go)
      gsap.from('[data-pi-bandeau] [data-in]', { autoAlpha: 0, y: 16, duration: .6, stagger: .1, ease: 'power3.out' })
      return () => {
        tween.kill()
        el.removeEventListener('mouseenter', stop); el.removeEventListener('mouseleave', go)
        el.removeEventListener('focusin', stop); el.removeEventListener('focusout', go)
      }
    })
    return () => mm.revert()
  }, [])

  const c = categorieDe(duJour)
  const piles = [...AFFICHES, ...AFFICHES]

  return (
    <section data-pi-bandeau aria-label="La pédagogie illustrée"
      style={{ marginTop: 24, borderRadius: 24, overflow: 'hidden', background: `linear-gradient(140deg,${NAVY},#21456B)`, color: '#fff', boxShadow: '0 20px 44px rgba(15,34,55,.25)' }}>
      <div style={{ padding: '26px 32px 18px', display: 'flex', gap: 24, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <div data-in style={{ flex: '1 1 380px', maxWidth: 560 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: GOLD, color: NAVY, fontSize: 12, fontWeight: 700, padding: '4px 10px', borderRadius: 99 }}>
            <Sparkles size={13} aria-hidden /> Nouveau
          </span>
          <h2 style={{ fontSize: 'clamp(22px,2.4vw,30px)', fontWeight: 500, margin: '10px 0 6px', color: '#fff' }}>La pédagogie illustrée : 34 affiches à garder sous la main</h2>
          <p style={{ fontSize: 15, lineHeight: 1.6, color: 'rgba(255,255,255,.85)' }}>
            Alignement pédagogique, rétroaction, classe inversée, évaluation… Chaque notion tient sur une affiche. {vues > 0 ? `Vous en avez consulté ${vues} sur ${AFFICHES.length}.` : 'Commencez par celle du jour.'}
          </p>
          <Link href="/formateur/pedagogie-illustree" style={{ marginTop: 16, background: GOLD, color: NAVY, fontWeight: 600, fontSize: 15, padding: '11px 20px', borderRadius: 10, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            Explorer les affiches <ArrowRight size={17} aria-hidden />
          </Link>
        </div>
        <Link data-in href={`/formateur/pedagogie-illustree?n=${duJour.n}`} aria-label={`Affiche du jour : ${duJour.titre}`}
          style={{ flex: '0 1 260px', textDecoration: 'none', color: 'inherit', background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.2)', borderRadius: 16, padding: 10 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: GOLD, margin: '2px 4px 8px' }}>Affiche du jour · {c.label}</div>
          <div style={{ aspectRatio: '4 / 3', background: '#fff', borderRadius: 10, display: 'grid', placeItems: 'center', overflow: 'hidden' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageUrl(duJour)} alt="" loading="lazy" referrerPolicy="no-referrer" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          </div>
          <div style={{ fontSize: 14, fontWeight: 600, margin: '8px 4px 2px', lineHeight: 1.35 }}>{duJour.titre}</div>
        </Link>
      </div>

      <div style={{ overflow: 'hidden', padding: '4px 0 22px', maskImage: 'linear-gradient(90deg,transparent,#000 6%,#000 94%,transparent)', WebkitMaskImage: 'linear-gradient(90deg,transparent,#000 6%,#000 94%,transparent)' }}>
        <div ref={piste} style={{ display: 'flex', gap: 12, width: 'max-content', paddingLeft: 12 }}>
          {piles.map((a, i) => (
            <Link key={`${a.n}-${i}`} href={`/formateur/pedagogie-illustree?n=${a.n}`} tabIndex={i < AFFICHES.length ? 0 : -1} aria-hidden={i >= AFFICHES.length}
              aria-label={i < AFFICHES.length ? a.titre : undefined}
              style={{ flex: '0 0 auto', width: 168, background: '#fff', borderRadius: 12, overflow: 'hidden', textDecoration: 'none' }}>
              <div style={{ aspectRatio: '4 / 3', display: 'grid', placeItems: 'center' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imageUrl(a)} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
              </div>
              <div style={{ padding: '6px 10px 8px', fontSize: 12, fontWeight: 600, color: NAVY, lineHeight: 1.3, minHeight: 36 }}>{a.titre}</div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
