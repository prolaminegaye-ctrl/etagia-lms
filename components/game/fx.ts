'use client'
// Effets d'animation (GSAP) partagés par la couche « jeu ».
import gsap from 'gsap'

export const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Gerbe de confettis depuis un point de l'écran (par défaut, le centre). */
export function confetti(opts: { x?: number; y?: number; count?: number } = {}) {
  if (typeof document === 'undefined' || reduced()) return
  const x = opts.x ?? window.innerWidth / 2
  const y = opts.y ?? window.innerHeight / 2.4
  const colors = ['#D4A24C', '#3FB5A4', '#E5806A', '#8FA9DB', '#FFFFFF']
  const layer = document.createElement('div')
  layer.setAttribute('aria-hidden', 'true')
  layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9999;overflow:hidden'
  document.body.appendChild(layer)
  const n = opts.count ?? 60
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i')
    const size = 6 + Math.random() * 7
    p.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${size}px;height:${size * (Math.random() > .5 ? 1 : .45)}px;background:${colors[i % colors.length]};border-radius:${Math.random() > .6 ? '50%' : '2px'}`
    layer.appendChild(p)
    const angle = Math.random() * Math.PI * 2
    const dist = 120 + Math.random() * 280
    gsap.timeline({ onComplete: () => { if (i === n - 1) layer.remove() } })
      .to(p, { x: Math.cos(angle) * dist, y: Math.sin(angle) * dist - 80, rotation: Math.random() * 720 - 360, duration: 0.7, ease: 'power3.out' })
      .to(p, { y: `+=${260 + Math.random() * 220}`, opacity: 0, duration: 0.9 + Math.random() * 0.5, ease: 'power1.in' }, '-=0.15')
  }
}

/** Compte de 0 à `to` dans un élément. */
export function countUp(el: HTMLElement | null, to: number, duration = 0.9, suffix = '') {
  if (!el) return
  if (reduced()) { el.textContent = Math.round(to).toLocaleString('fr-FR') + suffix; return }
  const o = { v: 0 }
  gsap.to(o, { v: to, duration, ease: 'power2.out', onUpdate: () => { el.textContent = Math.round(o.v).toLocaleString('fr-FR') + suffix } })
}
