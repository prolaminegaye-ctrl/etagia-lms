import type { Metadata } from 'next'
import SeoAudiencePage from '@/components/SeoAudiencePage'

const path = '/revision-eleves-etudiants'
const title = 'Réviser en ligne : cours gratuits, fiches et tuteur IA'
const description = 'Élèves et étudiants : retrouvez les ressources gratuites de Khan Academy, créez une fiche ou une carte mentale à partir de votre cours et révisez avec Kocc Barma.'

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: path },
  openGraph: { type: 'website', url: path, title, description, images: ['/logo.png'] },
  twitter: { card: 'summary_large_image', title, description, images: ['/logo.png'] },
}

const features = [
  {
    title: 'Ressources gratuites de Khan Academy',
    description: 'Explore des ressources en français en mathématiques, sciences, informatique ou économie. EtagIA en propose une sélection ; les ressources de Khan Academy sont publiées par Khan Academy.',
    href: '/apprenant/khan-academy',
    label: 'Explorer les ressources gratuites',
  },
  {
    title: 'Studio d’étude',
    description: 'Téléverse un cours en PDF, un document Word ou des notes. À partir de ces sources, le Studio peut préparer une fiche de révision, un quiz corrigé ou une carte mentale.',
    href: '/apprenant/studio',
    label: 'Ouvrir le Studio d’étude',
  },
  {
    title: 'Kocc Barma, tuteur socratique',
    description: 'Tu bloques sur une notion ? Explique ce que tu as déjà compris. Kocc Barma te guide par des questions et des indices avant de te proposer une explication.',
    href: '/tutor',
    label: 'Découvrir Kocc Barma',
  },
]

export default function RevisionElevesEtudiants() {
  return (
    <SeoAudiencePage audience="Élèves et étudiants" heading="Réviser tes cours en ligne, à ton rythme" intro="Revois une notion avec des ressources gratuites, transforme ton propre cours en fiches et vérifie que tu sais refaire l’exercice sans aide." features={features}>
      <section aria-labelledby="revision-exemple">
        <h2 id="revision-exemple" className="mb-3 text-2xl font-semibold">Exemple : revoir la photosynthèse avant un contrôle</h2>
        <ol className="list-decimal space-y-2 pl-6 leading-relaxed">
          <li>Choisis une notion ou un chapitre dans les ressources de révision.</li>
          <li>Ajoute tes notes de cours au Studio et génère une carte mentale. Vérifie les termes avec ton cours d’origine.</li>
          <li>Demande à Kocc Barma de te poser une seule question à la fois. Puis ferme l’outil et explique la photosynthèse avec tes propres mots.</li>
        </ol>
      </section>
      <p className="leading-relaxed">Les ressources Khan Academy présentées sont gratuites. Pour utiliser les outils d’EtagIA, crée un compte et vérifie ton adresse e-mail. Ne téléverse pas de document contenant des données personnelles ou confidentielles.</p>
    </SeoAudiencePage>
  )
}
