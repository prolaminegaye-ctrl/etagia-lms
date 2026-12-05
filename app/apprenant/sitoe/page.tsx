import Link from 'next/link'
import { ArrowLeft, Compass } from 'lucide-react'
import SitoeChat from '@/components/sitoe/SitoeChat'

export default function SitoePage() {
  return (
    <div className="mx-auto max-w-3xl text-[#182B35]">
      <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-semibold text-[#145A53] hover:underline">
        <ArrowLeft size={16} aria-hidden /> Tableau de bord
      </Link>
      <header className="mt-4 rounded-3xl bg-[#163A35] p-6 text-white sm:p-8">
        <div className="flex items-center gap-3 text-sm font-medium text-[#EED7AB]">
          <Compass size={22} aria-hidden /> Espace apprenant · Guide de révision
        </div>
        <h1 className="mt-3 text-4xl font-semibold">Sitoë</h1>
        <p className="mt-3 max-w-xl leading-relaxed text-[#EFF8EF]">
          Comprenez une consigne, trouvez la bonne ressource ou préparez vos révisions.
          Pour vous entraîner à raisonner par vous-même, essayez{' '}
          <Link href="/tutor" className="font-semibold underline underline-offset-4">Kocc Barma</Link>.
        </p>
      </header>

      <SitoeChat />
      <p className="mt-4 text-sm text-[#465B54]">Sitoë peut se tromper. Pour une consigne officielle ou une évaluation, vérifiez avec votre enseignant.</p>
    </div>
  )
}
