import { CustomerShell } from '@/components/app-shells'

export default function CustomerLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <CustomerShell>{children}</CustomerShell>
}
