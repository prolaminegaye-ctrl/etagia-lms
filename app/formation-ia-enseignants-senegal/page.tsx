import type { Metadata } from 'next'
import Link from 'next/link'

const path = '/formation-ia-enseignants-senegal'
const title = 'Formation IA pour enseignants au Sénégal'
const description = 'Préparez une activité avec l’IA, puis évaluez le raisonnement sans IA : exercice en FCFA, corrigé et démonstration gratuite pour enseignants au Sénégal.'

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: path },
  openGraph: { type: 'website', url: path, title, description, images: ['/logo.png'] },
  twitter: { card: 'summary_large_image', title, description, images: ['/logo.png'] },
}

export default function FormationEnseignantsSenegal() {
  return (
    <main className="min-h-screen bg-[#FAF7F0] px-5 py-8 text-[#14202E] sm:px-8 sm:py-12">
      <article className="mx-auto max-w-3xl">
        <nav aria-label="Navigation principale" className="mb-10 flex flex-wrap gap-5 text-sm font-semibold">
          <Link className="text-[#145E63] underline underline-offset-4" href="/">EtagIA Académie</Link>
          <Link className="text-[#145E63] underline underline-offset-4" href="/catalogue-ia">Catalogue IA</Link>
        </nav>
        <header className="mb-10">
          <p className="mb-4 text-sm font-bold uppercase tracking-wider text-[#145E63]">Pédagogie et IA responsable</p>
          <h1 className="text-4xl font-semibold leading-tight sm:text-5xl">{title}</h1>
          <p className="mt-5 text-lg leading-relaxed">Préparer un cours, proposer plusieurs niveaux d’exercice et aider un apprenant à raisonner : l’IA peut te faire gagner du temps sur la préparation. Toi, tu gardes la main sur ce qui est enseigné et évalué.</p>
        </header>
        <div className="space-y-10">
          <section aria-labelledby="pratique">
            <h2 id="pratique" className="mb-3 text-2xl font-semibold">Un exercice prêt à adapter : les pourcentages en FCFA</h2>
            <p className="mb-4 leading-relaxed"><strong>Objectif :</strong> à la fin de la séance, l’élève sait calculer le montant d’une remise et le prix à payer, puis expliquer la différence entre les deux.</p>
            <ol className="list-decimal space-y-3 pl-6 leading-relaxed marker:font-bold">
              <li><strong>Préparer.</strong> Avec Atelier Baobab, prépare deux exercices comparables et un corrigé. Par exemple : « Propose deux situations en FCFA où l’élève calcule une remise et le prix final. Ajoute une erreur fréquente à repérer. » Relis et vérifie les calculs avant la séance.</li>
              <li><strong>S’entraîner.</strong> Propose une réduction de 20 % sur un article à 5 000 FCFA. Avec <Link className="font-semibold text-[#145E63] underline underline-offset-4" href="/tutor">Kocc Barma, le tuteur IA d’EtagIA</Link>, l’apprenant explique sa démarche et demande un indice s’il bloque.</li>
              <li><strong>Vérifier sans IA.</strong> Donne un exercice comparable sur un prix de 8 000 FCFA avec 15 % de remise. Sans tuteur ni IA, l’élève calcule l’économie et le prix à payer, puis explique pourquoi il soustrait la remise du prix initial.</li>
            </ol>
            <details className="mt-5 rounded-xl border border-[#145E63] p-4 leading-relaxed">
              <summary className="cursor-pointer font-semibold text-[#145E63]">Voir le corrigé et la grille de correction</summary>
              <p className="mt-3"><strong>Entraînement :</strong> 5 000 × 20 ÷ 100 = 1 000 FCFA de remise. Le prix à payer est 5 000 − 1 000 = 4 000 FCFA.</p>
              <p className="mt-2"><strong>Sans IA :</strong> 8 000 × 15 ÷ 100 = 1 200 FCFA de remise. Le prix à payer est 8 000 − 1 200 = 6 800 FCFA.</p>
              <p className="mt-2"><strong>Que regarder ?</strong> L’élève applique le pourcentage au prix initial et distingue le montant économisé du prix payé. S’il écrit 1 200 FCFA comme prix final, fais-lui nommer les deux montants avant de corriger.</p>
            </details>
            <p className="mt-5 leading-relaxed">Pour découvrir la démarche avant de créer un compte, <Link className="font-semibold text-[#145E63] underline underline-offset-4" href="/demo-atelier-baobab">essaye la démo Atelier Baobab sans inscription</Link> : objectif, activité et quiz sur des exemples préparés. L’atelier complet nécessite un compte vérifié.</p>
          </section>
          <section aria-labelledby="garde-fous">
            <h2 id="garde-fous" className="mb-3 text-2xl font-semibold">Trois réflexes avant d’utiliser l’IA en classe</h2>
            <ul className="list-disc space-y-2 pl-6 leading-relaxed">
              <li>Choisis d’abord l’objectif d’apprentissage, puis l’outil.</li>
              <li>Appuie-toi sur des exemples adaptés à ton groupe et vérifie les contenus avant de les utiliser.</li>
              <li>Ne transmets pas de noms d’élèves, de copies identifiables ou d’informations confidentielles à un outil d’IA.</li>
            </ul>
            <p className="mt-4 leading-relaxed">Si la connexion est limitée, prépare la fiche et le corrigé en amont : l’exercice final peut se faire sur papier, sans compte ni connexion en salle.</p>
          </section>
          <section aria-labelledby="aller-plus-loin" className="rounded-2xl bg-[#E3F0EB] p-5 sm:p-7">
            <h2 id="aller-plus-loin" className="mb-3 text-2xl font-semibold">Aller plus loin avec EtagIA</h2>
            <p className="mb-4 leading-relaxed">Le catalogue couvre notamment la conception de cours, l’évaluation et l’usage responsable de l’IA. L’accès aux formations complètes se fait sur demande et après validation.</p>
            <Link className="inline-block rounded-xl bg-[#145E63] px-4 py-3 font-semibold text-white hover:bg-[#0F2237] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#145E63]" href="/catalogue-ia">Voir le catalogue de formations IA</Link>
          </section>
        </div>
      </article>
    </main>
  )
}
