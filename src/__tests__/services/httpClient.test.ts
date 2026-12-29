import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

describe('httpClient', () => {
  let mockFetch: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockFetch = vi.fn();
    vi.stubGlobal('fetch', mockFetch);
    try { Object.keys(localStorage).forEach(k => localStorage.removeItem(k)); } catch {}
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('ApiError', () => {
    it('creates error with status and data', async () => {
      const { ApiError } = await import('../../services/httpClient');
      const err = new ApiError('Not found', 404, { id: '123' });
      expect(err.message).toBe('Not found');
      expect(err.status).toBe(404);
      expect(err.data).toEqual({ id: '123' });
    });
  });

  describe('api.get', () => {
    it('returns JSON on success', async () => {
      mockFetch.mockResolvedValueOnce({ ok: true, status: 200, json: () => Promise.resolve({ data: 'test' }) });
      const { api } = await import('../../services/httpClient');
      const result = await api.get('/api/test');
      expect(result).toEqual({ data: 'test' });
    });

    it('returns empty object on 204', async () => {
      mockFetch.mockResolvedValueOnce({ ok: true, status: 204, json: () => { throw new Error('no body'); } });
      const { api } = await import('../../services/httpClient');
      const result = await api.get('/api/test');
      expect(result).toEqual({});
    });

    it('throws ApiError on 400', async () => {
      mockFetch.mockResolvedValueOnce({ ok: false, status: 400, json: () => Promise.resolve({ error: 'Bad request' }) });
      const { api, ApiError } = await import('../../services/httpClient');
      await expect(api.get('/api/test')).rejects.toThrow(ApiError);
    });

    it('throws ApiError with statusText when JSON fails', async () => {
      mockFetch.mockResolvedValueOnce({ ok: false, status: 500, statusText: 'Server Error', json: () => Promise.reject(new Error('parse error')) });
      const { api, ApiError } = await import('../../services/httpClient');
      mockFetch.mockResolvedValueOnce({ ok: false, status: 500, statusText: 'Server Error', json: () => Promise.reject(new Error('parse error')) });
      mockFetch.mockResolvedValueOnce({ ok: false, status: 500, statusText: 'Server Error', json: () => Promise.reject(new Error('parse error')) });
      await expect(api.get('/api/test')).rejects.toThrow(ApiError);
    }, 15000);

    it('sends Content-Type header', async () => {
      mockFetch.mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve({}) });
      const { api } = await import('../../services/httpClient');
      await api.get('/api/test');
      expect(mockFetch).toHaveBeenCalledWith('/api/test', expect.objectContaining({
        headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
      }));
    });
  });

  describe('api.post', () => {
    it('sends JSON body and returns', async () => {
      mockFetch
        .mockResolvedValueOnce({ ok: true, status: 200, json: () => Promise.resolve({ csrfToken: 'post-csrf-token' }) })
        .mockResolvedValueOnce({ ok: true, status: 201, json: () => Promise.resolve({ id: '123' }) });
      const { api } = await import('../../services/httpClient');
      const result = await api.post('/api/data', { name: 'test' });
      expect(result).toEqual({ id: '123' });
      expect(mockFetch).toHaveBeenCalledWith('/api/data', expect.objectContaining({ method: 'POST', body: JSON.stringify({ name: 'test' }) }));
    });
  });

  describe('api.post logout CSRF', () => {
    it('fetches and sends a CSRF token for logout', async () => {
      mockFetch
        .mockResolvedValueOnce({ ok: true, status: 200, json: () => Promise.resolve({ csrfToken: 'csrf-test-token' }) })
        .mockResolvedValueOnce({ ok: true, status: 200, json: () => Promise.resolve({ success: true }) });
      const { api } = await import('../../services/httpClient');
      await api.post('/api/auth/logout');

      expect(mockFetch).toHaveBeenNthCalledWith(1, '/api/auth/csrf', expect.objectContaining({ credentials: 'include' }));
      expect(mockFetch).toHaveBeenNthCalledWith(2, '/api/auth/logout', expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ 'x-csrf-token': 'csrf-test-token' }),
      }));
    });
  });

  describe('api.put', () => {
    it('sends PUT with body', async () => {
      mockFetch
        .mockResolvedValueOnce({ ok: true, status: 200, json: () => Promise.resolve({ csrfToken: 'put-csrf-token' }) })
        .mockResolvedValueOnce({ ok: true, status: 200, json: () => Promise.resolve({ updated: true }) });
      const { api } = await import('../../services/httpClient');
      const result = await api.put('/api/data/1', { name: 'updated' });
      expect(result).toEqual({ updated: true });
      expect(mockFetch).toHaveBeenCalledWith('/api/data/1', expect.objectContaining({ method: 'PUT' }));
    });
  });

  describe('api.delete', () => {
    it('sends DELETE request', async () => {
      mockFetch
        .mockResolvedValueOnce({ ok: true, status: 200, json: () => Promise.resolve({ csrfToken: 'delete-csrf-token' }) })
        .mockResolvedValueOnce({ ok: true, status: 204, json: () => { throw new Error('no body'); } });
      const { api } = await import('../../services/httpClient');
      const result = await api.delete('/api/data/1');
      expect(result).toEqual({});
    });
  });

  describe('token refresh CSRF', () => {
    it('sends a CSRF token when refreshing an expired access token', async () => {
      mockFetch
        .mockResolvedValueOnce({ ok: false, status: 401, json: () => Promise.resolve({ error: 'Token expired', code: 'TOKEN_EXPIRED' }) })
        .mockResolvedValueOnce({ ok: true, status: 200, json: () => Promise.resolve({ csrfToken: 'refresh-csrf-token' }) })
        .mockResolvedValueOnce({ ok: true, status: 200, json: () => Promise.resolve({ accessToken: 'new-access-token' }) })
        .mockResolvedValueOnce({ ok: true, status: 200, json: () => Promise.resolve({ data: 'refreshed' }) });
      const { api } = await import('../../services/httpClient');

      const result = await api.get('/api/protected');

      expect(result).toEqual({ data: 'refreshed' });
      expect(mockFetch).toHaveBeenNthCalledWith(3, '/api/auth/refresh', expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ 'x-csrf-token': 'refresh-csrf-token' }),
      }));
    });
  });

  describe('401 handling', () => {
    it('dispatches auth:unauthorized on 401 without TOKEN_EXPIRED', async () => {
      mockFetch.mockResolvedValueOnce({ ok: false, status: 401, json: () => Promise.resolve({ error: 'Unauthorized' }) });
      const dispatchSpy = vi.fn();
      window.addEventListener('auth:unauthorized', dispatchSpy);
      const { api } = await import('../../services/httpClient');
      await expect(api.get('/api/protected')).rejects.toThrow();
      expect(dispatchSpy).toHaveBeenCalled();
      window.removeEventListener('auth:unauthorized', dispatchSpy);
    });
  });
});
