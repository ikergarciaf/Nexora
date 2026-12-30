import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import TrialProgress from '../../components/TrialProgress';
import { api } from '../../services/httpClient';

vi.mock('../../services/httpClient', () => ({ api: { get: vi.fn() } }));
afterEach(() => { cleanup(); vi.useRealTimers(); vi.resetAllMocks(); });

describe('Progreso de prueba', () => {
  it('muestra días enteros y actividad recibida', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-02-01T12:00:00Z'));
    vi.mocked(api.get).mockResolvedValue({ available: true, patientsCreated: 4, appointmentsCreated: 7, appointmentsCompleted: 3 });
    render(<MemoryRouter><TrialProgress endsAt="2026-02-03T13:00:00Z" /></MemoryRouter>);
    expect(screen.getByText('Te quedan 3 días')).toBeInTheDocument();
    expect(await screen.findByText('Citas creadas')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver planes y contratar' })).toHaveAttribute('href', '/suscripcion');
    vi.restoreAllMocks();
  });
});
