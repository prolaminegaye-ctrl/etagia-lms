import type { Metadata } from 'next'
import { AccountGate } from '@/components/access/AccountGate'
import Sidebar from '@/components/Sidebar'

export const metadata: Metadata = {
  title: 'Sitoë · Assistante pédagogique',
  robots: { index: false, follow: true },
}

export default function SitoeLayout({ children }: { children: React.ReactNode }) {
  return (
    <AccountGate>
      <div className="min-h-screen bg-[#FAF7F0]">
        <div className="hidden lg:block"><Sidebar role="apprenant" /></div>
        <main className="min-w-0 px-4 py-6 sm:px-8 lg:ml-[240px] lg:py-10">{children}</main>
      </div>
    </AccountGate>
  )
}
