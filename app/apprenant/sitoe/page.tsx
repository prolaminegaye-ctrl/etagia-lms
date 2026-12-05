import Link from 'next/link'
import { ArrowLeft, ArrowRight, BookMarked, FileSearch, Info, Sparkles, Target } from 'lucide-react'
import SitoeChat from '@/components/sitoe/SitoeChat'

const abilities = [
  { icon: FileSearch, label: 'Comprendre une consigne' },
  { icon: BookMarked, label: 'Trouver la bonne ressource' },
  { icon: Target, label: 'Préparer vos révisions' },
]

export default function SitoePage() {
  return (
    <div className="mx-auto max-w-3xl text-[#2A1F14]">
      <Link href="/dashboard" className="inline-flex items-center gap-2 rounded-full border border-[#E6D5B8] bg-white/80 px-4 py-2 text-sm font-semibold text-[#7F3905] no-underline shadow-sm hover:bg-white hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9C4608]">
        <ArrowLeft size={16} aria-hidden /> Tableau de bord
      </Link>

      <header className="relative mt-5 overflow-hidden rounded-[2rem] border border-[#EBD9B8] bg-gradient-to-br from-[#FFF8EA] via-[#FBEBCB] to-[#F6D3A6] p-6 shadow-[0_24px_60px_-28px_rgba(156,70,8,0.45)] sm:p-10">
        <div aria-hidden className="absolute -right-14 -top-14 size-56 rounded-full border-[24px] border-white/40" />
        <div aria-hidden className="absolute -bottom-20 right-20 size-48 rounded-full bg-white/30" />
        <div className="relative flex items-center gap-4">
          <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#9C4608] to-[#C2610C] text-white shadow-lg shadow-[#9C4608]/30"><Sparkles size={26} /></span>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#7F3905]">Espace apprenant · Guide de révision</p>
            <h1 className="mt-1 text-4xl font-semibold leading-tight text-[#2A1F14] sm:text-5xl">Sitoë</h1>
          </div>
        </div>
        <p className="relative mt-6 max-w-xl text-lg leading-relaxed text-[#5B4630]">
          Comprenez une consigne, trouvez la bonne ressource ou préparez vos révisions.
          Pour vous entraîner à raisonner par vous-même, essayez{' '}
          <Link href="/tutor" className="inline-flex items-center gap-1 font-semibold text-[#7F3905] underline underline-offset-4 hover:text-[#9C4608]">Kocc Barma<ArrowRight size={15} aria-hidden /></Link>.
        </p>
        <ul className="relative mt-6 flex flex-wrap gap-2.5">
          {abilities.map(({ icon: Icon, label }) => (
            <li key={label} className="inline-flex items-center gap-2 rounded-full bg-white/85 px-4 py-2 text-sm font-medium text-[#3D2E1E] ring-1 ring-[#E6D5B8]">
              <Icon size={16} aria-hidden className="text-[#9C4608]" />{label}
            </li>
          ))}
        </ul>
      </header>

      <SitoeChat />

      <p className="mt-5 flex items-start gap-2.5 rounded-2xl bg-[#F7EBD2]/70 px-4 py-3 text-sm leading-relaxed text-[#5B4630]">
        <Info size={17} aria-hidden className="mt-0.5 shrink-0 text-[#9C4608]" />
        Sitoë peut se tromper. Pour une consigne officielle ou une évaluation, vérifiez avec votre enseignant.
      </p>
    </div>
  )
}
