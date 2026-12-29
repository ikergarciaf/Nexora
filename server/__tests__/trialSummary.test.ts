import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  tenant: vi.fn(), patientCount: vi.fn(), appointmentCount: vi.fn(),
}));
vi.mock('../db', () => ({ default: {
  tenant: { findUnique: mocks.tenant },
  patient: { count: mocks.patientCount },
  appointment: { count: mocks.appointmentCount },
} }));
vi.mock('../middlewares/auth', () => ({ requireAuth: (_req: unknown, _res: unknown, next: () => void) => next(), getTenantId: () => 'clinic-1' }));
vi.mock('../services/logger', () => ({ default: { error: vi.fn() } }));
import { dashboardRouter } from '../routes/dashboard';

function summaryHandler() {
  const layer = dashboardRouter.stack.find(item => item.route?.path === '/trial-summary');
  if (!layer?.route) throw new Error('Missing summary route');
  return layer.route.stack[0].handle as (req: unknown, res: unknown) => Promise<void>;
}

describe('Resumen de prueba', () => {
  beforeEach(() => { vi.clearAllMocks(); });
  it('devuelve los recuentos del periodo de prueba', async () => {
    mocks.tenant.mockResolvedValue({ trialEndsAt: new Date(Date.now() + 86400000) });
    mocks.patientCount.mockResolvedValue(4);
    mocks.appointmentCount.mockResolvedValueOnce(7).mockResolvedValueOnce(3);
    const res = { json: vi.fn(), status: vi.fn().mockReturnThis() };
    await summaryHandler()({}, res);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      available: true, patientsCreated: 4, appointmentsCreated: 7, appointmentsCompleted: 3,
    }));
    expect(mocks.patientCount).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ tenantId: 'clinic-1', createdAt: expect.any(Object) }),
    }));
  });
  it('indica cuando no hay periodo disponible', async () => {
    mocks.tenant.mockResolvedValue({ trialEndsAt: null });
    const res = { json: vi.fn(), status: vi.fn().mockReturnThis() };
    await summaryHandler()({}, res);
    expect(res.json).toHaveBeenCalledWith({ available: false });
    expect(mocks.patientCount).not.toHaveBeenCalled();
  });
});
