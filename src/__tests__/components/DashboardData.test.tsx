import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { useDashboardData } from '../../hooks/useDashboardData';
import { api } from '../../services/httpClient';

vi.mock('../../services/httpClient', () => ({ api: { get: vi.fn() } }));
afterEach(() => { cleanup(); vi.resetAllMocks(); });

describe('Datos del panel', () => {
  it('solo solicita el resumen y la configuración al iniciar', async () => {
    vi.mocked(api.get).mockImplementation(async (url: string) =>
      url.includes('/stats') ? { activePatients: 2 } : { name: 'Clínica' });
    const { result } = renderHook(() => useDashboardData());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(api.get).toHaveBeenCalledTimes(2);
    expect(result.current.tenantConfig).toEqual({ name: 'Clínica' });
  });

  it('conserva la configuración si el resumen no está disponible', async () => {
    vi.mocked(api.get).mockImplementation(async (url: string) => {
      if (url.includes('/stats')) throw new Error('Resumen no disponible');
      return { name: 'Clínica' };
    });
    const { result } = renderHook(() => useDashboardData());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.tenantConfig).toEqual({ name: 'Clínica' });
    expect(result.current.stats).toBeNull();
    expect(result.current.error).toBe('Resumen no disponible');
  });
});
