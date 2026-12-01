'use client'
// Couche d'animations « jeu » : notifications d'XP, de badges, de niveau.
import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { Sparkles, Award, Flag, Zap } from 'lucide-react'
import { onNotice, type GameNotice } from '@/lib/game/store'
import { confetti, reduced } from './fx'

type Item = GameNotice & { id: number }

function Toast({ n, onDone }: { n: Item; onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const rm = reduced()
    const hold = n.kind === 'level' ? 3.4 : 2.4
    const tl = gsap.timeline({ onComplete: onDone })
    tl.fromTo(el, { x: rm ? 0 : 60, opacity: 0, scale: rm ? 1 : 0.9 }, { x: 0, opacity: 1, scale: 1, duration: rm ? 0.01 : 0.45, ease: 'back.out(1.6)' })
      .to(el, { opacity: 0, y: rm ? 0 : -12, duration: 0.35, ease: 'power1.in' }, `+=${hold}`)
    if (n.kind === 'level' || n.kind === 'badge') confetti({ count: n.kind === 'level' ? 90 : 40 })
    return () => { tl.kill() }
  }, [n, onDone])

  const base: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', borderRadius: 14, boxShadow: '0 12px 30px rgba(15,34,55,.28)', minWidth: 220, color: '#0F2237', background: 'linear-gradient(135deg,#E6BB66,#D4A24C)', border: '1px solid rgba(15,34,55,.2)' }
  return (
    <div ref={ref} role="status" style={base}>
      {n.kind === 'xp' && <><Zap size={20} color="#0F2237" strokeWidth={2} /><div><div style={{ fontWeight: 700, fontSize: 15, color: '#0F2237' }}>+{n.amount} XP</div><div style={{ fontSize: 13, opacity: .85 }}>{n.label}</div></div></>}
      {n.kind === 'quest' && <><Flag size={20} color="#14594F" strokeWidth={2} /><div><div style={{ fontWeight: 700, fontSize: 15 }}>Quête accomplie · +{n.bonus} XP</div><div style={{ fontSize: 13, opacity: .85 }}>{n.label}</div></div></>}
      {n.kind === 'badge' && <><Award size={22} color="#0F2237" strokeWidth={2} /><div><div style={{ fontWeight: 700, fontSize: 15 }}>Nouveau badge</div><div style={{ fontSize: 13, opacity: .85 }}>{n.label}</div></div></>}
      {n.kind === 'level' && <><Sparkles size={26} color="#0F2237" strokeWidth={2} /><div><div style={{ fontWeight: 700, fontSize: 18, color: '#0F2237' }}>Niveau {n.level}</div><div style={{ fontSize: 14, opacity: .9 }}>Nouveau titre : {n.title}</div></div></>}
    </div>
  )
}

export default function GameLayer() {
  const [items, setItems] = useState<Item[]>([])
  const seq = useRef(0)
  useEffect(() => onNotice(n => setItems(cur => [...cur.slice(-3), { ...n, id: ++seq.current }])), [])
  return (
    <div aria-live="polite" style={{ position: 'fixed', right: 20, bottom: 20, zIndex: 9998, display: 'grid', gap: 8, pointerEvents: 'none' }}>
      {items.map(n => <Toast key={n.id} n={n} onDone={() => setItems(cur => cur.filter(x => x.id !== n.id))} />)}
    </div>
  )
}
