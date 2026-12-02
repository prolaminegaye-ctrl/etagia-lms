import { AdminGuard } from '@/components/admin/AdminGuard'
import { AdminWorkspace } from '@/components/admin/AdminWorkspace'
import './workspace.css'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminGuard><AdminWorkspace>{children}</AdminWorkspace></AdminGuard>
}
