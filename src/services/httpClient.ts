const inflightRequests = new Map<string, Promise<unknown>>();
let isRefreshing = false;
let refreshPromise: Promise<boolean> | null = null;

function getToken(): string {
  try { return localStorage.getItem('clinic_token') || ''; } catch { return ''; }
}

function getTenantId(): string {
  try { return localStorage.getItem('active_tenant_id') || ''; } catch { return ''; }
}

function setTokens(accessToken: string): void {
  try {
    localStorage.setItem('clinic_token', accessToken);
  } catch {
    console.warn('[httpClient] Failed to save token');
  }
}

function clearTokens(): void {
  try {
    localStorage.removeItem('clinic_token');
  } catch {
    console.warn('[httpClient] Failed to clear token');
  }
}

async function attemptTokenRefresh(): Promise<boolean> {
  try {
    const res = await fetch('/api/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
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
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${getToken()}`,
    'x-tenant-id': getTenantId(),
    ...extra,
  };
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
      const res = await fetch(url, {
        ...options,
        headers: { ...buildHeaders(), ...(options.headers as Record<string, string> || {}) },
      });

      if (!res.ok) {
        const errorData: { error?: string; code?: string } = await res.json().catch(() => ({ error: res.statusText }));

        if (res.status === 401) {
          if (errorData?.code === 'TOKEN_EXPIRED' && !isRefreshing) {
            isRefreshing = true;
            refreshPromise = attemptTokenRefresh();
            const refreshed = await refreshPromise;
            isRefreshing = false;
            refreshPromise = null;

            if (refreshed) {
              const retryRes = await fetch(url, {
                ...options,
                headers: { ...buildHeaders(), ...(options.headers as Record<string, string> || {}) },
              });
              if (retryRes.ok) {
                return retryRes.status !== 204 ? await retryRes.json() : {} as T;
              }
            }
          } else if (isRefreshing && refreshPromise) {
            const refreshed = await refreshPromise;
            if (refreshed) {
              const retryRes = await fetch(url, {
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

export function apiHeaders() {
  return buildHeaders();
}

export { setTokens, clearTokens, getToken };