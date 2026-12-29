import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import InteractiveDemo from '../../pages/InteractiveDemo';

vi.mock('../../components/FrontendNavbar', () => ({ FrontendNavbar: () => null }));
afterEach(cleanup);

describe('Demo interactiva', () => {
  it('permite confirmar, crear y reiniciar citas de ejemplo', () => {
    render(<MemoryRouter><InteractiveDemo /></MemoryRouter>);
    fireEvent.click(screen.getAllByRole('button', { name: 'Confirmar' })[0]);
    expect(screen.getAllByText('Confirmada')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'Nueva cita' }));
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cita de ejemplo' }));
    expect(screen.getByText('Cita de ejemplo creada.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reiniciar demo' }));
    expect(screen.getAllByRole('button', { name: 'Confirmar' })).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'Pacientes' }));
    expect(screen.getByRole('heading', { name: 'Pacientes de ejemplo' })).toBeInTheDocument();
  });
});
