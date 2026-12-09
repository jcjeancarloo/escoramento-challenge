import { CustomerShell } from '@/components/layout/CustomerShell';

export const dynamic = 'force-dynamic';

export default function CustomerLayoutWrapper({ children }: { children: React.ReactNode }) {
  return <CustomerShell>{children}</CustomerShell>;
}