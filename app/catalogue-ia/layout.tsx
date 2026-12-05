import type { Metadata } from 'next'

const title = 'Catalogue de formations IA pour enseignants et formateurs'
const description = 'Découvrez les parcours EtagIA en français sur l’IA éducative, la conception pédagogique, l’évaluation et la gouvernance responsable.'

export const metadata: Metadata = {
  robots: { index: false, follow: true, googleBot: { index: false, follow: true } },
  title,
  description,
  alternates: { canonical: '/catalogue-ia' },
  openGraph: { type: 'website', url: '/catalogue-ia', title, description, images: ['/logo.png'] },
  twitter: { card: 'summary_large_image', title, description, images: ['/logo.png'] },
}

export default function CatalogueLayout({ children }: { children: React.ReactNode }) {
  return children
}
