import type { Metadata } from 'next'
import Link from 'next/link'
import { AccountGate } from '@/components/access/AccountGate'

export const metadata: Metadata = { title: 'Demander la suppression de mon compte', robots: { index: false, follow: false } }

const mailTo = 'mailto:info@edpedago.com?subject=' + encodeURIComponent('Demande de suppression de mon compte EtagIA') +
  '&body=' + encodeURIComponent('Bonjour,\n\nJe demande la suppression de mon compte EtagIA Académie.\n\nAdresse associée à mon compte : [à compléter]\n\nMerci.')

export default function SuppressionCompte() {
  return (
    <AccountGate>
      <main className="min-h-screen bg-[#FAF7F0] px-5 py-12 text-[#182B35]">
        <section className="mx-auto max-w-2xl space-y-4 rounded-3xl border border-[#DFE4DA] bg-white p-6 sm:p-8">
          <Link className="font-semibold text-[#145A53] underline underline-offset-4" href="/profil">Retour à mon profil</Link>
          <h1 className="text-3xl font-semibold">Demander la suppression de mon compte</h1>
          <p>Cette démarche ouvre un e-mail. Rien n’est envoyé et votre compte n’est pas supprimé tant que vous n’avez pas envoyé votre demande et que l’équipe ne l’a pas traitée.</p>
          <p>Complétez l’adresse de votre compte EtagIA. Si possible, envoyez la demande depuis cette adresse pour que l’équipe puisse vérifier qu’elle vient bien de vous. Ne joignez ni mot de passe ni pièce d’identité.</p>
          <a className="inline-flex min-h-11 items-center rounded-xl bg-[#145A53] px-4 py-2 font-semibold text-white" href={mailTo}>Préparer l’e-mail de demande</a>
          <p className="text-sm text-[#465B54]">Votre messagerie ne s’ouvre pas ? Écrivez à <span className="font-semibold">info@edpedago.com</span> avec l’objet « Demande de suppression de mon compte EtagIA ».</p>
        </section>
      </main>
    </AccountGate>
  )
}
