import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import HeroSection from '../../pages/sections/HeroSection';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function renderHero() {
  render(<MemoryRouter><HeroSection openModal={vi.fn()} /></MemoryRouter>);
}

describe('Disponibilidad comercial en portada', () => {
  it('enlaza a la prueba cuando está disponible', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ trial: true, proposals: true }))));
    renderHero();
    expect(await screen.findByRole('link', { name: /probar 14 días gratis/i })).toHaveAttribute('href', '/prueba');
    expect(screen.getByRole('button', { name: /solicitar una demostración guiada/i })).toBeInTheDocument();
  });

  it('ofrece la demo local cuando el alta está desactivada', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ trial: false, proposals: false }))));
    renderHero();
    expect(await screen.findByRole('link', { name: /explorar demo interactiva/i })).toHaveAttribute('href', '/explorar');
    expect(screen.queryByRole('link', { name: /probar 14 días gratis/i })).not.toBeInTheDocument();
  });

  it('mantiene una alternativa útil si falla la consulta', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    renderHero();
    expect(await screen.findByRole('link', { name: /explorar demo interactiva/i })).toHaveAttribute('href', '/explorar');
  });
});
