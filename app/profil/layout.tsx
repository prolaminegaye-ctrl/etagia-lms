import type { Metadata } from 'next'
import { AccountGate } from '@/components/access/AccountGate'

export const metadata: Metadata = {
  title: 'Mon profil',
  robots: { index: false, follow: true },
}

export default function ProfileLayout({ children }: { children: React.ReactNode }) {
  return <AccountGate>{children}</AccountGate>
}
