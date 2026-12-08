import type {
  CreateRequestInput,
  CreateRequestResponse,
  TrackQuery,
  TrackResponse,
  RequestListResponse,
  RequestResponse,
  UpdateRequestInput,
  StatusChangeInput,
  UploadAttachmentResponse,
  SignedUrlResponse,
  RequestStatus,
  Attachment,
} from '@escoramento/contracts';

export interface RequestStats {
  total: number;
  PENDING: number;
  UNDER_REVIEW: number;
  APPROVED: number;
  CANCELLED: number;
}

// Use relative URLs for API calls - Next.js rewrites will proxy to the backend
// This works for both client-side and server-side in development
const API_BASE_URL = '';

class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly data?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let errorData: unknown;
    try {
      errorData = await response.json();
    } catch {
      errorData = await response.text();
    }
    throw new ApiError(
      typeof errorData === 'object' && errorData !== null && 'message' in errorData
        ? String((errorData as Record<string, unknown>)['message'])
        : 'An error occurred',
      response.status,
      errorData
    );
  }
  return response.json();
}

let accessToken: string | null = null;

function syncAccessTokenFromStorage(): string | null {
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem('accessToken');
    if (stored !== accessToken) {
      accessToken = stored;
    }
    return accessToken;
  }
  return accessToken;
}

export function setAccessToken(token: string | null) {
  accessToken = token;
  if (typeof window !== 'undefined') {
    if (token) {
      localStorage.setItem('accessToken', token);
    } else {
      localStorage.removeItem('accessToken');
    }
  }
}

export function getAccessToken(): string | null {
  return syncAccessTokenFromStorage();
}

async function fetchWithAuth<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = syncAccessTokenFromStorage();
  const headers = new Headers(options.headers);
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  const response = await fetch(url, { ...options, headers, credentials: 'include' });
  return handleResponse<T>(response);
}

export const api = {
  // Customer API
  async createRequest(formData: FormData): Promise<CreateRequestResponse> {
    const response = await fetch(`${API_BASE_URL}/api/public/requests`, {
      method: 'POST',
      body: formData,
    });
    return handleResponse<CreateRequestResponse>(response);
  },

  async trackRequest(params: { requestId: string; token: string }): Promise<TrackResponse> {
    const response = await fetch(
      `${API_BASE_URL}/api/public/requests/${params.requestId}/track?token=${encodeURIComponent(params.token)}`
    );
    return handleResponse<TrackResponse>(response);
  },

  // Admin Auth API
  async adminLogin(email: string, password: string): Promise<{ accessToken: string; expiresIn: number; tokenType: string }> {
    const response = await fetch(`${API_BASE_URL}/api/admin/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
      credentials: 'include',
    });
    const data = await handleResponse<{ accessToken: string; expiresIn: number; tokenType: string }>(response);
    accessToken = data.accessToken;
    if (typeof window !== 'undefined') {
      localStorage.setItem('accessToken', data.accessToken);
    }
    return data;
  },

  async adminLogout(): Promise<{ message: string }> {
    const response = await fetch(`${API_BASE_URL}/api/admin/auth/logout`, {
      method: 'POST',
      credentials: 'include',
    });
    accessToken = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('accessToken');
    }
    return handleResponse<{ message: string }>(response);
  },

  // Admin Requests API
  async listRequests(params: { page: number; limit: number; status?: RequestStatus }): Promise<RequestListResponse> {
    const searchParams = new URLSearchParams();
    searchParams.set('page', params.page.toString());
    searchParams.set('limit', params.limit.toString());
    if (params.status) searchParams.set('status', params.status);
    return fetchWithAuth<RequestListResponse>(`${API_BASE_URL}/api/admin/requests?${searchParams.toString()}`);
  },

  async getRequest(id: string): Promise<RequestResponse> {
    return fetchWithAuth<RequestResponse>(`${API_BASE_URL}/api/admin/requests/${id}`);
  },

  async updateRequest(id: string, data: UpdateRequestInput): Promise<RequestResponse> {
    return fetchWithAuth<RequestResponse>(`${API_BASE_URL}/api/admin/requests/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
  },

  async changeStatus(id: string, status: RequestStatus): Promise<RequestResponse> {
    return fetchWithAuth<RequestResponse>(`${API_BASE_URL}/api/admin/requests/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
  },

  async uploadAttachment(requestId: string, file: File): Promise<UploadAttachmentResponse[]> {
    const formData = new FormData();
    formData.append('file', file);
    const token = syncAccessTokenFromStorage();
    const response = await fetch(`${API_BASE_URL}/api/admin/requests/${requestId}/attachments`, {
      method: 'POST',
      body: formData,
      credentials: 'include',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    return handleResponse<UploadAttachmentResponse[]>(response);
  },

  async deleteAttachment(requestId: string, fileId: string): Promise<{ message: string }> {
    return fetchWithAuth<{ message: string }>(`${API_BASE_URL}/api/admin/requests/${requestId}/attachments/${fileId}`, {
      method: 'DELETE',
    });
  },

  async getSignedUrl(requestId: string, fileId: string): Promise<SignedUrlResponse> {
    return fetchWithAuth<SignedUrlResponse>(`${API_BASE_URL}/api/admin/requests/${requestId}/attachments/${fileId}`);
  },

  async getStats(): Promise<RequestStats> {
    return fetchWithAuth<RequestStats>(`${API_BASE_URL}/api/admin/requests/stats`);
  },
};

export { ApiError };

// Re-export types for convenience
export type {
  CreateRequestInput,
  CreateRequestResponse,
  TrackQuery,
  TrackResponse,
  RequestListResponse,
  RequestResponse,
  UpdateRequestInput,
  StatusChangeInput,
  UploadAttachmentResponse,
  SignedUrlResponse,
  RequestStatus,
  Attachment,
};