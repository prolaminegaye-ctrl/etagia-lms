'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { ChevronRight, PanelLeft, Search } from 'lucide-react'

const groups = [
  ['Pilotage', [['', 'Vue d’ensemble'], ['analytics', 'Suivi des apprentissages'], ['audience', 'Audience'], ['connexions', 'Connexions']]],
  ['Académie', [['demandes', 'Demandes d’accès'], ['users', 'Utilisateurs'], ['cours', 'Cours'], ['orgs', 'Organisations'], ['team', 'Équipe']]],
  ['Commerce', [['market', 'Marketplace'], ['commandes', 'Commandes'], ['paiements', 'Intégrations de paiement'], ['revenus', 'Revenus'], ['factures', 'Factures'], ['devis', 'Devis'], ['comptabilite', 'Comptabilité'], ['crm', 'CRM']]],
  ['Configuration', [['export', 'Exports'], ['plugins', 'Plugins et LTI'], ['white-label', 'Marque blanche']]],
] as const

const examples = ['cours', 'orgs', 'team', 'revenus', 'factures', 'devis', 'comptabilite', 'crm']

export function AdminWorkspace({ children }: { children: React.ReactNode }) {
  const path = usePathname()
  const current = path.split('/')[2] ?? ''
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const title = groups.flatMap(([, entries]) => [...entries]).find(([id]) => id === current)?.[1] ?? 'Administration'
  const normalized = query.trim().toLocaleLowerCase('fr').normalize('NFD').replace(/\p{Diacritic}/gu, '')
  return <div className="admin-workspace">
    <aside id="admin-navigation" className="admin-nav" data-open={open}>
      <Link href="/admin" className="admin-brand" onClick={() => setOpen(false)}>EtagIA<span>.</span></Link>
      <label className="admin-search"><Search size={16} aria-hidden /><input type="search" aria-label="Rechercher une rubrique" placeholder="Rechercher une rubrique" value={query} onChange={event => setQuery(event.target.value)} /></label>
      <nav aria-label="Navigation de l’administration">
        {groups.map(([group, entries]) => {
          const visible = entries.filter(([, label]) => label.toLocaleLowerCase('fr').normalize('NFD').replace(/\p{Diacritic}/gu, '').includes(normalized))
          return visible.length > 0 && <div className="admin-nav-group" key={group}><h2>{group}</h2>
            {visible.map(([id, label]) => <Link key={id} href={id ? '/admin/' + id : '/admin'} aria-current={current === id ? 'page' : undefined} onClick={() => setOpen(false)}>{label}</Link>)}
          </div>
        })}
      </nav>
      <Link className="admin-back" href="/">Retour à ETAGIA</Link>
    </aside>
    <div className="admin-body">
      <header className="admin-top"><button type="button" className="admin-menu" aria-label="Afficher les rubriques" aria-controls="admin-navigation" aria-expanded={open} onClick={() => setOpen(value => !value)}><PanelLeft size={20} /></button><Link href="/admin">Administration</Link><ChevronRight size={14} aria-hidden /><span>{title}</span></header>
      <main className="admin-content">
        {examples.includes(current) && <p className="admin-notice">Cet écran contient des données de démonstration.</p>}
        {children}
      </main>
    </div>
  </div>
}
