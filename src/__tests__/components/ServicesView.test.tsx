import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import TreatmentsView from '../../pages/dashboard/TreatmentsView';
import { api } from '../../services/httpClient';

vi.mock('../../services/httpClient', () => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('Servicios', () => {
  it('muestra el error de guardado y conserva el formulario', async () => {
    vi.mocked(api.get).mockResolvedValue([]);
    vi.mocked(api.post).mockRejectedValue(new Error('No disponible'));
    render(<TreatmentsView isDarkMode={false} onNavigate={vi.fn()} />);
    await screen.findByText('No hay servicios todavía');
    fireEvent.click(screen.getAllByRole('button', { name: /añadir servicio/i })[0]);
    fireEvent.change(screen.getAllByRole('textbox')[1], { target: { value: 'Consulta' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar servicio' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('No disponible');
    expect(screen.getByDisplayValue('Consulta')).toBeInTheDocument();
  });
});
