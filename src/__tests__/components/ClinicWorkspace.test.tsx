import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, fireEvent, waitFor } from '@testing-library/react';
import HeroSection from '../../pages/sections/HeroSection';
import PatientsView from '../../pages/dashboard/PatientsView';
import { api } from '../../services/httpClient';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../../services/httpClient', () => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe('Vista pública', () => {
  it('abre la solicitud de demo y señala que la agenda es ilustrativa', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ trial: true, proposals: true }))));
    const openModal = vi.fn();
    render(<MemoryRouter><HeroSection openModal={openModal} /></MemoryRouter>);
    fireEvent.click(await screen.findByRole('button', { name: /solicitar una demostración guiada/i }));
    expect(openModal).toHaveBeenCalledWith('demo', { type: 'quote' });
    expect(screen.getByRole('link', { name: /probar 14 días gratis/i })).toHaveAttribute('href', '/prueba');
    expect(screen.getByText('Vista ilustrativa con datos ficticios')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /ver especialidades/i })).toHaveAttribute('href', '#especialidades');
  });
});

describe('Búsqueda de pacientes', () => {
  it('distingue una búsqueda sin resultados y permite limpiarla', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: [], total: 0, page: 1, limit: 20 });
    render(<PatientsView isDarkMode={false} onNavigate={vi.fn()} />);
    await screen.findByText('No hay pacientes todavía');
    fireEvent.change(screen.getByRole('textbox', { name: /buscar pacientes/i }), { target: { value: 'Ana' } });
    await screen.findByText('No hay resultados');
    expect(api.get).toHaveBeenCalledWith(expect.stringContaining('search=Ana'));
    fireEvent.click(screen.getByRole('button', { name: 'Limpiar búsqueda' }));
    await waitFor(() => expect(screen.getByText('No hay pacientes todavía')).toBeInTheDocument());
  });
});
