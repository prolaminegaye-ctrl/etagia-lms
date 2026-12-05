import { AccountGate } from '@/components/access/AccountGate'
import type { Metadata } from 'next'
import Sidebar from '@/components/Sidebar'

export const metadata: Metadata = {
  robots: { index: false, follow: true, googleBot: { index: false, follow: true } },
}

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return (
    <AccountGate>
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--canvas)' }}>
      <Sidebar role="apprenant" />
      <main style={{ marginLeft: '240px', flex: 1, padding: '2rem 2.5rem', minWidth: 0 }}>{children}</main>
    </div>
    </AccountGate>
  )
}
