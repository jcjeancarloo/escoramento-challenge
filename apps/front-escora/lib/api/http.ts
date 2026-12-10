// Shared HTTP client used by the admin and customer API layers.
// Reads the base URL from NEXT_PUBLIC_API_URL and throws on non-2xx responses.
// Content-Type is only forced for non-multipart bodies so FormData uploads keep
// their browser-assigned multipart boundary.
export const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'

export class HttpError extends Error {
  public readonly status: number
  public readonly body?: unknown

  constructor(message: string, status: number, body?: unknown) {
    super(message)
    this.name = 'HttpError'
    this.status = status
    this.body = body
  }
}

async function parseBody(res: Response): Promise<unknown> {
  const contentType = res.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    return res.json()
  }
  const text = await res.text()
  return text || undefined
}

async function request<T = unknown>(input: string, init: RequestInit = {}): Promise<T> {
  const url = input.startsWith('http://') || input.startsWith('https://')
    ? input
    : `${BASE_URL}${input}`

  const isFormData = init.body instanceof FormData
  const headers: Record<string, string> = {}
  if (!isFormData && init.body) {
    headers['Content-Type'] = 'application/json'
  }
  if (init.headers) {
    Object.assign(headers, init.headers as Record<string, string>)
  }

  const res = await fetch(url, { ...init, headers })

  if (!res.ok) {
    const body = await parseBody(res).catch(() => undefined)
    throw new HttpError(`HTTP ${res.status} ${res.statusText}`, res.status, body)
  }

  return (await parseBody(res)) as T
}

interface Http {
  <T = unknown>(input: string, init?: RequestInit): Promise<T>
  get: <T = unknown>(input: string, init?: RequestInit) => Promise<T>
  postForm: <T = unknown>(input: string, body: FormData, init?: RequestInit) => Promise<T>
}

const get = <T = unknown>(input: string, init?: RequestInit): Promise<T> =>
  request<T>(input, { ...init, method: 'GET' })

const postForm = <T = unknown>(
  input: string,
  body: FormData,
  init?: RequestInit,
): Promise<T> => request<T>(input, { ...init, method: 'POST', body })

export const http = Object.assign(request, { get, postForm }) as Http
