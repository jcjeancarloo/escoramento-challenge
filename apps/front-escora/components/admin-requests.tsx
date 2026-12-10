'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowDown, ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Filter, SlidersHorizontal } from 'lucide-react'
import { keepPreviousData } from '@tanstack/react-query'
import { useAdminRequests, type RequestListItem } from '@/lib/queries/admin'
import { AdminGuard } from '@/components/admin-guard'

const labels: Record<string, string> = {
  PENDING: 'Aguardando análise',
  UNDER_REVIEW: 'Em análise',
  APPROVED: 'Aprovada',
  CANCELLED: 'Cancelada',
}

const pageSize = 7

function dateLabel(value: string) {
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium' }).format(new Date(value))
}

function statusClasses(status: string) {
  const base = 'min-h-[24px] px-[8px] inline-flex items-center border rounded-full whitespace-nowrap text-[11px] font-[700] border-border'
  switch (status) {
    case 'PENDING':
      return `${base} border-[color-mix(in_srgb,_var(--accent)_55%_transparent)] text-[var(--accent)]`
    case 'UNDER_REVIEW':
    case 'APPROVED':
      return `${base} border-[color-mix(in_srgb,_var(--success)_55%_transparent)] text-[var(--success)]`
    case 'CANCELLED':
      return `${base} text-[var(--muted-foreground)]`
    default:
      return `${base} text-[var(--muted-foreground)]`
  }
}

