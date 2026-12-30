import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import PatientsView from '../../pages/dashboard/PatientsView';
import { api } from '../../services/httpClient';

vi.mock('../../services/httpClient', () => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe('Flujo de pacientes', () => {
  it('limpia la búsqueda después de crear un paciente', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: [], total: 0, page: 1, limit: 20 });
    vi.mocked(api.post).mockResolvedValue({ id: 'nuevo', fullName: 'Ana Ejemplo' });
    render(<PatientsView isDarkMode={false} onNavigate={vi.fn()} />);
    await screen.findByText('No hay pacientes todavía');
    const search = screen.getByRole('textbox', { name: /buscar pacientes/i });
    fireEvent.change(search, { target: { value: 'Otra' } });
    await screen.findByText('No hay resultados');
    fireEvent.click(screen.getAllByRole('button', { name: 'Añadir paciente' })[0]);
    fireEvent.change(screen.getByLabelText(/nombre completo/i), { target: { value: 'Ana Ejemplo' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar paciente' }));
    await waitFor(() => expect(search).toHaveValue(''));
    await waitFor(() => expect(api.get).toHaveBeenLastCalledWith('/api/patients?page=1&limit=20'));
  });

  it('muestra el error de creación dentro del formulario y permite reintentar', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: [], total: 0, page: 1, limit: 20 });
    vi.mocked(api.post).mockRejectedValue(new Error('No se pudo guardar'));
    render(<PatientsView isDarkMode={false} onNavigate={vi.fn()} />);
    await screen.findByText('No hay pacientes todavía');
    fireEvent.click(screen.getAllByRole('button', { name: 'Añadir paciente' })[0]);
    fireEvent.change(screen.getByLabelText(/nombre completo/i), { target: { value: 'Ana Ejemplo' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar paciente' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo guardar');
    expect(screen.getByLabelText(/nombre completo/i)).toHaveValue('Ana Ejemplo');
  });
});
