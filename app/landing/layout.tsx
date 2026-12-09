import type { Metadata } from 'next'

const title = 'EtagIA pour les établissements et les formateurs'
const description =
  'Découvrez une activité en FCFA, une démo de l’Atelier Baobab sans compte et une méthode pour évaluer ce que les apprenants savent refaire sans IA.'

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/landing' },
  openGraph: { type: 'website', url: '/landing', title, description, images: ['/logo.png'] },
  twitter: { card: 'summary_large_image', title, description, images: ['/logo.png'] },
}

export default function LandingLayout({ children }: { children: React.ReactNode }) {
  return children
}