export function AdminRequests() {
  const [status, setStatus] = useState<string>('ALL')
  const [page, setPage] = useState(1)

  const { data, isLoading, error, isFetching } = useAdminRequests(
    { page, limit: pageSize, status: status === 'ALL' ? undefined : status },
    {},
  )

  const items: RequestListItem[] = data?.items ?? []
  const total = data?.total ?? 0
  const totalPages = data?.totalPages ?? 1
  const showingFrom = items.length === 0 ? 0 : (page - 1) * pageSize + 1
  const showingTo = items.length === 0 ? 0 : Math.min(page * pageSize, total)

  function clearFilters() {
    setStatus('ALL')
    setPage(1)
  }

  return (
    <AdminGuard>
      <section className="admin-list-page">
        <div className="admin-page-heading flex items-end justify-between gap-[15px] mb-[18px]">
          <div className="flex flex-col">
            <div className="eyebrow flex items-center gap-[9px] text-[var(--muted-foreground)] text-[max(11px,1em)] font-[700] leading-[1.4] tracking-[1.25px]"><span /> CENTRAL DE OPERAÇÃO</div>
            <h1 className="mt-[9px] mb-[5px] text-[31px] leading-[1.1] tracking-[-1.6px] font-sans text-wrap-balance">Solicitações</h1>
            <p className="text-[var(--muted-foreground)] text-[var(--font-size-label)]">Localize e acompanhe os pedidos recebidos.</p>
          </div>
          <span className="result-count px-[9px] py-[6px] border border-border rounded-[5px] text-[var(--muted-foreground)] text-[var(--font-size-eyebrow)]">{total} {total === 1 ? 'pedido' : 'pedidos'}</span>
        </div>
        <div className="admin-metrics grid grid-cols-[repeat(4,minmax(0,1fr))] gap-[9px] mb-[18px]">
          <article className="min-h-[87px] px-[12px] py-[12px] flex flex-col gap-[3px] border border-border rounded-[6px] bg-[var(--surface)]">
            <span className="text-[var(--muted-foreground)] text-[var(--font-size-eyebrow)]">Todas</span>
            <strong className="font-mono text-[21px]">{isLoading ? '–' : total}</strong>
            <small className="text-[var(--muted-foreground)] text-[var(--font-size-eyebrow)]">recebidas</small>
          </article>
          <article className="min-h-[87px] px-[12px] py-[12px] flex flex-col gap-[3px] border border-border rounded-[6px] bg-[var(--surface)]">
            <span className="text-[var(--muted-foreground)] text-[var(--font-size-eyebrow)]">Aguardando</span>
            <strong className="font-mono text-[21px]">{isLoading ? '–' : items.filter((i) => i.status === 'PENDING').length}</strong>
            <small className="text-[var(--muted-foreground)] text-[var(--font-size-eyebrow)]">análise necessária</small>
          </article>
          <article className="min-h-[87px] px-[12px] py-[12px] flex flex-col gap-[3px] border border-border rounded-[6px] bg-[var(--surface)]">
            <span className="text-[var(--muted-foreground)] text-[var(--font-size-eyebrow)]">Em análise</span>
            <strong className="font-mono text-[21px]">{isLoading ? '–' : items.filter((i) => i.status === 'UNDER_REVIEW').length}</strong>
            <small className="text-[var(--muted-foreground)] text-[var(--font-size-eyebrow)]">em andamento</small>
          </article>
          <article className="min-h-[87px] px-[12px] py-[12px] flex flex-col gap-[3px] border border-border rounded-[6px] bg-[var(--surface)]">
            <span className="text-[var(--muted-foreground)] text-[var(--font-size-eyebrow)]">Concluídas</span>
            <strong className="font-mono text-[21px]">{isLoading ? '–' : items.filter((i) => i.status === 'APPROVED' || i.status === 'CANCELLED').length}</strong>
            <small className="text-[var(--muted-foreground)] text-[var(--font-size-eyebrow)]">estados finais</small>
          </article>
        </div>
        {error && (
          <div className="form-alert mt-[14px] px-[10px] py-[10px] inline-flex items-center gap-[4px] border border-[color-mix(in_srgb,var(--danger)_38%,transparent)] rounded-[5px] bg-[color-mix(in_srgb,var(--danger)_8%,var(--surface))] text-[var(--danger)] text-[13px] leading-[1.5] items-start gap-[8px]" role="alert">
            Não foi possível carregar as solicitações. Tente novamente.
          </div>
        )}
        <section className="requests-panel overflow-hidden border border-border rounded-[7px] bg-[var(--surface)]">
          <div className="panel-heading min-h-[62px] px-[12px] py-[12px] flex items-center justify-between gap-[12px] border-b border-border">
            <div className="flex flex-col">
              <h2 className="text-[12px]">Todos os pedidos</h2>
              <p className="mt-[3px] text-[var(--muted-foreground)] text-[var(--font-size-eyebrow)]">Listagem paginada do servidor, filtrada por status.</p>
            </div>
          </div>
          <div className="filter-bar px-[10px] py-[10px] flex items-center gap-[7px] border-b border-border">
            <label className="select-control min-h-[33px] px-[9px] flex items-center gap-[7px] border border-border rounded-[4px] text-[var(--muted-foreground)]">
              <Filter size={15} />
              <select
                aria-label="Filtrar por status"
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value)
                  setPage(1)
                }}
                className="max-w-[140px] border-0 outline-0 bg-[var(--surface)] text-[var(--foreground)] text-[var(--font-size-label)]"
              >
                <option value="ALL">Todos os status</option>
                <option value="PENDING">Aguardando análise</option>
                <option value="UNDER_REVIEW">Em análise</option>
                <option value="APPROVED">Aprovada</option>
                <option value="CANCELLED">Cancelada</option>
              </select>
            </label>
            <button
              className="icon-button filter-reset w-[30px] h-[30px] flex-none grid place-items-center border border-transparent rounded-[5px] bg-transparent text-[var(--muted-foreground)] hover:border-[var(--border)] hover:text-[var(--foreground)]"
              onClick={clearFilters}
              aria-label="Limpar filtros"
            >
              <SlidersHorizontal size={16} />
            </button>
          </div>
          <div className="table-scroll overflow-x-auto">
            <table className="requests-table w-full border-collapse text-left text-[13px]">
              <thead>
                <tr>
                  <th className="h-[38px] px-[12px] border-b border-border text-[var(--muted-foreground)] text-[11px] tracking-[0.65px] font-[700] whitespace-nowrap">Protocolo</th>
                  <th className="h-[38px] px-[12px] border-b border-border text-[var(--muted-foreground)] text-[11px] tracking-[0.65px] font-[700] whitespace-nowrap">SOLICITANTE</th>
                  <th className="h-[38px] px-[12px] border-b border-border text-[var(--muted-foreground)] text-[11px] tracking-[0.65px] font-[700] whitespace-nowrap">CRIADA</th>
                  <th className="h-[38px] px-[12px] border-b border-border text-[var(--muted-foreground)] text-[11px] tracking-[0.65px] font-[700] whitespace-nowrap">STATUS</th>
                  <th className="h-[38px] px-[12px] border-b border-border text-[var(--muted-foreground)] text-[11px] tracking-[0.65px] font-[700] whitespace-nowrap">ANEXOS</th>
                  <th className="h-[38px] px-[12px] border-b border-border text-[var(--muted-foreground)] text-[11px] tracking-[0.65px] font-[700] whitespace-nowrap"><span className="sr-only absolute w-[1px] h-[1px] p-0 m-[-1px] overflow-hidden clip-[rect(0,0,0,0)] whitespace-nowrap border-0">Abrir</span></th>
                </tr>
              </thead>
              <tbody>
                {isLoading || isFetching ? (
                  <tr>
                    <td colSpan={6} className="min-h-[58px] px-[11px] py-[11px] border-b border-border text-[var(--muted-foreground)] vertical-align-middle">
                      <div className="table-empty min-h-[200px] flex flex-col items-center justify-center gap-[7px] p-[20px] text-center">
                        <span className="empty-glyph w-[36px] h-[36px] mb-[3px] grid place-items-center border border-border rounded-[7px] text-[var(--accent)]"><SlidersHorizontal size={19} /></span>
                        <strong className="text-[11px]">Carregando solicitações…</strong>
                      </div>
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="min-h-[58px] px-[11px] py-[11px] border-b border-border text-[var(--muted-foreground)] vertical-align-middle">
                      <div className="table-empty min-h-[200px] flex flex-col items-center justify-center gap-[7px] p-[20px] text-center">
                        <span className="empty-glyph w-[36px] h-[36px] mb-[3px] grid place-items-center border border-border rounded-[7px] text-[var(--accent)]"><SlidersHorizontal size={19} /></span>
                        <strong className="text-[11px]">{total ? 'Nenhum pedido corresponde ao filtro selecionado.' : 'Nenhuma solicitação recebida.'}</strong>
                        <p className="max-w-[320px] mt-[5px] text-[var(--muted-foreground)] text-[var(--font-size-eyebrow)] leading-[1.6]">{total ? 'Tente limpar ou ajustar o filtro de status.' : 'Crie um pedido pelo portal do cliente para explorar a operação.'}</p>
                        {!total && (
                          <Link className="button button-secondary mt-[7px] min-h-[42px] px-4 inline-flex items-center justify-center gap-[9px] text-[var(--font-size-label)] font-bold rounded-[5px] border-[var(--border)] bg-[var(--surface-raised)] text-[var(--foreground)] hover:border-[var(--accent)] transition-transform duration-166" href="/customer/new">
                            Criar solicitação <ArrowRight size={14} />
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  items.map((request) => (
                    <tr key={request.requestId}>
                      <td className="min-h-[58px] px-[11px] py-[11px] border-b border-border text-[var(--muted-foreground)] vertical-align-middle">
                        <Link className="request-id inline-flex items-center gap-[5px] text-[var(--accent)] font-mono text-[13px] whitespace-nowrap" href={`/admin/requests/${request.requestId}`}>
                          {request.protocol} <ArrowUpRight size={13} />
                        </Link>
                      </td>
                      <td className="min-h-[58px] px-[11px] py-[11px] border-b border-border text-[var(--muted-foreground)] vertical-align-middle">
                        <strong className="request-person block text-[var(--foreground)] text-[14px] font-[600]">{request.customerName}</strong>
                        <span className="request-email block mt-[3px] text-[12px]">{request.customerEmail}</span>
                      </td>
                      <td className="min-h-[58px] px-[11px] py-[11px] border-b border-border text-[var(--muted-foreground)] vertical-align-middle">{dateLabel(request.createdAt)}</td>
                      <td className="min-h-[58px] px-[11px] py-[11px] border-b border-border text-[var(--muted-foreground)] vertical-align-middle">
                        <span className={statusClasses(request.status)}>{labels[request.status]}</span>
                      </td>
                      <td className="min-h-[58px] px-[11px] py-[11px] border-b border-border text-[var(--muted-foreground)] vertical-align-middle">{request.attachmentCount || '—'}</td>
                      <td className="min-h-[58px] px-[11px] py-[11px] border-b border-border text-[var(--muted-foreground)] vertical-align-middle">
                        <Link
                          className="row-open w-[25px] h-[25px] grid place-items-center rounded-[4px] text-[var(--muted-foreground)] hover:bg-[var(--surface-raised)] hover:text-[var(--accent)]"
                          href={`/admin/requests/${request.requestId}`}
                          aria-label={`Abrir ${request.requestId}`}
                        >
                          <ArrowRight size={15} />
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="table-footer min-h-[45px] px-[8px] py-[13px] flex items-center justify-between gap-[12px] border-t border-border text-[var(--muted-foreground)] text-[var(--font-size-eyebrow)]">
            <span>Exibindo {showingFrom}–{showingTo} de {total}</span>
            <div className="pagination flex items-center gap-[8px]">
              <button
                disabled={page <= 1 || isFetching}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                aria-label="Página anterior"
                className="w-[25px] h-[25px] grid place-items-center border border-border rounded-[4px] bg-transparent text-[var(--foreground)] disabled:opacity-40"
              >
                <ChevronLeft size={15} />
              </button>
              <span className="whitespace-nowrap">Página {page} de {Math.max(1, totalPages)}</span>
              <button
                disabled={page >= totalPages || isFetching}
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                aria-label="Próxima página"
                className="w-[25px] h-[25px] grid place-items-center border border-border rounded-[4px] bg-transparent text-[var(--foreground)] disabled:opacity-40"
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        </section>
      </section>
    </AdminGuard>
  )
}
