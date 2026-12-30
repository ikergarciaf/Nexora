const inflightRequests = new Map<string, Promise<unknown>>();
let refreshPromise: Promise<boolean> | null = null;

const CSRF_COOKIE_NAME = 'nexora_csrf';
const ACCESS_TOKEN_KEY = 'clinic_token';
const TENANT_ID_KEY = 'active_tenant_id';

function getCookieValue(name: string): string {
  try {
    const cookie = document.cookie.split(';').map(c => c.trim()).find(c => c.startsWith(`${name}=`));
    return cookie ? decodeURIComponent(cookie.split('=')[1] || '') : '';
  } catch {
    return '';
  }
}

function getToken(): string {
  try {
    return localStorage.getItem(ACCESS_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

function getTenantId(): string {
  try { return localStorage.getItem(TENANT_ID_KEY) || ''; } catch { return ''; }
}

function getCsrfToken(): string {
  return getCookieValue(CSRF_COOKIE_NAME);
}

async function ensureCsrfToken(): Promise<string> {
  const existing = getCsrfToken();
  if (existing) return existing;

  const response = await fetch('/api/auth/csrf', { credentials: 'include' });
  if (!response.ok) {
    throw new ApiError('No se pudo preparar la protección de la sesión.', response.status);
  }

  const data = await response.json() as { csrfToken?: string };
  const token = typeof data.csrfToken === 'string' ? data.csrfToken : getCsrfToken();
  if (!token) throw new ApiError('No se pudo obtener el token de seguridad de la sesión.', 403);
  return token;
}

function clearInflightRequests(): void {
  inflightRequests.clear();
}

function setTokens(accessToken: string): void {
  try {
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    clearInflightRequests();
  } catch {
    console.warn('[httpClient] Failed to save token');
  }
}

function clearTokens(): void {
  try {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    clearInflightRequests();
  } catch {
    console.warn('[httpClient] Failed to clear token');
  }
}

async function attemptTokenRefresh(): Promise<boolean> {
  try {
    const csrfToken = await ensureCsrfToken();
    const res = await fetch('/api/auth/refresh', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
    });
    if (!res.ok) {
      clearTokens();
      return false;
    }
    const data = await res.json();
    setTokens(data.accessToken);
    return true;
  } catch {
    clearTokens();
    return false;
  }
}

function buildHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${getToken()}`,
    'x-tenant-id': getTenantId(),
    ...extra,
  };
  const csrf = getCsrfToken();
  if (csrf) {
    headers['x-csrf-token'] = csrf;
  }
  return headers;
}

function inflightKey(url: string, options: RequestInit): string {
  return `${options.method || 'GET'}:${url}`;
}

export class ApiError extends Error {
  status: number;
  data: Record<string, unknown> | undefined;
  constructor(message: string, status: number, data?: Record<string, unknown>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const key = inflightKey(url, options);
  const isGet = !options.method || options.method === 'GET';

  if (isGet && inflightRequests.has(key)) {
    return inflightRequests.get(key) as Promise<T>;
  }

  const doFetch = async (attempt: number): Promise<T> => {
    try {
      const method = (options.method || 'GET').toUpperCase();
      const csrfToken = !['GET', 'HEAD', 'OPTIONS'].includes(method) ? await ensureCsrfToken() : '';
      const res = await fetch(url, {
        credentials: 'include',
        ...options,
        headers: {
          ...buildHeaders(),
          ...(csrfToken ? { 'x-csrf-token': csrfToken } : {}),
          ...(options.headers as Record<string, string> || {}),
        },
      });

      if (!res.ok) {
        const errorData: { error?: string; code?: string } = await res.json().catch(() => ({ error: res.statusText }));

        if (res.status === 402) {
          window.dispatchEvent(new CustomEvent('subscription:required', { detail: errorData }));
          throw new ApiError(errorData?.error || 'Suscripción requerida', 402, errorData);
        }

        if (res.status === 401) {
          if (errorData?.code === 'TOKEN_EXPIRED') {
            if (!refreshPromise) {
              refreshPromise = attemptTokenRefresh().finally(() => { refreshPromise = null; });
            }
            const refreshed = await refreshPromise;

            if (refreshed) {
              const retryRes = await fetch(url, {
                credentials: 'include',
                ...options,
                headers: { ...buildHeaders(), ...(options.headers as Record<string, string> || {}) },
              });
              if (retryRes.ok) {
                return retryRes.status !== 204 ? await retryRes.json() : {} as T;
              }
            }
          }

          window.dispatchEvent(new CustomEvent('auth:unauthorized'));
          throw new ApiError(errorData?.error || 'No autorizado', 401, errorData);
        }

        if (res.status >= 500 && attempt < 2) {
          const delay = Math.min(1000 * Math.pow(2, attempt) + Math.random() * 200, 4000);
          await new Promise(r => setTimeout(r, delay));
          return doFetch(attempt + 1);
        }

        throw new ApiError(errorData?.error || `Error ${res.status}`, res.status, errorData);
      }

      return res.status !== 204 ? await res.json() : {} as T;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      if (attempt < 2) {
        const delay = Math.min(1000 * Math.pow(2, attempt) + Math.random() * 200, 4000);
        await new Promise(r => setTimeout(r, delay));
        return doFetch(attempt + 1);
      }
      throw new ApiError('Error de red', 0, { original: (err as Error).message });
    }
  };

  const promise = doFetch(0);

  if (isGet) {
    inflightRequests.set(key, promise);
    promise.then(() => inflightRequests.delete(key), () => inflightRequests.delete(key));
  }

  return promise;
}

export const api = {
  get: <T = unknown>(url: string) => request<T>(url),
  post: <T = unknown>(url: string, body?: Record<string, unknown>) => request<T>(url, {
    method: 'POST',
    body: body ? JSON.stringify(body) : undefined,
  }),
  put: <T = unknown>(url: string, body?: Record<string, unknown>) => request<T>(url, {
    method: 'PUT',
    body: body ? JSON.stringify(body) : undefined,
  }),
  delete: <T = unknown>(url: string) => request<T>(url, { method: 'DELETE' }),
};


export async function apiFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const method = (options.method || 'GET').toUpperCase();
  const unsafe = !['GET', 'HEAD', 'OPTIONS'].includes(method);
  const csrfToken = unsafe ? await ensureCsrfToken() : '';
  const headers: Record<string, string> = {
    ...buildHeaders(),
    ...(csrfToken ? { 'x-csrf-token': csrfToken } : {}),
    ...(options.headers as Record<string, string> || {}),
  };
  if (typeof FormData !== 'undefined' && options.body instanceof FormData) {
    delete headers['Content-Type'];
  }
  return fetch(url, {
    credentials: 'include',
    ...options,
    headers,
  });
}

export function apiHeaders() {
  return buildHeaders();
}

export { setTokens, clearTokens, getToken };