import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import express from 'express';
import type { Server } from 'node:http';

const mocks = vi.hoisted(() => ({
  findTenant: vi.fn(),
  updateTenant: vi.fn(),
  createCustomer: vi.fn(),
  updateCustomer: vi.fn(),
  createCheckout: vi.fn(),
  createPortal: vi.fn(),
  retrievePrice: vi.fn(),
}));

vi.mock('../db.ts', () => ({ default: { tenant: { findUnique: mocks.findTenant, update: mocks.updateTenant } } }));
vi.mock('../middlewares/auth.ts', () => ({
  requireAuth: (_req: unknown, _res: unknown, next: () => void) => next(),
  requireRole: () => (_req: unknown, _res: unknown, next: () => void) => next(),
  getTenantId: () => 'clinic-example',
}));
vi.mock('../services/logger.ts', () => ({ default: { error: vi.fn(), warn: vi.fn(), info: vi.fn() } }));
vi.mock('../services/stripeService.ts', () => ({
  PRICING_PLANS: {
    STARTER: { name: 'Starter', features: ['Agenda'], priceIds: { month: 'price_sm', year: 'price_sy' } },
    PRO: { name: 'Pro', features: ['Agenda'], priceIds: { month: 'price_pm', year: 'price_py' } },
    PREMIUM: { name: 'Premium', features: ['Agenda'], priceIds: { month: 'price_xm', year: 'price_xy' } },
  },
  getStripe: () => ({
    customers: { create: mocks.createCustomer, update: mocks.updateCustomer },
    checkout: { sessions: { create: mocks.createCheckout } },
    billingPortal: { sessions: { create: mocks.createPortal } },
    prices: { retrieve: mocks.retrievePrice },
  }),
}));

let server: Server;
let base: string;
beforeAll(async () => {
  const { billingRouter } = await import('../routes/billing.ts');
  const app = express();
  app.use(express.json());
  app.use('/billing', billingRouter);
  server = await new Promise<Server>(resolve => {
    const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
  });
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('No se pudo iniciar el servidor de pruebas');
  base = `http://127.0.0.1:${address.port}/billing`;
});
afterAll(async () => {
  await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
});
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv('BILLING_CHECKOUT_ENABLED', 'true');
  vi.stubEnv('STRIPE_SECRET_KEY', 'test-placeholder');
  vi.stubEnv('APP_URL', 'https://nexora.example');
  mocks.findTenant.mockResolvedValue({ id: 'clinic-example', name: 'Clínica de prueba' });
  mocks.createCustomer.mockResolvedValue({ id: 'customer-example' });
  mocks.updateTenant.mockResolvedValue({ id: 'clinic-example', stripeCustomerId: 'customer-example' });
  mocks.createCheckout.mockResolvedValue({ url: 'https://checkout.example/session' });
});
afterEach(() => vi.unstubAllEnvs());

async function checkout(planKey: string, interval: string) {
  return fetch(`${base}/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ planKey, interval }),
  });
}

describe('Recorrido comercial de contratación', () => {
  it.each([
    ['STARTER', 'month', 'price_sm'],
    ['STARTER', 'year', 'price_sy'],
    ['PRO', 'month', 'price_pm'],
    ['PRO', 'year', 'price_py'],
    ['PREMIUM', 'month', 'price_xm'],
    ['PREMIUM', 'year', 'price_xy'],
  ])('prepara %s en modalidad %s', async (plan, interval, price) => {
    const response = await checkout(plan, interval);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ url: 'https://checkout.example/session' });
    expect(mocks.createCheckout).toHaveBeenCalledWith(expect.objectContaining({
      customer: 'customer-example',
      mode: 'subscription',
      line_items: [{ price, quantity: 1 }],
      subscription_data: { metadata: { tenantId: 'clinic-example', planKey: plan, interval } },
      success_url: 'https://nexora.example/suscripcion?purchase=success',
      cancel_url: 'https://nexora.example/suscripcion?purchase=canceled',
    }), expect.any(Object));
  });

  it('no inicia un pago cuando la contratación está desactivada', async () => {
    vi.stubEnv('BILLING_CHECKOUT_ENABLED', 'false');
    expect((await checkout('STARTER', 'month')).status).toBe(503);
    expect(mocks.createCheckout).not.toHaveBeenCalled();
  });

  it('abre el portal para una suscripción existente', async () => {
    mocks.findTenant.mockResolvedValue({ id: 'clinic-example', stripeCustomerId: 'customer-example', stripeSubscriptionId: 'subscription-example' });
    mocks.updateCustomer.mockResolvedValue({});
    mocks.createPortal.mockResolvedValue({ url: 'https://billing.example/portal' });
    const response = await checkout('PRO', 'month');
    expect(await response.json()).toEqual({ url: 'https://billing.example/portal', portal: true });
    expect(mocks.createCheckout).not.toHaveBeenCalled();
  });

  it('permite abrir la gestión de una clínica con cliente de facturación', async () => {
    mocks.findTenant.mockResolvedValue({ id: 'clinic-example', stripeCustomerId: 'customer-example' });
    mocks.createPortal.mockResolvedValue({ url: 'https://billing.example/portal' });
    const response = await fetch(`${base}/portal`, { method: 'POST' });
    expect(await response.json()).toEqual({ url: 'https://billing.example/portal' });
    expect(mocks.createPortal).toHaveBeenCalledWith({
      customer: 'customer-example', return_url: 'https://nexora.example/dashboard',
    });
  });

  it('solo muestra precios recurrentes con el periodo esperado', async () => {
    mocks.retrievePrice.mockImplementation(async (id: string) => ({
      active: true, recurring: { interval: id.endsWith('y') ? 'year' : 'month', interval_count: 1 },
      unit_amount: 2900, currency: 'eur',
    }));
    const response = await fetch(`${base}/plans`);
    const catalog = await response.json();
    expect(catalog.checkoutEnabled).toBe(true);
    expect(catalog.plans[0].prices).toEqual({
      month: { amount: 2900, currency: 'eur' }, year: { amount: 2900, currency: 'eur' },
    });
    mocks.retrievePrice.mockResolvedValue({ active: true, recurring: { interval: 'month', interval_count: 1 }, unit_amount: 2900, currency: 'eur' });
    const mismatched = await (await fetch(`${base}/plans`)).json();
    expect(mismatched.plans[0].prices.year).toBeNull();
  });
});
