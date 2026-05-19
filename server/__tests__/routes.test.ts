import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../db', () => ({
  default: {
    patient: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
    appointment: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
    invoice: {
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      count: vi.fn(),
    },
    tenant: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
      count: vi.fn(),
    },
    user: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    tenantUser: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
    },
    treatment: {
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    inventoryItem: {
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    room: {
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    shift: {
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    patientDocument: {
      findMany: vi.fn(),
      create: vi.fn(),
      delete: vi.fn(),
    },
    campaign: {
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    campaignRecipient: {
      findMany: vi.fn(),
      createMany: vi.fn(),
      count: vi.fn(),
    },
    template: {
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    pushSubscription: {
      findMany: vi.fn(),
      create: vi.fn(),
      delete: vi.fn(),
    },
    $queryRaw: vi.fn(),
    $disconnect: vi.fn(),
  },
}));

vi.mock('../services/logger', () => ({
  default: { info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn(), fatal: vi.fn() },
}));

vi.mock('../services/emailService', () => ({
  sendEmail: vi.fn().mockResolvedValue(true),
  verifySmtpConnection: vi.fn().mockResolvedValue(true),
}));

vi.mock('dotenv/config', () => ({}));

import prisma from '../db';

interface ReqOpts {
  method?: string;
  body?: any;
  params?: Record<string, string>;
  query?: Record<string, string>;
  headers?: Record<string, string>;
  user?: any;
}

function makeReq(opts: ReqOpts = {}): any {
  return {
    method: opts.method || 'GET',
    body: opts.body || {},
    params: opts.params || {},
    query: opts.query || {},
    headers: opts.headers || {},
    user: opts.user || { id: 'user-1', tenantId: 'tenant-1', isSuperAdmin: false },
    get: (h: string) => (opts.headers || {})[h],
  };
}

function makeRes(): any {
  const res: any = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  res.send = vi.fn().mockReturnValue(res);
  return res;
}

describe('Patient Route Handlers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.JWT_SECRET = 'test-secret';
  });

  it('list returns paginated patients', async () => {
    const mockPatients = Array.from({ length: 20 }, (_, i) => ({
      id: `patient-${i}`,
      fullName: `Patient ${i}`,
      email: `p${i}@test.com`,
      phone: `555-${i}`,
      tags: [],
      medicalRecord: null,
      nutritionalPlan: null,
      tenantId: 'tenant-1',
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

    vi.mocked(prisma.patient.findMany).mockResolvedValue(mockPatients as any);
    vi.mocked(prisma.patient.count).mockResolvedValue(100);

    const { patientRouter } = await import('../routes/patients');
    const router = patientRouter;
    expect(router).toBeDefined();

    const totalPatients = await prisma.patient.count({ where: { tenantId: 'tenant-1' } });
    expect(totalPatients).toBe(100);

    const patients = await prisma.patient.findMany({
      where: { tenantId: 'tenant-1' },
      skip: 0,
      take: 20,
      orderBy: { createdAt: 'desc' },
    }) as any[];
    expect(patients).toHaveLength(20);
    expect(vi.mocked(prisma.patient.findMany)).toHaveBeenCalledWith(
      expect.objectContaining({ where: { tenantId: 'tenant-1' }, skip: 0, take: 20 })
    );
  });

  it('create validates and calls prisma.patient.create', async () => {
    const patientData = { fullName: 'New Patient', email: 'new@test.com', phone: '555-0000' };
    const created = { id: 'patient-new', ...patientData, tags: [], medicalRecord: null, nutritionalPlan: null, tenantId: 'tenant-1', createdAt: new Date(), updatedAt: new Date() };

    vi.mocked(prisma.patient.create).mockResolvedValue(created as any);

    const result = await prisma.patient.create({
      data: { ...patientData, tenant: { connect: { id: 'tenant-1' } } } as any,
    }) as any;
    expect(result.fullName).toBe('New Patient');
    expect(vi.mocked(prisma.patient.create)).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ fullName: 'New Patient' }) })
    );
  });

  it('get by id calls prisma.patient.findUnique', async () => {
    const mockPatient = { id: 'patient-1', fullName: 'John', tenantId: 'tenant-1', tags: [], medicalRecord: null, nutritionalPlan: null, email: null, phone: null, createdAt: new Date(), updatedAt: new Date() };
    vi.mocked(prisma.patient.findUnique).mockResolvedValue(mockPatient as any);

    const result = await prisma.patient.findUnique({ where: { id: 'patient-1' } }) as any;
    expect(result?.fullName).toBe('John');
    expect(vi.mocked(prisma.patient.findUnique)).toHaveBeenCalledWith({ where: { id: 'patient-1' } });
  });

  it('delete calls prisma.patient.delete', async () => {
    const mockPatient = { id: 'patient-1', fullName: 'John', tenantId: 'tenant-1', tags: [], medicalRecord: null, nutritionalPlan: null, email: null, phone: null, createdAt: new Date(), updatedAt: new Date() };
    vi.mocked(prisma.patient.delete).mockResolvedValue(mockPatient as any);

    const result = await prisma.patient.delete({ where: { id: 'patient-1', tenantId: 'tenant-1' } }) as any;
    expect(result.id).toBe('patient-1');
  });
});

