'use client'

import Link from 'next/link'
import { ArrowRight, ClipboardList, Clock3, CheckCircle2 } from 'lucide-react'
import { useDemoStore } from '@/components/demo-store'
import { AdminGuard } from '@/components/admin-guard'

export function AdminOverview() {
  const { requests } = useDemoStore()
  const pending = requests.filter((request) => request.status === 'PENDING').length
  const inReview = requests.filter((request) => request.status === 'UNDER_REVIEW').length
  const completed = requests.filter((request) => request.status === 'APPROVED' || request.status === 'CANCELLED').length

  return <AdminGuard><section className="admin-overview-page">
    <div className="admin-page-heading"><div><div className="eyebrow"><span /> CENTRAL DE OPERAÇÃO</div><h1>Visão geral</h1><p>Resumo das solicitações desta sessão.</p></div></div>
    <div className="admin-metrics"><article><span>Total de solicitações</span><strong>{requests.length}</strong><small>recebidas nesta sessão</small></article><article><span>Aguardando</span><strong>{pending}</strong><small>análise necessária</small></article><article><span>Em análise</span><strong>{inReview}</strong><small>em andamento</small></article><article><span>Concluídas</span><strong>{completed}</strong><small>estados finais</small></article></div>
    <Link className="overview-link surface" href="/admin/requests"><span className="overview-link-icon"><ClipboardList size={19} /></span><span><strong>Abrir solicitações</strong><small>Pesquise, filtre e acompanhe os pedidos recebidos.</small></span><ArrowRight size={17} /></Link>
    <div className="overview-note"><Clock3 size={16} /><span>Os dados administrativos são temporários e ficam disponíveis somente nesta aba.</span><CheckCircle2 size={16} /></div>
  </section></AdminGuard>
}
