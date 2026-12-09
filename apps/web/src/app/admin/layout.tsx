import { AdminShell } from '@/components/layout/AdminShell';

export const dynamic = 'force-dynamic';

export default function AdminLayoutWrapper({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}