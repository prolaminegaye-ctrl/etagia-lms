'use client'
import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import PedagogieIllustree from '@/components/formateur/PedagogieIllustree'

function Contenu() {
  const n = Number(useSearchParams().get('n'))
  return <PedagogieIllustree ouvrirN={Number.isInteger(n) && n > 0 ? n : undefined} />
}

export default function PedagogieIllustreePage() {
  return (
    <Suspense fallback={null}>
      <Contenu />
    </Suspense>
  )
}
