'use client'

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import gsap from 'gsap'

export function PilotageMotion({ children, className }: { children: ReactNode; className?: string }) {
  const panel = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from(panel.current, { autoAlpha: 0, y: 9, duration: .38, ease: 'power2.out', clearProps: 'opacity,visibility,transform' })
      gsap.from(panel.current?.querySelectorAll('[data-bar]') ?? [], {
        scaleX: 0, transformOrigin: 'left center', stagger: { amount: .16 }, duration: .55, ease: 'power2.out', clearProps: 'transform,transformOrigin',
      })
    })
    return () => media.revert()
  }, [])
  return <div ref={panel} className={className}>{children}</div>
}

type Point = { label: string; first: number; second: number }

export function ComparisonChart({ title, points, firstLabel, secondLabel }: { title: string; points: Point[]; firstLabel: string; secondLabel: string }) {
  const [detail, setDetail] = useState(false)
  const max = Math.max(1, ...points.flatMap(({ first, second }) => [first, second]))
  return <PilotageMotion className="pilot-panel">
    <div className="pilot-panel-head"><h2>{title}</h2><button type="button" className="pilot-toggle" aria-pressed={detail} onClick={() => setDetail(value => !value)}>{detail ? 'Voir le graphique' : 'Voir le tableau'}</button></div>
    {points.length === 0 ? <p>Aucune donnée enregistrée sur cette période.</p> : detail ?
      <div className="admin-table"><table><caption className="pilot-sr">{title}</caption><thead><tr><th scope="col">Libellé</th><th scope="col">{firstLabel}</th><th scope="col">{secondLabel}</th></tr></thead>
        <tbody>{points.map(point => <tr key={point.label}><th scope="row">{point.label}</th><td>{point.first}</td><td>{point.second}</td></tr>)}</tbody>
      </table></div> :
      <><div className="pilot-legend"><span>{firstLabel}</span><span>{secondLabel}</span></div>
        <ul className="pilot-bars">{points.map(point => <li key={point.label}>
          <div className="pilot-bar-label"><span>{point.label}</span><span aria-hidden>{point.first} / {point.second}</span><span className="pilot-sr">{firstLabel} {point.first}, {secondLabel} {point.second}</span></div>
          <div className="pilot-track" aria-hidden><span data-bar style={{ width: (100 * point.first / max) + '%' }} /><span data-bar style={{ width: (100 * point.second / max) + '%' }} /></div>
        </li>)}</ul></>}
  </PilotageMotion>
}
