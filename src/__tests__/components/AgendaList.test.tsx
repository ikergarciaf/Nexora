import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import AgendaView from '../../pages/dashboard/AgendaView';
import { api } from '../../services/httpClient';

vi.mock('../../services/httpClient', () => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));
vi.mock('../../hooks/useDashboardData', () => ({
  useDashboardData: () => ({ patients: [], refreshData: vi.fn() }),
  createAppointmentApi: vi.fn(),
  updateAppointmentApi: vi.fn(),
  deleteAppointmentApi: vi.fn(),
}));
vi.mock('../../hooks/useStaffData', () => ({
  useStaffData: () => ({ users: [], rooms: [], refreshStaffData: vi.fn() }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('Agenda paginada', () => {
  it('consulta otras páginas y busca en el servidor', async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: [{ id: 'a', patientId: 'p', patient: { id: 'p', fullName: 'Ana Ejemplo' }, startTime: '2026-06-01T10:00:00Z', endTime: '2026-06-01T10:30:00Z', status: 'SCHEDULED' }],
      total: 26,
    });
    render(<AgendaView isDarkMode={false} onNavigate={vi.fn()} onDataChanged={async () => {}} clinicConfig={{ specialty: 'Odontología', timezone: 'Europe/Madrid' }} />);
    await screen.findByRole('cell', { name: 'Ana Ejemplo' });
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    await waitFor(() => expect(api.get).toHaveBeenCalledWith(expect.stringContaining('page=2')));
    fireEvent.change(screen.getByRole('textbox', { name: /filtrar citas/i }), { target: { value: 'Ana' } });
    await waitFor(() => expect(api.get).toHaveBeenCalledWith(expect.stringContaining('search=Ana')));
    expect(api.get).toHaveBeenLastCalledWith(expect.stringContaining('page=1'));
  });

  it('permite cambiar el día y consultar todas las fechas', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: [], total: 0 });
    render(<AgendaView isDarkMode={false} onNavigate={vi.fn()} onDataChanged={async () => {}} clinicConfig={{ specialty: 'Odontología', timezone: 'Europe/Madrid' }} />);
    await screen.findByText('No hay citas para este día');
    fireEvent.change(screen.getByLabelText('Día de la clínica'), { target: { value: '2026-03-29' } });
    await waitFor(() => expect(api.get).toHaveBeenCalledWith(expect.stringContaining('2026-03-28T23')));
    fireEvent.click(screen.getByRole('button', { name: 'Todas las fechas' }));
    await waitFor(() => expect(api.get).toHaveBeenLastCalledWith('/api/appointments?page=1&limit=25'));
  });
});
