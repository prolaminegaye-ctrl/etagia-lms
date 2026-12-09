import Link from 'next/link'
import { PUBLIC_CONTACT_EMAIL, publicContactHref } from '@/lib/public-contact'

const textLink = 'font-semibold text-[#145E63] underline underline-offset-4 hover:text-[#14202E] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#145E63]'
const actionLink = 'inline-flex min-h-11 items-center rounded-xl bg-[#145E63] px-5 py-3 font-semibold text-white hover:bg-[#0F2237] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#145E63]'

const steps = [
  {
    title: 'Préparer avec l’Atelier Baobab',
    text: 'Construisez une activité et sa grille de correction. Relisez le contenu et adaptez-le à votre groupe avant de l’utiliser.',
  },
  {
    title: 'Faire raisonner avec Kocc Barma',
    text: 'L’apprenant explique sa démarche. Le tuteur le relance par une question et lui donne un indice s’il bloque.',
  },
  {
    title: 'Vérifier sans IA',
    text: 'Proposez un exercice comparable, sans tuteur. Vérifiez le résultat et demandez à l’apprenant d’expliquer comment il l’a obtenu.',
  },
]

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-[#FAF7F0] px-5 py-8 text-[#14202E] sm:px-8 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <nav aria-label="Navigation de la présentation" className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-[#145E63]/20 pb-5 text-sm">
          <Link className={textLink} href="/">EtagIA Académie</Link>
          <a className={textLink} href="#fonctionnalites">La démarche</a>
          <a className={textLink} href="#demo">Les exemples</a>
          <a className={textLink} href="#tarifs">Accès et contact</a>
          <a className={textLink} href="#faq">Questions fréquentes</a>
        </nav>

        <header className="max-w-3xl py-10 sm:py-16">
          <p className="mb-4 text-sm font-bold uppercase tracking-wider text-[#145E63]">Établissements · Enseignants · Formateurs</p>
          <h1 className="text-4xl font-semibold leading-tight sm:text-6xl">Enseigner avec l’IA, vérifier ce que l’on sait faire sans elle</h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed">Avec EtagIA, vous préparez une activité, aidez vos apprenants à raisonner, puis vérifiez ce qu’ils savent refaire seuls. Commencez par un calcul de remise en FCFA, avec son corrigé.</p>
          <div className="mt-7 flex flex-wrap items-center gap-4">
            <Link className={actionLink} href="/formation-ia-enseignants-senegal#pratique">Voir l’exercice corrigé en FCFA</Link>
            <a className={textLink} href="#tarifs">Présenter votre projet</a>
          </div>
        </header>

        <section id="fonctionnalites" aria-labelledby="pourquoi-etagia" className="scroll-mt-6">
          <h2 id="pourquoi-etagia" className="scroll-mt-6 text-2xl font-semibold sm:text-3xl">De la préparation à l’évaluation, en trois étapes</h2>
          <ol className="mt-5 grid gap-4 md:grid-cols-3">
            {steps.map(({ title, text }, index) => (
              <li key={title} className="rounded-2xl border border-[#145E63]/20 bg-white p-5">
                <p aria-hidden="true" className="mb-3 text-sm font-bold text-[#145E63]">0{index + 1}</p>
                <h3 className="text-lg font-semibold">{title}</h3>
                <p className="mt-2 leading-relaxed">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="demo" aria-labelledby="demo-titre" className="mt-10 scroll-mt-6 rounded-2xl bg-[#E3F0EB] p-5 sm:p-8">
          <h2 id="demo-titre" className="text-2xl font-semibold">Deux exemples accessibles sans compte</h2>
          <ul className="mt-5 grid gap-5 md:grid-cols-2">
            <li>
              <Link className={textLink} href="/formation-ia-enseignants-senegal#pratique">Exercice et corrigé en FCFA</Link>
              <p className="mt-2 leading-relaxed">Faites travailler le calcul d’une remise, puis proposez une seconde situation à résoudre sans IA.</p>
            </li>
            <li>
              <Link className={textLink} href="/demo-atelier-baobab">Démo interactive de l’Atelier Baobab</Link>
              <p className="mt-2 leading-relaxed">Explorez un objectif, une activité et un quiz avec retour immédiat. La démo repose sur des exemples préparés, sans génération en direct.</p>
            </li>
          </ul>
        </section>

        <section id="tarifs" aria-labelledby="contact-titre" className="mt-10 scroll-mt-6 rounded-2xl border border-[#145E63]/20 bg-white p-5 sm:p-8">
          <h2 id="contact-titre" className="text-2xl font-semibold">Accès et contact pour les établissements</h2>
          <p className="mt-3 max-w-2xl leading-relaxed">Vous envisagez un essai avec votre équipe ? Indiquez-nous le public, la matière et ce que vous souhaitez tester. Écrivez-nous aussi pour connaître les modalités et les tarifs adaptés à votre projet.</p>
          <a className={`${actionLink} mt-5`} href={publicContactHref('Projet établissement – EtagIA Académie')}>Écrire à l’équipe EtagIA</a>
          <p className="mt-3 break-words text-sm">{PUBLIC_CONTACT_EMAIL}</p>
        </section>

        <section id="faq" aria-labelledby="faq-titre" className="mt-10 scroll-mt-6">
          <h2 id="faq-titre" className="text-2xl font-semibold">Questions fréquentes</h2>
          <details className="mt-4 rounded-xl border border-[#145E63]/20 p-4">
            <summary className="cursor-pointer font-semibold">Faut-il un compte pour essayer ?</summary>
            <p className="mt-2 leading-relaxed">L’exercice et la démo sont publics. L’Atelier Baobab complet et Kocc Barma nécessitent un compte vérifié. L’accès aux formations complètes du catalogue se fait sur demande, après validation.</p>
          </details>
        </section>

        <footer className="mt-10 flex flex-wrap gap-5 border-t border-[#145E63]/20 pt-6 text-sm">
          <Link className={textLink} href="/">Accueil</Link>
          <Link className={textLink} href="/outils-ia-formateurs">Outils pour les formateurs</Link>
          <Link className={textLink} href="/auth">Se connecter</Link>
          <a className={textLink} href={publicContactHref()}>Contact</a>
        </footer>
      </div>
    </main>
  )
}
