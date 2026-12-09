'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Filter, Search, SlidersHorizontal } from 'lucide-react';
import { api } from '@/lib/api';
import type { RequestStats, RequestStatus } from '@/lib/api';
import type { RequestListItem } from '@escoramento/contracts';

const labels: Record<RequestStatus, string> = {
  PENDING: 'Aguardando análise',
  UNDER_REVIEW: 'Em análise',
  APPROVED: 'Aprovada',
  CANCELLED: 'Cancelada',
};

const pageSize = 20;

function dateLabel(value: string) {
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium' }).format(new Date(value));
}

export default function AdminRequestsPage() {
  const [requests, setRequests] = useState<RequestListItem[]>([]);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<RequestStatus | 'ALL'>('ALL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [sortOldest, setSortOldest] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [_error, setError] = useState<string | null>(null);

  const [stats, setStats] = useState<RequestStats | null>(null);

  const fetchRequests = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.listRequests({
        page,
        limit: pageSize,
        status: status === 'ALL' ? undefined : status,
      });
      setRequests(data.items);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch {
      setError('Falha ao carregar solicitações');
    } finally {
      setIsLoading(false);
    }
  }, [page, status]);

  const fetchStats = useCallback(async () => {
    try {
      const data = await api.getStats();
      setStats(data);
    } catch {
      setStats(null);
    }
  }, []);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  function clearFilters() {
    setQuery('');
    setStatus('ALL');
    setFromDate('');
    setToDate('');
    setPage(1);
  }

  function handleSearch(event: React.ChangeEvent<HTMLInputElement>) {
    setQuery(event.target.value);
    setPage(1);
  }

  function handleStatusChange(event: React.ChangeEvent<HTMLSelectElement>) {
    setStatus(event.target.value as RequestStatus | 'ALL');
    setPage(1);
  }

  function handleFromDateChange(event: React.ChangeEvent<HTMLInputElement>) {
    setFromDate(event.target.value);
    setPage(1);
  }

  function handleToDateChange(event: React.ChangeEvent<HTMLInputElement>) {
    setToDate(event.target.value);
    setPage(1);
  }

  function handleSortToggle() {
    setSortOldest((current) => !current);
  }

  function handlePageChange(newPage: number) {
    if (newPage >= 1 && newPage <= totalPages) {
      setPage(newPage);
    }
  }

  return (
    <section className="admin-list-page">
      <div className="admin-page-heading">
        <div>
          <div className="eyebrow"><span /> CENTRAL DE OPERAÇÃO</div>
          <h1>Solicitações</h1>
          <p>Localize e acompanhe os pedidos recebidos.</p>
        </div>
        <span className="result-count">{total} {total === 1 ? 'pedido' : 'pedidos'}</span>
      </div>
      {stats && (
        <div className="admin-metrics">
          <article>
            <span>Todas</span>
            <strong>{stats.total}</strong>
            <small>no sistema</small>
          </article>
          <article>
            <span>Aguardando</span>
            <strong>{stats.PENDING}</strong>
            <small>análise necessária</small>
          </article>
          <article>
            <span>Em análise</span>
            <strong>{stats.UNDER_REVIEW}</strong>
            <small>em andamento</small>
          </article>
          <article>
            <span>Concluídas</span>
            <strong>{stats.APPROVED + stats.CANCELLED}</strong>
            <small>estados finais</small>
          </article>
        </div>
      )}
      <section className="requests-panel">
        <div className="panel-heading">
          <div>
            <h2>Todos os pedidos</h2>
            <p>Pesquisa, filtro por status e paginação no servidor</p>
          </div>
          <button className="toolbar-button" onClick={handleSortToggle}>
            <ArrowDown size={14} /> {sortOldest ? 'Mais antigos' : 'Mais recentes'}
          </button>
        </div>
        <div className="filter-bar">
          <label className="search-control">
            <Search size={16} />
            <input
              value={query}
              onChange={handleSearch}
              placeholder="Buscar identificador, nome ou e-mail"
              aria-label="Buscar solicitações"
            />
          </label>
          <label className="select-control">
            <Filter size={15} />
            <select aria-label="Filtrar por status" value={status} onChange={handleStatusChange}>
              <option value="ALL">Todos os status</option>
              <option value="PENDING">Aguardando análise</option>
              <option value="UNDER_REVIEW">Em análise</option>
              <option value="APPROVED">Aprovada</option>
              <option value="CANCELLED">Cancelada</option>
            </select>
          </label>
          <label className="date-control">
            <span>De</span>
            <input type="date" aria-label="Data inicial" value={fromDate} onChange={handleFromDateChange} />
          </label>
          <label className="date-control">
            <span>Até</span>
            <input type="date" aria-label="Data final" value={toDate} onChange={handleToDateChange} />
          </label>
          <button className="icon-button filter-reset" onClick={clearFilters} aria-label="Limpar filtros">
            <SlidersHorizontal size={16} />
          </button>
        </div>
        <div className="table-scroll">
          <table className="requests-table">
            <thead>
              <tr>
                <th>IDENTIFICADOR</th>
                <th>SOLICITANTE</th>
                <th>CRIADA</th>
                <th>STATUS</th>
                <th>ANEXOS</th>
                <th><span className="sr-only">Abrir</span></th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6}>
                    <div className="table-empty">
                      <span className="empty-glyph">
                        <svg className="animate-spin" width={19} height={19} viewBox="0 0 24 24" fill="none" stroke="currentColor">
                          <circle className="opacity-25" cx="12" cy="12" r="10" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                      </span>
                      <strong>Carregando…</strong>
                    </div>
                  </td>
                </tr>
              ) : requests.length > 0 ? (
                requests.map((request) => (
                  <tr key={request.requestId}>
                    <td>
                      <Link className="request-id" href={`/admin/requests/${request.requestId}`}>
                        {request.requestId}
                        <ArrowUpRight size={13} />
                      </Link>
                    </td>
                    <td>
                      <strong className="request-person">{request.customerName}</strong>
                      <span className="request-email">{request.customerEmail}</span>
                    </td>
                    <td>{dateLabel(request.createdAt)}</td>
                    <td>
                      <span className={`status-pill status-${request.status.toLowerCase()}`}>
                        {labels[request.status]}
                      </span>
                    </td>
                    <td>{request.attachmentCount ?? '—'}</td>
                    <td>
                      <Link className="row-open" href={`/admin/requests/${request.requestId}`} aria-label={`Abrir ${request.requestId}`}>
                        <ArrowRight size={15} />
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6}>
                    <div className="table-empty">
                      <span className="empty-glyph">
                        <SlidersHorizontal size={19} />
                      </span>
                      <strong>
                        {total > 0 ? 'Nenhum pedido corresponde aos filtros' : 'Nenhuma solicitação no sistema'}
                      </strong>
                      <p>
                        {total > 0
                          ? 'Tente limpar ou ajustar os filtros.'
                          : 'Crie um pedido pelo portal do cliente para explorar a operação.'}
                      </p>
                      {total > 0 ? (
                        <button className="text-action" onClick={clearFilters}>
                          Limpar filtros
                        </button>
                      ) : (
                        <Link className="button button-secondary" href="/customer/new">
                          Criar solicitação <ArrowRight size={14} />
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="table-footer">
          <span>
            Exibindo {total === 0 ? 0 : (page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} de {total}
          </span>
          <div className="pagination">
            <button disabled={page <= 1} onClick={() => handlePageChange(page - 1)} aria-label="Página anterior">
              <ChevronLeft size={15} />
            </button>
            <span>Página {page} de {totalPages || 1}</span>
            <button disabled={page >= totalPages} onClick={() => handlePageChange(page + 1)} aria-label="Próxima página">
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </section>
    </section>
  );
}