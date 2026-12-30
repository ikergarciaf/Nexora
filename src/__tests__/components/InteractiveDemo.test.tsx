import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import InteractiveDemo from '../../pages/InteractiveDemo';

vi.mock('../../components/FrontendNavbar', () => ({ FrontendNavbar: () => null }));
vi.mock('../../hooks/useCommercialAvailability', () => ({ useCommercialAvailability: () => ({ trial: false }) }));

describe('Recorrido de demostración', () => {
  it('guía por las secciones y ofrece una salida cuando la prueba no está disponible', () => {
    render(<MemoryRouter><InteractiveDemo /></MemoryRouter>);
    expect(screen.getByText('Paso 1 de 3 · Agenda')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Siguiente · Pacientes/ }));
    expect(screen.getByText('Paso 2 de 3 · Pacientes')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Siguiente · Servicios/ }));
    expect(screen.getByRole('link', { name: 'Consultar planes' })).toHaveAttribute('href', '/pricing');
    fireEvent.click(screen.getByRole('button', { name: 'Anterior' }));
    expect(screen.getByText('Paso 2 de 3 · Pacientes')).toBeInTheDocument();
  });

  it('permite confirmar y reiniciar una cita de ejemplo', () => {
    render(<MemoryRouter><InteractiveDemo /></MemoryRouter>);
    fireEvent.click(screen.getAllByRole('button', { name: 'Confirmar' })[0]);
    expect(screen.getByRole('status')).toHaveTextContent('Cita de ejemplo confirmada.');
    fireEvent.click(screen.getByRole('button', { name: /Reiniciar demo/ }));
    expect(screen.getByRole('status')).toHaveTextContent('Demostración reiniciada.');
    expect(screen.getAllByRole('button', { name: 'Confirmar' })).toHaveLength(2);
  });
});
