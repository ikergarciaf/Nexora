import { describe, it, expect, vi, beforeEach } from 'vitest';

describe('PRICING_PLANS', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('has correct structure for all three plans', async () => {
    const { PRICING_PLANS } = await import('../services/stripeService');
    const plans = ['STARTER', 'PRO', 'PREMIUM'];

    for (const key of plans) {
      const plan = PRICING_PLANS[key];
      expect(plan).toBeDefined();
      expect(typeof plan.name).toBe('string');
      expect(plan.priceIds).toHaveProperty('month');
      expect(plan.priceIds).toHaveProperty('year');
      expect(Array.isArray(plan.features)).toBe(true);
      expect(plan.features.length).toBeGreaterThan(0);
    }

    expect(PRICING_PLANS.STARTER.name).toBe('Starter');
    expect(PRICING_PLANS.PRO.name).toBe('Pro');
    expect(PRICING_PLANS.PREMIUM.name).toBe('Premium');
  });

  it('uses env vars for price IDs when set', async () => {
    process.env.STRIPE_PRICE_STARTER = 'price_custom_starter_month';
    process.env.STRIPE_PRICE_STARTER_YEAR = 'price_custom_starter_year';

    const { PRICING_PLANS } = await import('../services/stripeService');
    expect(PRICING_PLANS.STARTER.priceIds.month).toBe('price_custom_starter_month');
    expect(PRICING_PLANS.STARTER.priceIds.year).toBe('price_custom_starter_year');
  });

  it('uses mock IDs when env vars are not set', async () => {
    delete process.env.STRIPE_PRICE_STARTER;
    delete process.env.STRIPE_PRICE_STARTER_YEAR;

    const { PRICING_PLANS } = await import('../services/stripeService');
    expect(PRICING_PLANS.STARTER.priceIds.month).toBe('price_starter_month_mock');
    expect(PRICING_PLANS.STARTER.priceIds.year).toBe('price_starter_year_mock');
  });
});

describe('getPlanByPriceId', () => {
  beforeEach(() => {
    vi.resetModules();
    process.env.STRIPE_PRICE_STARTER = 'price_starter_month';
    process.env.STRIPE_PRICE_STARTER_YEAR = 'price_starter_year';
    process.env.STRIPE_PRICE_PRO = 'price_pro_month';
    process.env.STRIPE_PRICE_PRO_YEAR = 'price_pro_year';
    process.env.STRIPE_PRICE_PREMIUM = 'price_premium_month';
    process.env.STRIPE_PRICE_PREMIUM_YEAR = 'price_premium_year';
  });

  it('finds correct plan by month price ID', async () => {
    const { getPlanByPriceId } = await import('../services/stripeService');
    expect(getPlanByPriceId('price_starter_month')).toBe('STARTER');
    expect(getPlanByPriceId('price_pro_month')).toBe('PRO');
    expect(getPlanByPriceId('price_premium_month')).toBe('PREMIUM');
  });

  it('finds correct plan by year price ID', async () => {
    const { getPlanByPriceId } = await import('../services/stripeService');
    expect(getPlanByPriceId('price_starter_year')).toBe('STARTER');
    expect(getPlanByPriceId('price_pro_year')).toBe('PRO');
    expect(getPlanByPriceId('price_premium_year')).toBe('PREMIUM');
  });

  it('returns null for unknown price ID', async () => {
    const { getPlanByPriceId } = await import('../services/stripeService');
    expect(getPlanByPriceId('price_nonexistent')).toBeNull();
  });
});

describe('validateStripePrices', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('returns no warnings when prices differ', async () => {
    process.env.STRIPE_PRICE_STARTER = 'price_starter_month';
    process.env.STRIPE_PRICE_STARTER_YEAR = 'price_starter_year';

    const { validateStripePrices } = await import('../services/stripeService');
    const warnings = validateStripePrices();
    expect(warnings.length).toBe(0);
  });

  it('warns when month and year prices are identical', async () => {
    process.env.STRIPE_PRICE_STARTER = 'price_same';
    process.env.STRIPE_PRICE_STARTER_YEAR = 'price_same';

    const { validateStripePrices } = await import('../services/stripeService');
    const warnings = validateStripePrices();
    expect(warnings.length).toBeGreaterThanOrEqual(1);
    expect(warnings[0]).toContain('STRIPE_PRICE_STARTER');
  });

  it('skips plans that lack env vars', async () => {
    delete process.env.STRIPE_PRICE_STARTER;
    delete process.env.STRIPE_PRICE_STARTER_YEAR;

    const { validateStripePrices } = await import('../services/stripeService');
    const warnings = validateStripePrices();
    expect(Array.isArray(warnings)).toBe(true);
  });
});

describe('getStripe', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('throws when STRIPE_SECRET_KEY is not set', async () => {
    delete process.env.STRIPE_SECRET_KEY;
    const { getStripe } = await import('../services/stripeService');
    expect(() => getStripe()).toThrow('Stripe secret key is not configured');
  });

  it('creates Stripe client when key is set', async () => {
    process.env.STRIPE_SECRET_KEY = 'sk_test_mock_key';
    const { getStripe } = await import('../services/stripeService');
    const client = getStripe();
    expect(client).toBeDefined();
    expect(client.constructor.name).toBe('Stripe');
  });
});
