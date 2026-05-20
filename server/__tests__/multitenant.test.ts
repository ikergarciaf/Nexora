import { describe, it, expect, vi, beforeEach } from 'vitest';

process.env.JWT_SECRET = 'test-secret';

vi.mock('../db.ts', () => ({
  default: {
    tenant: { findUnique: vi.fn(), findMany: vi.fn(), count: vi.fn() },
    tenantUser: { findUnique: vi.fn(), findMany: vi.fn(), count: vi.fn() },
    user: { findUnique: vi.fn() },
    patient: { findMany: vi.fn(), findUnique: vi.fn(), count: vi.fn() },
    appointment: { findMany: vi.fn(), count: vi.fn() },
    invoice: { findMany: vi.fn(), count: vi.fn() },
    $disconnect: vi.fn(),
    $queryRaw: vi.fn().mockResolvedValue([{ '1': 1 }]),
  },
}));

vi.mock('../services/logger.ts', () => ({
  default: { info: vi.fn(), error: vi.fn(), warn: vi.fn() },
}));

describe('Multi-tenant Isolation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('requireAuth rejects cross-tenant access', async () => {
    vi.resetModules();
    const jwt = await import('jsonwebtoken');
    const token = jwt.default.sign({ id: 'user-1', isSuperAdmin: false }, 'test-secret', { expiresIn: '15m' });

    const { default: prisma } = await import('../db.ts');
    const { requireAuth } = await import('../middlewares/auth.ts');

    const mockFindUnique = prisma.user.findUnique as ReturnType<typeof vi.fn>;
    mockFindUnique.mockResolvedValue({ isActive: true });

    const mockMembership = prisma.tenantUser.findUnique as ReturnType<typeof vi.fn>;
    mockMembership.mockResolvedValue(null);

    const req = {
      headers: {
        authorization: `Bearer ${token}`,
        'x-tenant-id': 'tenant-unauthorized',
      },
      cookies: {},
    } as any;
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() } as any;
    const next = vi.fn();

    await requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({ error: 'Access denied for this tenant' });
    expect(next).not.toHaveBeenCalled();
  });

  it('PLAN_FEATURES correctly defines feature hierarchy', async () => {
    const { PLAN_FEATURES } = await import('../middlewares/subscription.ts');

    const starterFeatures = PLAN_FEATURES.STARTER.features;
    const proFeatures = PLAN_FEATURES.PRO.features;
    const premiumFeatures = PLAN_FEATURES.PREMIUM.features;

    expect(starterFeatures.length).toBeLessThan(proFeatures.length);
    expect(proFeatures.length).toBeLessThan(premiumFeatures.length);

    expect(starterFeatures).toContain('patients');
    expect(starterFeatures).toContain('appointments');
    expect(starterFeatures).not.toContain('ai_insights');

    expect(proFeatures).toContain('ai_insights');
    expect(proFeatures).toContain('whatsapp');

    expect(premiumFeatures).toContain('clinic_website');
    expect(premiumFeatures).toContain('public_booking');
    expect(premiumFeatures).toContain('patient_portal');
  });

  it('getTenantIdSafe throws when no tenant context', async () => {
    const { getTenantIdSafe } = await import('../utils/errors.ts');

    const reqMissing = { user: {} } as any;
    expect(() => getTenantIdSafe(reqMissing)).toThrow('No hay contexto de clínica');

    const reqNull = { user: { tenantId: null } } as any;
    expect(() => getTenantIdSafe(reqNull)).toThrow('No hay contexto de clínica');
  });

  it('getTenantIdSafe returns valid tenant ID', async () => {
    const { getTenantIdSafe } = await import('../utils/errors.ts');
    const req = { user: { tenantId: 'tenant-valid' } } as any;
    expect(getTenantIdSafe(req)).toBe('tenant-valid');
  });
});
