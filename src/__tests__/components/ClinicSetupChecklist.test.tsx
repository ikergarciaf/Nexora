import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import ClinicSetupChecklist from '../../components/ClinicSetupChecklist';
import { api } from '../../services/httpClient';

vi.mock('../../services/httpClient', () => ({ api: { get: vi.fn() } }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe('Puesta en marcha', () => {
  it('refleja el progreso real y permite abrir cada sección', async () => {
    vi.mocked(api.get).mockImplementation(async (url: string) => {
      if (url === '/api/treatments') return [{ id: 'service' }];
      return { total: 0 };
    });
    const navigate = vi.fn();
    render(<ClinicSetupChecklist clinicConfig={{ contactEmail: 'clinic@example.com' }} onNavigate={navigate} />);
    expect(await screen.findByText('2 de 4 completados')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /programar una cita/i }));
    expect(navigate).toHaveBeenCalledWith('agenda', 'new');
  });

  it('permite reintentar cuando una consulta falla', async () => {
    vi.mocked(api.get).mockRejectedValue(new Error('Sin conexión'));
    render(<ClinicSetupChecklist clinicConfig={{}} onNavigate={vi.fn()} />);
    expect(await screen.findByText(/no se pudo comprobar/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeEnabled();
  });
});
