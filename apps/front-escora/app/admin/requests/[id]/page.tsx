import { AdminRequestDetail } from '@/components/admin-request-detail'

export default async function AdminRequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <AdminRequestDetail id={decodeURIComponent(id)} />
}
