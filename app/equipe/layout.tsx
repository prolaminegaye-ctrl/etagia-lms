import type { Metadata } from 'next'
import { AccountGate } from '@/components/access/AccountGate'

export const metadata: Metadata = { title: 'Espace équipe · Lecture seule', robots: { index: false, follow: false } }

export default function TeamLayout({ children }: { children: React.ReactNode }) {
  return <AccountGate>{children}</AccountGate>
}
