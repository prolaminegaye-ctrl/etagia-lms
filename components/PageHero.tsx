'use client'
import { ReactNode } from 'react'

interface PageHeroProps {
  eyebrow?: string
  title: string
  subtitle?: string
  actions?: ReactNode
  stats?: { value: string; label: string }[]
}

export default function PageHero({ eyebrow, title, subtitle, actions, stats }: PageHeroProps) {
  return (
    <div data-page-hero style={{ marginBottom: 32, paddingBottom: 24, borderBottom: '1px solid var(--line)' }}>
      {eyebrow && <div style={{ fontSize: 14, color: 'var(--orange-700)', fontWeight: 500, marginBottom: 8, fontFamily: 'var(--sans)' }}>{eyebrow}</div>}
      <h1 style={{ fontSize: 32, fontWeight: 500, color: 'var(--ink)', letterSpacing: '-0.02em', fontFamily: 'var(--serif)' }}>{title}</h1>
      {subtitle && <p style={{ color: 'var(--ink-mut)', fontSize: 16, marginTop: 8, maxWidth: 560, lineHeight: 1.6, fontFamily: 'var(--sans)' }}>{subtitle}</p>}
      {actions && <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 16 }}>{actions}</div>}
      {stats && (
        <div style={{ display: 'flex', gap: 40, flexWrap: 'wrap', marginTop: 24 }}>
          {stats.map(({ value, label }) => (
            <div key={label}>
              <div style={{ fontSize: 28, fontWeight: 500, color: 'var(--ink)', letterSpacing: '-0.02em', fontFamily: 'var(--serif)', fontVariantNumeric: 'tabular-nums' }}>{value}</div>
              <div style={{ fontSize: 13, color: 'var(--ink-soft)', fontFamily: 'var(--sans)' }}>{label}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