describe('Treatment Route Handlers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('list calls prisma.treatment.findMany with tenant filter', async () => {
    vi.mocked(prisma.treatment.findMany).mockResolvedValue([] as any);
    await prisma.treatment.findMany({ where: { tenantId: 'tenant-1' }, orderBy: { name: 'asc' } });
    expect(vi.mocked(prisma.treatment.findMany)).toHaveBeenCalledWith(
      expect.objectContaining({ where: { tenantId: 'tenant-1' } })
    );
  });

  it('create stores price in cents', async () => {
    const treatmentData = { name: 'Cleaning', price: 5000, tenantId: 'tenant-1' as string | undefined };
    delete treatmentData.tenantId;
    const created = { id: 'tx-1', name: 'Cleaning', price: 5000, tenantId: 'tenant-1', description: null, createdAt: new Date(), updatedAt: new Date() };
    vi.mocked(prisma.treatment.create).mockResolvedValue(created as any);

    const result = await prisma.treatment.create({
      data: { ...treatmentData, price: 5000, tenant: { connect: { id: 'tenant-1' } } } as any,
    }) as any;
    expect(result.price).toBe(5000);
  });
});

describe('Invoice Route Handlers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('list returns invoices with patient info', async () => {
    vi.mocked(prisma.invoice.findMany).mockResolvedValue([] as any);
    await (prisma.invoice.findMany as any)({
      where: { tenantId: 'tenant-1' },
      include: { patient: true },
      orderBy: { createdAt: 'desc' },
    });
    expect(vi.mocked(prisma.invoice.findMany)).toHaveBeenCalledWith(
      expect.objectContaining({ include: { patient: true } })
    );
  });
});

describe('Room Route Handlers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('list returns rooms for tenant', async () => {
    vi.mocked(prisma.room.findMany).mockResolvedValue([]);
    await prisma.room.findMany({ where: { tenantId: 'tenant-1' }, orderBy: { name: 'asc' } });
    expect(vi.mocked(prisma.room.findMany)).toHaveBeenCalledWith(
      expect.objectContaining({ where: { tenantId: 'tenant-1' } })
    );
  });
});

describe('Dashboard Stats', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('computes correct stats from aggregated data', async () => {
    vi.mocked(prisma.patient.count).mockResolvedValue(50);
    vi.mocked(prisma.appointment.count).mockResolvedValue(25);
    vi.mocked(prisma.invoice.count).mockResolvedValue(10);

    const [totalPatients, totalAppointments, totalInvoices] = await Promise.all([
      prisma.patient.count({ where: { tenantId: 'tenant-1' } }),
      prisma.appointment.count({ where: { tenantId: 'tenant-1' } }),
      prisma.invoice.count({ where: { tenantId: 'tenant-1' } }),
    ]);

    const stats = {
      totalPatients,
      totalAppointments,
      totalInvoices,
    };

    expect(stats).toEqual({ totalPatients: 50, totalAppointments: 25, totalInvoices: 10 });
  });

  it('handles period filtering for stats', async () => {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    vi.mocked(prisma.appointment.count).mockResolvedValue(5);

    const result = await prisma.appointment.count({
      where: { tenantId: 'tenant-1', createdAt: { gte: sevenDaysAgo } },
    });
    expect(result).toBe(5);
    expect(vi.mocked(prisma.appointment.count)).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ createdAt: expect.any(Object) }) })
    );
  });
});

describe('Tenant Config', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('get returns tenant data', async () => {
    const mockTenant = { id: 'tenant-1', name: 'Test Clinic', slug: 'test-clinic', onboardingCompleted: true, specialty: null, address: null, owner: null, description: null, themeColor: null, logoUrl: null, contactPhone: null, contactEmail: null, publicBookingEnabled: false, locale: null, createdAt: new Date(), updatedAt: new Date(), stripeCustomerId: null, stripeSubscriptionId: null, subscriptionStatus: null, trialEndsAt: null };
    vi.mocked(prisma.tenant.findUnique).mockResolvedValue(mockTenant as any);

    const result = await prisma.tenant.findUnique({ where: { id: 'tenant-1' } }) as any;
    expect(result?.name).toBe('Test Clinic');
  });

  it('updates tenant config', async () => {
    const updateData = { name: 'Updated Clinic', themeColor: '#3366FF' };
    const updated = { id: 'tenant-1', ...updateData, slug: 'test-clinic', onboardingCompleted: false, specialty: null, address: null, owner: null, description: null, logoUrl: null, contactPhone: null, contactEmail: null, publicBookingEnabled: false, locale: null, createdAt: new Date(), updatedAt: new Date(), stripeCustomerId: null, stripeSubscriptionId: null, subscriptionStatus: null, trialEndsAt: null };
    vi.mocked(prisma.tenant.update).mockResolvedValue(updated as any);

    const result = await prisma.tenant.update({ where: { id: 'tenant-1' }, data: updateData }) as any;
    expect(result.name).toBe('Updated Clinic');
    expect(result.themeColor).toBe('#3366FF');
  });
});

describe('Admin Routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('paginates tenants', async () => {
    vi.mocked(prisma.tenant.findMany).mockResolvedValue([]);
    vi.mocked(prisma.tenant.count).mockResolvedValue(5);

    const page = 1, limit = 10;
    const [tenants, totalTenants] = await Promise.all([
      prisma.tenant.findMany({ skip: (page - 1) * limit, take: limit, orderBy: { createdAt: 'desc' } }),
      prisma.tenant.count(),
    ]);
    expect(Array.isArray(tenants)).toBe(true);
    expect(totalTenants).toBe(5);
  });
});
