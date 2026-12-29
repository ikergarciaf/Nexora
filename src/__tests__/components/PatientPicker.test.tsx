import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import PatientPicker from '../../components/PatientPicker';
import { api } from '../../services/httpClient';

vi.mock('../../services/httpClient', () => ({ api: { get: vi.fn() } }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe('Selector de pacientes', () => {
  it('busca en el servidor y conserva el paciente elegido al cambiar la búsqueda', async () => {
    vi.mocked(api.get).mockImplementation(async (url: string) => {
      return { data: url.includes('search=Ana') ? [{ id: 'a', fullName: 'Ana Ejemplo' }] : [] };
    });
    const onChange = vi.fn();
    const { rerender } = render(<PatientPicker value="" onChange={onChange} />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Ana' } });
    await screen.findByRole('option', { name: 'Ana Ejemplo' });
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'a' } });
    expect(onChange).toHaveBeenCalledWith('a');
    rerender(<PatientPicker value="a" onChange={onChange} />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Otra' } });
    await waitFor(() => expect(api.get).toHaveBeenCalledWith(expect.stringContaining('search=Otra')));
    await waitFor(() => expect(screen.getByRole('combobox')).toHaveValue('a'));
  });
});
