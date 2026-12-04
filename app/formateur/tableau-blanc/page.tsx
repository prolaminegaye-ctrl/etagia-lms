'use client'
import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import TableauBlanc from '@/components/formateur/TableauBlanc'

function Contenu() {
  const salle = useSearchParams().get('salle') ?? undefined
  // La clé relance le composant si l'on change de salle via un lien.
  return <TableauBlanc key={salle ?? 'local'} salleInitiale={salle} />
}

export default function TableauBlancPage() {
  return (
    <Suspense fallback={null}>
      <Contenu />
    </Suspense>
  )
}
