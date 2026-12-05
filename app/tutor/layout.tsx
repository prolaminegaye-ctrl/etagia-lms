import { AccountGate } from '@/components/access/AccountGate'
import type { Metadata } from 'next'
import Sidebar from '@/components/Sidebar'

const title = 'Kocc Barma : tuteur IA pour réviser et comprendre'
const description = 'Révisez un cours ou travaillez un exercice en français avec Kocc Barma. Le tuteur vous guide par des questions et des indices, étape par étape.'

export const metadata: Metadata = {
  robots: { index: false, follow: true, googleBot: { index: false, follow: true } },
  title,
  description,
  alternates: { canonical: '/tutor' },
  openGraph: { type: 'website', url: '/tutor', title, description, images: ['/logo.png'] },
  twitter: { card: 'summary_large_image', title, description, images: ['/logo.png'] },
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AccountGate>
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--canvas)' }}>
      <Sidebar />
      <main style={{ marginLeft: "240px", flex: 1, padding: '2rem 2.5rem', minHeight: '100vh' }}>
        {children}
      </main>
    </div>
    </AccountGate>
  )
}
