import Link from 'next/link'
import PageHero from '@/components/PageHero'
import { LearningMetrics } from '@/components/admin/LearningMetrics'

const shortcuts = [
  ['/admin/demandes', 'Demandes d’accès', 'Examiner les demandes de rôles et d’accès à la marketplace.'],
  ['/catalogue-ia', 'Catalogue de formations IA', 'Autoriser ou retirer l’accès aux formations.'],
  ['/admin/connexions', 'Connexions', 'Consulter les inscriptions et les connexions récentes.'],
  ['/admin/commandes', 'Commandes', 'Examiner les paiements reçus.'],
  ['/admin/paiements', 'Intégrations de paiement', 'Consulter les parcours Wave, Orange Money et Stripe.'],
  ['/admin/audience', 'Audience', 'Observer les pages consultées et la répartition des visites.'],
] as const

export default function AdminDashboard() {
  return <>
    <PageHero title="Vue d’ensemble" subtitle="Pilotez les accès, l’activité pédagogique et les paiements d’ETAGIA." />
    <h2>Activité pédagogique sur 30 jours</h2>
    <LearningMetrics overview />
    <p><Link href="/admin/analytics">Analyser la progression par formation →</Link></p>
    <h2>Accès rapides</h2>
    <div className="admin-cards">{shortcuts.map(([href, label, description]) =>
      <Link href={href} className="admin-card" key={href}><h3>{label} →</h3><p>{description}</p></Link>
    )}</div>
  </>
}
