'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowDown, ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Filter, Search, SlidersHorizontal } from 'lucide-react'
import { useDemoStore, type RequestStatus } from '@/components/demo-store'
import { AdminGuard } from '@/components/admin-guard'

const labels: Record<RequestStatus, string> = { PENDING: 'Aguardando análise', UNDER_REVIEW: 'Em análise', APPROVED: 'Aprovada', CANCELLED: 'Cancelada' }
const pageSize = 7

function dateLabel(value: string) {
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium' }).format(new Date(value))
}

export function AdminRequests() {
  const { requests } = useDemoStore()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('ALL')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [sortOldest, setSortOldest] = useState(false)
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => requests.filter((request) => {
    const matchesQuery = `${request.id} ${request.name} ${request.email}`.toLowerCase().includes(query.trim().toLowerCase())
    const matchesStatus = status === 'ALL' || request.status === status
    const day = request.createdAt.slice(0, 10)
    return matchesQuery && matchesStatus && (!fromDate || day >= fromDate) && (!toDate || day <= toDate)
  }).sort((a, b) => sortOldest ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt)), [requests, query, status, fromDate, toDate, sortOldest])

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize)

  function clearFilters() {
    setQuery('')
    setStatus('ALL')
    setFromDate('')
    setToDate('')
    setPage(1)
  }

  return <AdminGuard><section className="admin-list-page">
    <div className="admin-page-heading"><div><div className="eyebrow"><span /> CENTRAL DE OPERAÇÃO</div><h1>Solicitações</h1><p>Localize e acompanhe os pedidos recebidos.</p></div><span className="result-count">{filtered.length} {filtered.length === 1 ? 'pedido' : 'pedidos'}</span></div>
    <div className="demo-inline"><span /> Base temporária desta aba. Atualizar a página limpa os dados; filtros e paginação são locais.</div>
    <div className="admin-metrics"><article><span>Todas</span><strong>{requests.length}</strong><small>nesta sessão</small></article><article><span>Aguardando</span><strong>{requests.filter((item) => item.status === 'PENDING').length}</strong><small>análise necessária</small></article><article><span>Em análise</span><strong>{requests.filter((item) => item.status === 'UNDER_REVIEW').length}</strong><small>em andamento</small></article><article><span>Concluídas</span><strong>{requests.filter((item) => item.status === 'APPROVED' || item.status === 'CANCELLED').length}</strong><small>estados finais</small></article></div>
    <section className="requests-panel">
      <div className="panel-heading"><div><h2>Todos os pedidos</h2><p>Pesquisa, período e status da sessão atual</p></div><button className="toolbar-button" onClick={() => setSortOldest((current) => !current)}><ArrowDown size={14} /> {sortOldest ? 'Mais antigos' : 'Mais recentes'}</button></div>
      <div className="filter-bar"><label className="search-control"><Search size={16} /><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1) }} placeholder="Buscar identificador, nome ou e-mail" aria-label="Buscar solicitações" /></label><label className="select-control"><Filter size={15} /><select aria-label="Filtrar por status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }}><option value="ALL">Todos os status</option><option value="PENDING">Aguardando análise</option><option value="UNDER_REVIEW">Em análise</option><option value="APPROVED">Aprovada</option><option value="CANCELLED">Cancelada</option></select></label><label className="date-control"><span>De</span><input type="date" aria-label="Data inicial" value={fromDate} onChange={(event) => { setFromDate(event.target.value); setPage(1) }} /></label><label className="date-control"><span>Até</span><input type="date" aria-label="Data final" value={toDate} onChange={(event) => { setToDate(event.target.value); setPage(1) }} /></label><button className="icon-button filter-reset" onClick={clearFilters} aria-label="Limpar filtros"><SlidersHorizontal size={16} /></button></div>
      <div className="table-scroll"><table className="requests-table"><thead><tr><th>IDENTIFICADOR</th><th>SOLICITANTE</th><th>CRIADA</th><th>STATUS</th><th>ANEXOS</th><th><span className="sr-only">Abrir</span></th></tr></thead><tbody>
        {visible.map((request) => <tr key={request.id}><td><Link className="request-id" href={`/admin/requests/${request.id}`}>{request.id}<ArrowUpRight size={13} /></Link></td><td><strong className="request-person">{request.name}</strong><span className="request-email">{request.email}</span></td><td>{dateLabel(request.createdAt)}</td><td><span className={`status-pill status-${request.status.toLowerCase()}`}>{labels[request.status]}</span></td><td>{request.attachments.length || '—'}</td><td><Link className="row-open" href={`/admin/requests/${request.id}`} aria-label={`Abrir ${request.id}`}><ArrowRight size={15} /></Link></td></tr>)}
        {visible.length === 0 && <tr><td colSpan={6}><div className="table-empty"><span className="empty-glyph"><SlidersHorizontal size={19} /></span><strong>{requests.length ? 'Nenhum pedido corresponde aos filtros' : 'Nenhuma solicitação nesta sessão'}</strong><p>{requests.length ? 'Tente limpar ou ajustar os filtros.' : 'Crie um pedido pelo portal do cliente para explorar a operação.'}</p>{requests.length ? <button className="text-action" onClick={clearFilters}>Limpar filtros</button> : <Link className="button button-secondary" href="/customer/new">Criar solicitação <ArrowRight size={14} /></Link>}</div></td></tr>}
      </tbody></table></div>
      <div className="table-footer"><span>Exibindo {filtered.length === 0 ? 0 : (page - 1) * pageSize + 1}–{Math.min(page * pageSize, filtered.length)} de {filtered.length}</span><div className="pagination"><button disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} aria-label="Página anterior"><ChevronLeft size={15} /></button><span>Página {page} de {pages}</span><button disabled={page >= pages} onClick={() => setPage((current) => Math.min(pages, current + 1))} aria-label="Próxima página"><ChevronRight size={15} /></button></div></div>
    </section>
  </section></AdminGuard>
}
