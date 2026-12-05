import type { Metadata } from 'next'
import Link from 'next/link'
import SeoAudiencePage from '@/components/SeoAudiencePage'

const path = '/outils-ia-formateurs'
const title = 'Outils IA pour enseignants et formateurs : quiz, plans et tableau blanc'
const description = 'Préparez vos séances avec Atelier Baobab, découvrez les formations IA d’EtagIA et animez une activité sur le tableau blanc numérique.'

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: path },
  openGraph: { type: 'website', url: path, title, description, images: ['/logo.png'] },
  twitter: { card: 'summary_large_image', title, description, images: ['/logo.png'] },
}

const features = [
  {
    title: 'Catalogue de formations IA',
    description: 'Explorez les parcours consacrés à l’IA éducative, à la conception pédagogique et à l’évaluation. Créez un compte et déposez une demande : l’accès aux formations est accordé après validation.',
    href: '/catalogue-ia',
    label: 'Consulter le catalogue',
  },
  {
    title: 'Atelier Baobab',
    description: 'Préparez un brouillon de quiz corrigé, de plan de séance ou de déroulé de formation. Adaptez le niveau, relisez les propositions et décidez de ce que vous gardez.',
    href: '/formateur/outils-ia',
    label: 'Ouvrir Atelier Baobab',
  },
  {
    title: 'Tableau blanc numérique',
    description: 'Dessinez un schéma, expliquez une méthode ou animez un exercice visuel. Le tableau permet de partager une salle et d’exporter le travail en image.',
    href: '/formateur/tableau-blanc',
    label: 'Ouvrir le tableau blanc',
  },
]

export default function OutilsIaFormateurs() {
  return (
    <SeoAudiencePage audience="Enseignants et formateurs" heading="Outils IA pour préparer, animer et évaluer vos formations" intro="Des outils pour construire une séance, préparer un quiz et expliquer une notion au tableau. L’IA propose des brouillons ; vous gardez la main sur les objectifs, le contenu et l’évaluation." features={features}>
      <section aria-labelledby="formateurs-exemple">
        <h2 id="formateurs-exemple" className="mb-3 text-2xl font-semibold">Exemple : préparer une séance de 45 minutes</h2>
        <ol className="list-decimal space-y-2 pl-6 leading-relaxed">
          <li>Dans Atelier Baobab, précisez le public, la durée et ce que les apprenants devront savoir faire.</li>
          <li>Préparez une activité et un quiz court. Vérifiez les questions, les réponses et leur adéquation avec l’objectif.</li>
          <li>Au tableau blanc, faites expliquer une réponse par le groupe, puis proposez une application individuelle sans assistance.</li>
        </ol>
      </section>
      <p className="leading-relaxed">Pour un exemple ancré dans un contexte sénégalais, consultez la <Link className="font-semibold text-[#145E63] underline underline-offset-4" href="/formation-ia-enseignants-senegal">page de formation IA pour enseignants au Sénégal</Link>.</p>
    </SeoAudiencePage>
  )
}
