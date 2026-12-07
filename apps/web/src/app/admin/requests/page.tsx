'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { RequestStatus, RequestListResponse, RequestListItem } from '@/lib/validation';
import { getStatusLabel, getStatusColor, getValidTransitions } from '@/lib/validation';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Table, Thead, Tbody, Tr, Th, Td } from '@/components/ui/Table';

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

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Requests</h1>
          <p className="text-sm text-gray-500 mt-1">Manage equipment rental requests</p>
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
          <Button variant="secondary" onClick={handleRefresh} isLoading={state.isLoading}>
            Refresh
          </Button>
        </div>
      </div>

      {state.error && (
        <div className="p-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg" role="alert">
          {state.error}
          <Button variant="secondary" size="sm" className="ml-3" onClick={handleRefresh}>
            Retry
          </Button>
        </div>
      )}

      <Card>
        <CardContent className="p-0">
          {state.isLoading && state.requests.length === 0 ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" aria-label="Loading" />
            </div>
          ) : state.requests.length === 0 ? (
            <div className="py-12 text-center">
              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
              <h3 className="mt-2 text-sm font-medium text-gray-900">No requests found</h3>
              <p className="mt-1 text-sm text-gray-500">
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
                        <Td className="font-mono text-sm text-gray-500">
                          {request.requestId.slice(0, 8)}...
                        </Td>
                        <Td className="font-medium">{request.customerName}</Td>
                        <Td className="text-gray-500">{request.customerEmail}</Td>
                        <Td>
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(request.status)}`}>
                            {getStatusLabel(request.status)}
                          </span>
                        </Td>
                        <Td className="text-center">
                          <span className="inline-flex items-center justify-center w-6 h-6 text-sm font-medium text-gray-700 bg-gray-100 rounded-full">
                            {request.attachmentCount}
                          </span>
                        </Td>
                        <Td className="text-gray-500 whitespace-nowrap">
                          {new Date(request.createdAt).toLocaleDateString('pt-BR', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </Td>
                        <Td className="text-gray-500 whitespace-nowrap">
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
                            className="text-blue-600 hover:text-blue-900 text-sm font-medium"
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
                <div className="px-4 py-3 border-t border-gray-200 sm:px-6">
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-gray-700">
                      Showing page <span className="font-medium">{state.page}</span> of{' '}
                      <span className="font-medium">{state.totalPages}</span> ({state.total} results)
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