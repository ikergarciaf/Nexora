import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import TrialPage from '../../pages/TrialPage';
import SubscriptionPage from '../../pages/SubscriptionPage';
import { api } from '../../services/httpClient';

vi.mock('../../components/FrontendNavbar', () => ({ FrontendNavbar: () => null }));
vi.mock('../../components/forms/DemoForm', () => ({ default: () => <div>Formulario de prueba</div> }));
vi.mock('../../services/httpClient', () => ({
  getToken: () => 'session',
  api: { get: vi.fn(), post: vi.fn() },
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  localStorage.clear();
});

describe('Recorrido comercial', () => {
  it('solo muestra el alta cuando el servicio está disponible', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ trial: false }) }));
    render(<MemoryRouter><TrialPage /></MemoryRouter>);
    expect(await screen.findByText('El registro de prueba aún no está disponible')).toBeInTheDocument();
    expect(screen.queryByText('Formulario de prueba')).not.toBeInTheDocument();
  });

  it('ofrece una demostración cuando el alta está desactivada y hay propuestas', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ trial: false, proposals: true }) }));
    render(<MemoryRouter><TrialPage /></MemoryRouter>);
    expect(await screen.findByRole('link', { name: 'Solicitar demostración' })).toHaveAttribute('href', '/demo?type=quote');
  });

  it('permite reintentar si falla la consulta de disponibilidad', async () => {
    const fetchMock = vi.fn().mockRejectedValueOnce(new Error('Sin conexión'))
      .mockResolvedValueOnce({ ok: true, json: async () => ({ trial: true, proposals: false }) });
    vi.stubGlobal('fetch', fetchMock);
    render(<MemoryRouter><TrialPage /></MemoryRouter>);
    fireEvent.click(await screen.findByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('Formulario de prueba')).toBeInTheDocument();
  });

  it('selecciona clínica y envía el plan y periodo elegidos', async () => {
    vi.mocked(api.get).mockImplementation(async (url: string) => {
      if (url === '/api/auth/tenants') return [{ id: 'one', name: 'Clínica Uno' }, { id: 'two', name: 'Clínica Dos' }];
      if (url === '/api/billing/plans') return {
        checkoutEnabled: true,
        plans: [{ key: 'PRO', name: 'Pro', features: [], prices: { month: { amount: 5900, currency: 'eur' }, year: { amount: 58800, currency: 'eur' } } }],
      };
      return { subscriptionStatus: 'trialing', subscriptionPlan: 'STARTER', trialEndsAt: null };
    });
    vi.mocked(api.post).mockRejectedValue(new Error('Pago no disponible'));
    render(<MemoryRouter initialEntries={['/suscripcion?plan=PRO']}><SubscriptionPage /></MemoryRouter>);
    await screen.findByRole('button', { name: 'Continuar al pago' });
    fireEvent.change(screen.getByLabelText('Clínica'), { target: { value: 'two' } });
    await waitFor(() => expect(localStorage.getItem('active_tenant_id')).toBe('two'));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Continuar al pago' })).toBeEnabled());
    fireEvent.change(screen.getByLabelText('Periodo'), { target: { value: 'year' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continuar al pago' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Pago no disponible');
    expect(api.post).toHaveBeenCalledWith('/api/billing/checkout', { planKey: 'PRO', interval: 'year' });
  });
});
