// ShortForge API Client
// Vite proxy handles /api and /auth → http://localhost:5050

function getToken(): string | null {
  return localStorage.getItem('sf_token')
}

function authHeaders(): Record<string, string> {
  const token = getToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const response = await fetch(path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  if (response.status === 401) {
    localStorage.removeItem('sf_token')
    window.location.href = '/login'
    throw new Error('Não autorizado')
  }

  if (response.status === 204) {
    return undefined as T
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: `Erro HTTP ${response.status}` }))
    throw new Error(error.message || `Erro HTTP ${response.status}`)
  }

  return response.json()
}

export interface LinkDto {
  code: string
  originalUrl: string
  createdAt: string
  expiresAt: string | null
  isActive: boolean
  clicks: number
  createdBy: string | null
  lastAccessedAt: string | null
}

export interface CreateLinkRequest {
  originalUrl: string
  customCode?: string
  expiresAt?: string
  createdBy?: string
}

export const api = {
  auth: {
    login: (username: string, password: string) =>
      request<{ token: string }>('POST', '/auth/login', { username, password }),
  },

  links: {
    list: (limit = 100) =>
      request<LinkDto[]>('GET', `/api/links?limit=${limit}`),

    get: (code: string) =>
      request<LinkDto>('GET', `/api/links/${code}`),

    create: (data: CreateLinkRequest) =>
      request<LinkDto>('POST', '/api/links', data),

    disable: (code: string) =>
      request<void>('DELETE', `/api/links/${code}`),

    expire: (code: string) =>
      request<void>('POST', `/api/links/${code}/expire`),
  },
}
