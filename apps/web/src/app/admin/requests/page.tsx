'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { api, type RequestStats } from '@/lib/api';
import type { RequestListItem, RequestStatus } from '@/lib/validation';
import { getStatusLabel, getStatusColor } from '@/lib/validation';
import { Button, SelectWrapper, Card, CardContent, CardHeader, Badge, Table, TableHeader, TableBody, TableRow, TableCell, TableHead, Skeleton, SkeletonTable } from '@/components/ui';
import { RefreshCw, Filter, Loader2, ChevronLeft, ChevronRight, FileText, Clock, CheckCircle } from 'lucide-react';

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

  const handleStatusFilterChange = (value: string) => {
    setState((prev) => ({ ...prev, statusFilter: value as RequestStatus | '', page: 1 }));
  };

  const handleRefresh = () => {
    fetchRequests();
    fetchStats();
  };

  const statusOptions = [
    { value: '', label: 'All Statuses' },
    { value: 'PENDING', label: 'Pending' },
    { value: 'UNDER_REVIEW', label: 'Under Review' },
    { value: 'APPROVED', label: 'Approved' },
    { value: 'CANCELLED', label: 'Cancelled' },
  ];

  // Skeleton loading state
  if (state.isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        {/* Header Skeleton */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <Skeleton variant="text" width="40%" height="2rem" />
            <Skeleton variant="text" width="30%" height="1rem" className="mt-1" />
          </div>
          <div className="flex items-center gap-3">
            <Skeleton variant="rectangular" width="160px" height="2.5rem" />
            <Skeleton variant="rectangular" width="120px" height="2.5rem" />
            <Skeleton variant="rectangular" width="140px" height="2.5rem" />
          </div>
        </div>

        {/* Stats Skeleton */}
        <div className="grid gap-4 md:grid-cols-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>

        {/* Table Skeleton */}
        <SkeletonTable rows={5} columns={7} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text)]">Requests</h1>
          <p className="text-sm text-[var(--color-text-muted)] mt-1">Manage equipment rental requests</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="secondary" onClick={handleRefresh} loading={state.isLoading}>
            <RefreshCw className="w-4 h-4 mr-2" aria-hidden="true" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      {statsState.stats && (
        <div className="grid gap-4 md:grid-cols-4">
          <StatsCard
            title="Total Requests"
            value={statsState.stats.total}
            icon={<FileText className="w-6 h-6" aria-hidden="true" />}
          />
          <StatsCard
            title="Pending"
            value={statsState.stats.PENDING}
            icon={<Clock className="w-6 h-6" aria-hidden="true" />}
          />
          <StatsCard
            title="Under Review"
            value={statsState.stats.UNDER_REVIEW}
            icon={<Loader2 className="w-6 h-6" aria-hidden="true" />}
          />
          <StatsCard
            title="Completed"
            value={statsState.stats.APPROVED + statsState.stats.CANCELLED}
            icon={<CheckCircle className="w-6 h-6" aria-hidden="true" />}
            trend="+12%"
            trendUp={true}
          />
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 max-w-xs">
          <SelectWrapper
            label="Status Filter"
            value={state.statusFilter}
            onValueChange={handleStatusFilterChange}
            options={statusOptions}
            placeholder="Filter by status"
            className="w-full"
          />
        </div>
        <div className="flex items-center gap-2 text-sm text-[var(--color-text-muted)]">
          Showing {state.requests.length} of {state.total} requests
        </div>
      </div>

      {/* Error State */}
      {state.error && (
        <div className="p-4 text-sm text-[var(--color-error)] bg-[var(--color-error-bg)] border border-[var(--color-error-border)] rounded-lg flex items-center justify-between" role="alert">
          {state.error}
          <Button variant="secondary" size="sm" onClick={handleRefresh}>
            Retry
          </Button>
        </div>
      )}

      {/* Requests Table */}
      <Card>
        <CardContent className="p-0">
          {state.requests.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Updated</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.requests.map((request) => (
                    <TableRow key={request.requestId}>
                      <TableCell>
                        <code className="font-mono text-sm">{request.requestId.slice(0, 8)}...</code>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium text-[var(--color-text)]">{request.customerName}</p>
                          <p className="text-sm text-[var(--color-text-muted)]">{request.customerEmail}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <p className="text-[var(--color-text)] truncate max-w-xs" title="No description in list view">
                          Click to view details
                        </p>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getStatusColor(request.status) as BadgeProps['variant']} dot>
                          {getStatusLabel(request.status)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <time className="text-sm text-[var(--color-text-muted)]">
                          {new Date(request.createdAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </time>
                      </TableCell>
                      <TableCell>
                        <time className="text-sm text-[var(--color-text-muted)]">
                          {new Date(request.updatedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </time>
                      </TableCell>
                      <TableCell className="text-right">
                        <Link
                          href={`/admin/requests/${request.requestId}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] transition-colors"
                        >
                          View Details
                          <ChevronRight className="w-4 h-4" aria-hidden="true" />
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="w-16 h-16 mx-auto mb-4 bg-[var(--color-border)] rounded-full flex items-center justify-center">
                <svg className="w-8 h-8 text-[var(--color-text-muted)]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                </svg>
              </div>
              <h3 className="text-sm font-medium text-[var(--color-text)]">No requests found</h3>
              <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                {state.statusFilter ? 'Try changing your filter' : 'No requests have been submitted yet'}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {state.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => handlePageChange(state.page - 1)}
            disabled={state.page === 1}
            aria-label="Previous page"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </Button>
          <span className="px-4 text-sm text-[var(--color-text-secondary)]">
            Page {state.page} of {state.totalPages}
          </span>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => handlePageChange(state.page + 1)}
            disabled={state.page === state.totalPages}
            aria-label="Next page"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </Button>
        </div>
      )}
    </div>
  );
}

// Import for type checking
import type { BadgeProps } from '@/components/ui/badge';
import { StatsCard, SkeletonCard } from '@/components/ui';