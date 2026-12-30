import { describe, expect, it } from 'vitest';
import { COMMERCIAL_PLANS, COMMERCIAL_PLAN_KEYS } from '../../shared/commercialPlans';
import { PRICING_PLANS } from '../services/stripeService';

describe('commercial plan catalog', () => {
  it('exposes the same plans and features to the billing API', () => {
    expect(COMMERCIAL_PLAN_KEYS).toEqual(['STARTER', 'PRO', 'PREMIUM']);
    for (const key of COMMERCIAL_PLAN_KEYS) {
      expect(PRICING_PLANS[key].name).toBe(COMMERCIAL_PLANS[key].name);
      expect(PRICING_PLANS[key].features).toEqual(COMMERCIAL_PLANS[key].features);
    }
  });

  it('has positive reference prices and a consistent annual discount', () => {
    for (const key of COMMERCIAL_PLAN_KEYS) {
      const { monthly, yearly } = COMMERCIAL_PLANS[key];
      expect(yearly).toBeGreaterThan(0);
      expect(yearly).toBeLessThan(monthly);
    }
  });
});
