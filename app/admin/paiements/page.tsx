import Link from 'next/link'
import PageHero from '@/components/PageHero'

const providers = [
  { name: 'Wave', detail: 'Le suivi des commandes existe déjà. L’encaissement automatisé requiert un compte Wave Business et un accès Checkout.', url: 'https://docs.wave.com/checkout' },
  { name: 'Orange Money', detail: 'Le suivi des commandes existe déjà. Pour automatiser l’encaissement, demandez un accès marchand Web Payment à Orange.', url: 'https://developer.orange.com/apis/om-webpay' },
  { name: 'Stripe', detail: 'Le suivi des commandes prend en charge les paiements par carte. Consultez le tableau de bord marchand pour vérifier votre configuration Stripe.', url: 'https://dashboard.stripe.com/' },
]

export default function PaymentsPage() {
  return <>
    <PageHero title="Intégrations de paiement" subtitle="Accédez aux interfaces marchandes et retrouvez les transactions enregistrées dans ETAGIA." />
    <div className="admin-cards">{providers.map(provider => <article className="admin-card" key={provider.name}>
      <h2>{provider.name}</h2><p>{provider.detail}</p><a href={provider.url} target="_blank" rel="noopener noreferrer">Ouvrir {provider.name} ↗</a>
    </article>)}</div>
    <Link href="/admin/commandes">Consulter les commandes ETAGIA →</Link>
  </>
}
