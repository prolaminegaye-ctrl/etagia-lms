import type { Metadata } from 'next'
import { AccountGate } from '@/components/access/AccountGate'

export const metadata: Metadata = {
  robots: { index: false, follow: true, googleBot: { index: false, follow: true } },
}

export default function MemberToolLayout({ children }: { children: React.ReactNode }) {
  return <AccountGate>{children}</AccountGate>
}
