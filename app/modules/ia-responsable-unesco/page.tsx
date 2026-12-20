import Link from 'next/link'
import { UNESCO_PATHS, UNESCO_TITLE } from '@/lib/modules/unesco-v5'

export const metadata = { title: UNESCO_TITLE, robots: { index: false, follow: false } }
export default function Page() {
  return <main className="mx-auto max-w-3xl px-6 py-14">
    <Link href="/catalogue-ia" className="underline">Retour au catalogue</Link>
    <h1 className="mt-5 text-3xl font-semibold">{UNESCO_TITLE}</h1>
    <p className="my-4">Module indépendant d’EtagIA Académie. Choisissez votre parcours. L’accès complet est réservé aux comptes autorisés pour le catalogue.</p>
    <div className="grid gap-3 sm:grid-cols-2">
      <Link className="rounded-xl border p-5 underline" href={UNESCO_PATHS.learner}>Ouvrir le parcours Apprenant</Link>
      <Link className="rounded-xl border p-5 underline" href={UNESCO_PATHS.trainer}>Ouvrir le parcours Formateur</Link>
    </div>
  </main>
}