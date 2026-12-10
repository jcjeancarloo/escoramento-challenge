import { AdminShell } from '@/components/app-shells'
import { QueryProvider } from '@/components/providers/query-provider'
import { AdminSessionProvider } from '@/components/providers/admin-session-provider'

export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <QueryProvider>
      <AdminSessionProvider>
        <AdminShell>{children}</AdminShell>
      </AdminSessionProvider>
    </QueryProvider>
  )
}
