'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { api, RequestStats } from '@/lib/api';
import { RequestStatus, RequestListItem } from '@/lib/validation';
import { getStatusLabel, getStatusColor } from '@/lib/validation';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Table, Thead, Tbody, Tr, Th, Td } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
import { StatsCard } from '@/components/ui/StatsCard';

interface RequestsPageState {
  requests: RequestListItem[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  statusFilter: RequestStatus | '';
  isLoading: boolean;
  error: string | null;
}

interface StatsState {
  stats: RequestStats | null;
  isLoading: boolean;
}

export default function RequestsPage() {
  const [state, setState] = useState<RequestsPageState>({
    requests: [],
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
    statusFilter: '',
    isLoading: true,
    error: null,
  });

  const [statsState, setStatsState] = useState<StatsState>({
    stats: null,
    isLoading: true,
  });

  const fetchRequests = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      const data = await api.listRequests({
        page: state.page,
        limit: state.limit,
        status: state.statusFilter || undefined,
      });
      setState((prev) => ({
        ...prev,
        requests: data.items,
        total: data.total,
        totalPages: data.totalPages,
        isLoading: false,
      }));
    } catch (error: unknown) {
      const apiError = error as { message?: string };
      setState((prev) => ({
        ...prev,
        error: apiError.message || 'Failed to load requests',
        isLoading: false,
      }));
    }
  }, [state.page, state.limit, state.statusFilter]);

  const fetchStats = useCallback(async () => {
    setStatsState((prev) => ({ ...prev, isLoading: true }));
    try {
      const stats = await api.getStats();
      setStatsState({ stats, isLoading: false });
    } catch {
      setStatsState({ stats: null, isLoading: false });
    }
  }, []);

  useEffect(() => {
    fetchRequests();
    fetchStats();
  }, [fetchRequests, fetchStats]);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= state.totalPages) {
      setState((prev) => ({ ...prev, page: newPage }));
    }
  };

  const handleStatusFilterChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setState((prev) => ({ ...prev, statusFilter: e.target.value as RequestStatus | '', page: 1 }));
  };

  const handleRefresh = () => {
    fetchRequests();
  };

  const statusOptions = [
    { value: '', label: 'All Statuses' },
    { value: 'PENDING', label: 'Pending' },
    { value: 'UNDER_REVIEW', label: 'Under Review' },
    { value: 'APPROVED', label: 'Approved' },
    { value: 'CANCELLED', label: 'Cancelled' },
  ];

  // Stats card icons
  const TotalIcon = (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
    </svg>
  );
  const PendingIcon = (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
  const UnderReviewIcon = (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
    </svg>
  );
  const ApprovedIcon = (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
    </svg>
  );
  const CancelledIcon = (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text)]">Requests</h1>
          <p className="text-sm text-[var(--color-text-muted)] mt-1">Manage equipment rental requests</p>
        </div>
        <div className="flex items-center gap-3">
          <Select
            label="Status Filter"
            value={state.statusFilter}
            onChange={handleStatusFilterChange}
            options={statusOptions}
            placeholder="Filter by status"
            className="w-48"
          />
          <Button variant="secondary" onClick={() => { fetchRequests(); fetchStats(); }} isLoading={state.isLoading}>
            Refresh
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatsCard
          title="Total Requests"
          value={statsState.stats?.total ?? (statsState.isLoading ? '—' : '0')}
          icon={TotalIcon}
        />
        <StatsCard
          title="Pending"
          value={statsState.stats?.PENDING ?? (statsState.isLoading ? '—' : '0')}
          icon={PendingIcon}
        />
        <StatsCard
          title="Under Review"
          value={statsState.stats?.UNDER_REVIEW ?? (statsState.isLoading ? '—' : '0')}
          icon={UnderReviewIcon}
        />
        <StatsCard
          title="Approved"
          value={statsState.stats?.APPROVED ?? (statsState.isLoading ? '—' : '0')}
          icon={ApprovedIcon}
        />
        <StatsCard
          title="Cancelled"
          value={statsState.stats?.CANCELLED ?? (statsState.isLoading ? '—' : '0')}
          icon={CancelledIcon}
        />
      </div>

      {state.error && (
        <div className="p-4 text-sm text-[var(--color-error)] bg-[var(--color-error-bg)] border border-[var(--color-error-border)] rounded-lg" role="alert">
          {state.error}
          <Button variant="secondary" size="sm" className="ml-3" onClick={handleRefresh}>
            Retry
          </Button>
        </div>
      )}

      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold text-[var(--color-text)]">Requests ({state.total})</h2>
        </CardHeader>
        <CardContent className="p-0">
          {state.isLoading && state.requests.length === 0 ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-3 border-[var(--color-primary)] border-t-transparent" aria-label="Loading" />
            </div>
          ) : state.requests.length === 0 ? (
            <div className="py-12 text-center">
              <svg className="mx-auto h-12 w-12 text-[var(--color-text-muted)]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
              <h3 className="mt-2 text-sm font-medium text-[var(--color-text)]">No requests found</h3>
              <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                {state.statusFilter ? `No requests with status "${getStatusLabel(state.statusFilter)}"` : 'Get started by creating a new request.'}
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <Thead>
                    <Tr>
                      <Th scope="col">ID</Th>
                      <Th scope="col">Customer</Th>
                      <Th scope="col">Email</Th>
                      <Th scope="col">Status</Th>
                      <Th scope="col">Attachments</Th>
                      <Th scope="col">Created</Th>
                      <Th scope="col">Updated</Th>
                      <Th scope="col"><span className="sr-only">Actions</span></Th>
                    </Tr>
                  </Thead>
                  <Tbody>
                    {state.requests.map((request) => (
                      <Tr key={request.requestId}>
                        <Td className="font-mono text-sm text-[var(--color-text-muted)]">
                          {request.requestId.slice(0, 8)}...
                        </Td>
                        <Td className="font-medium text-[var(--color-text)]">{request.customerName}</Td>
                        <Td className="text-[var(--color-text-muted)]">{request.customerEmail}</Td>
                        <Td>
                          <Badge variant={getStatusColor(request.status) as BadgeProps['variant']} dot data-testid={`status-badge-${request.requestId}`}>
                            {getStatusLabel(request.status)}
                          </Badge>
                        </Td>
                        <Td className="text-center">
                          <span className="inline-flex items-center justify-center w-6 h-6 text-sm font-medium text-[var(--color-text-muted)] bg-[var(--color-border)] rounded-full">
                            {request.attachmentCount}
                          </span>
                        </Td>
                        <Td className="text-[var(--color-text-muted)] whitespace-nowrap">
                          {new Date(request.createdAt).toLocaleDateString('pt-BR', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </Td>
                        <Td className="text-[var(--color-text-muted)] whitespace-nowrap">
                          {new Date(request.updatedAt).toLocaleDateString('pt-BR', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </Td>
                        <Td>
                          <Link
                            href={`/admin/requests/${request.requestId}`}
                            className="text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] text-sm font-medium"
                          >
                            View
                          </Link>
                        </Td>
                      </Tr>
                    ))}
                  </Tbody>
                </Table>
              </div>

              {/* Pagination */}
              {state.totalPages > 1 && (
                <div className="px-4 py-3 border-t border-[var(--color-border)] sm:px-6">
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-[var(--color-text-secondary)]">
                      Showing page <span className="font-medium text-[var(--color-text)]">{state.page}</span> of{' '}
                      <span className="font-medium text-[var(--color-text)]">{state.totalPages}</span> ({state.total} results)
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handlePageChange(state.page - 1)}
                        disabled={state.page === 1 || state.isLoading}
                        aria-label="Previous page"
                      >
                        Previous
                      </Button>
                      <div className="flex items-center gap-1" role="navigation" aria-label="Pagination">
                        {Array.from({ length: Math.min(5, state.totalPages) }, (_, i) => {
                          let pageNum: number;
                          if (state.totalPages <= 5) {
                            pageNum = i + 1;
                          } else if (state.page <= 3) {
                            pageNum = i + 1;
                          } else if (state.page >= state.totalPages - 2) {
                            pageNum = state.totalPages - 4 + i;
                          } else {
                            pageNum = state.page - 2 + i;
                          }
                          return (
                            <Button
                              key={pageNum}
                              variant={state.page === pageNum ? 'primary' : 'secondary'}
                              size="sm"
                              onClick={() => handlePageChange(pageNum)}
                              aria-current={state.page === pageNum ? 'page' : undefined}
                              aria-label={`Page ${pageNum}`}
                            >
                              {pageNum}
                            </Button>
                          );
                        })}
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handlePageChange(state.page + 1)}
                        disabled={state.page === state.totalPages || state.isLoading}
                        aria-label="Next page"
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// Import BadgeProps for type
import type { BadgeProps } from '@/components/ui/Badge';