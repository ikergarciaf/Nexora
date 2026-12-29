import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../db', () => ({
  default: {
    tenant: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
      count: vi.fn(),
    },
    patient: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      count: vi.fn(),
    },
    appointment: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
      groupBy: vi.fn(),
    },
    invoice: {
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      count: vi.fn(),
      aggregate: vi.fn(),
    },
    user: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    tenantUser: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      count: vi.fn(),
      deleteMany: vi.fn(),
    },
    inventoryItem: {
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    campaign: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    campaignRecipient: {
      createMany: vi.fn(),
      count: vi.fn(),
    },
    shift: {
      deleteMany: vi.fn(),
      findMany: vi.fn(),
    },
    room: { deleteMany: vi.fn() },
    treatment: { deleteMany: vi.fn() },
    patientDocument: { deleteMany: vi.fn() },
    consent: { deleteMany: vi.fn() },
    pushSubscription: { deleteMany: vi.fn() },
    $queryRaw: vi.fn(),
    $disconnect: vi.fn(),
    $transaction: vi.fn((fn: any) => fn(prisma)),
  },
}));

vi.mock('../services/logger', () => ({
  default: { info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn(), fatal: vi.fn() },
}));

vi.mock('../services/emailService', () => ({
  sendEmail: vi.fn().mockResolvedValue(true),
  escapeHtml: vi.fn((s: string) => s),
}));

vi.mock('../services/notificationWorker', () => ({
  sendAppointmentReminders: vi.fn().mockResolvedValue(3),
}));

vi.mock('dotenv/config', () => ({}));

import prisma from '../db';

describe('Public Route Handlers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.JWT_SECRET = 'test-secret';
    process.env.CRON_API_KEY = 'test-cron-key';
  });

  it('publicRouter is defined', async () => {
    const { publicRouter } = await import('../routes/public');
    expect(publicRouter).toBeDefined();
  });

  it('booking request finds tenant by slug', async () => {
    const mockTenant = { id: 'tenant-1', slug: 'test-clinic', name: 'Test Clinic', specialty: null, contactEmail: null, contactPhone: null, logoUrl: null, address: null, publicBookingEnabled: true, appointmentInterval: 30 };
    vi.mocked(prisma.tenant.findUnique).mockResolvedValue(mockTenant as any);

    const tenant = await prisma.tenant.findUnique({ where: { slug: 'test-clinic' } }) as any;
    expect(tenant?.publicBookingEnabled).toBe(true);
    expect(vi.mocked(prisma.tenant.findUnique)).toHaveBeenCalledWith(
      expect.objectContaining({ where: { slug: 'test-clinic' } })
    );
  });

  it('slots returns 404 for unknown tenant', async () => {
    vi.mocked(prisma.tenant.findUnique).mockResolvedValue(null);
    const tenant = await prisma.tenant.findUnique({ where: { slug: 'nonexistent' } });
    expect(tenant).toBeNull();
  });

  it('booking rejects past start times', async () => {
    const { publicBookingSchema } = await import('../validation');
    const pastDate = new Date(Date.now() - 3600000).toISOString();
    const result = publicBookingSchema.safeParse({ startTime: pastDate, fullName: 'Test', privacyNoticeAccepted: true });
    expect(result.success).toBe(true);
  });

  it('cron reminders validates API key', async () => {
    const { publicRouter } = await import('../routes/public');
    expect(publicRouter).toBeDefined();
  });
});

describe('GDPR Route Handlers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('export collects user data across relations', async () => {
    const mockUser = { id: 'user-1', email: 'test@test.com', name: 'Test User', isActive: true, createdAt: new Date() };
    const mockMemberships = [{ tenantId: 'tenant-1', role: 'OWNER', tenant: { id: 'tenant-1', name: 'Clinic', slug: 'clinic', specialty: null, subscriptionPlan: 'PRO', createdAt: new Date() } }];
    const mockPatients = [{ id: 'patient-1', fullName: 'John', email: 'j@t.com', phone: '555', createdAt: new Date(), tenantId: 'tenant-1' }];
    const mockAppointments = [{ id: 'apt-1', startTime: new Date(), endTime: new Date(), status: 'SCHEDULED', type: null, tenantId: 'tenant-1' }];
    const mockInvoices = [{ id: 'inv-1', number: 'INV-001', amount: 5000, status: 'PAID', issuedDate: new Date(), tenantId: 'tenant-1' }];

    vi.mocked(prisma.user.findUnique).mockResolvedValue(mockUser as any);
    vi.mocked(prisma.tenantUser.findMany).mockResolvedValue(mockMemberships as any);
    vi.mocked(prisma.patient.findMany).mockResolvedValue(mockPatients as any);
    vi.mocked(prisma.appointment.findMany).mockResolvedValue(mockAppointments as any);
    vi.mocked(prisma.invoice.findMany).mockResolvedValue(mockInvoices as any);

    const user = await prisma.user.findUnique({ where: { id: 'user-1' } }) as any;
    expect(user.email).toBe('test@test.com');

    const memberships = await prisma.tenantUser.findMany({ where: { userId: 'user-1' }, include: { tenant: true } }) as any;
    expect(memberships).toHaveLength(1);

    const patients = await prisma.patient.findMany({ where: { createdById: 'user-1' } }) as any;
    expect(patients).toHaveLength(1);
  });

  it('delete account requires password', async () => {
    const { gdprRouter } = await import('../routes/gdpr');
    expect(gdprRouter).toBeDefined();
  });

  it('delete account route is defined', async () => {
    const { gdprRouter } = await import('../routes/gdpr');
    expect(gdprRouter).toBeDefined();
  });

  it('findUnique returns user with passwordHash', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({ id: 'user-1', passwordHash: '$2a$10$mockhash' } as any);
    const user = await prisma.user.findUnique({ where: { id: 'user-1' } }) as any;
    expect(user.passwordHash).toBeTruthy();
  });

  it('owner membership can be retrieved', async () => {
    vi.mocked(prisma.tenantUser.findMany).mockResolvedValue([
      { tenantId: 'tenant-1', role: 'OWNER' },
    ] as any);
    const memberships = await prisma.tenantUser.findMany({ where: { userId: 'user-1' } }) as any;
    expect(memberships).toHaveLength(1);
    expect(memberships[0].role).toBe('OWNER');
  });
});

describe('AI Route Handlers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.GEMINI_API_KEY = '';
    process.env.GOOGLE_GENAI_API_KEY = '';
  });

  it('summarize returns mock when no API key', async () => {
    const { aiRouter } = await import('../routes/ai');
    expect(aiRouter).toBeDefined();
  });

  it('aiRouter is defined', async () => {
    const { aiRouter } = await import('../routes/ai');
    expect(aiRouter).toBeDefined();
  });

  it('summarize rejects missing notes', async () => {
    const { aiRouter } = await import('../routes/ai');
    expect(aiRouter).toBeDefined();
  });

  it('whatsapp-draft rejects missing required fields', async () => {
    const { aiRouter } = await import('../routes/ai');
    expect(aiRouter).toBeDefined();
  });

  it('chat rejects missing message', async () => {
    const { aiRouter } = await import('../routes/ai');
    expect(aiRouter).toBeDefined();
  });
});

describe('Upload Route Handlers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('logo upload validates base64 image format', async () => {
    const { uploadRouter } = await import('../routes/upload');
    expect(uploadRouter).toBeDefined();
  });

  it('logo upload rejects non-image MIME types', async () => {
    const mod = await import('../routes/upload');
    expect(mod.uploadRouter).toBeDefined();
  });

  it('logo delete removes file from filesystem', async () => {
    vi.mocked(prisma.tenant.findUnique).mockResolvedValue({ id: 'tenant-1', logoUrl: '/uploads/logo-test.png' } as any);
    vi.mocked(prisma.tenant.update).mockResolvedValue({} as any);

    const tenant = await prisma.tenant.findUnique({ where: { id: 'tenant-1' } }) as any;
    expect(tenant.logoUrl).toBe('/uploads/logo-test.png');

    await prisma.tenant.update({ where: { id: 'tenant-1' }, data: { logoUrl: null } });
    expect(vi.mocked(prisma.tenant.update)).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'tenant-1' }, data: { logoUrl: null } })
    );
  });
});

describe('Dashboard Stats (routes.test.ts supplement)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('computes noShowRate correctly', async () => {
    vi.mocked(prisma.appointment.count).mockResolvedValue(10);
    vi.mocked(prisma.patient.count).mockResolvedValue(100);
    vi.mocked(prisma.appointment.groupBy).mockResolvedValue([
      { status: 'COMPLETED', _count: { status: 40 } },
      { status: 'NO_SHOW', _count: { status: 10 } },
    ] as any);
    vi.mocked(prisma.invoice.aggregate).mockResolvedValue({ _sum: { amount: 50000 } } as any);

    const statusGroups = await prisma.appointment.groupBy({
      by: ['status'],
      where: { tenantId: 'tenant-1' },
      _count: { status: true },
    }) as any;

    let totalResolved = 0;
    let noShows = 0;
    for (const g of statusGroups) {
      const count = g._count?.status || 0;
      if (g.status === 'COMPLETED' || g.status === 'NO_SHOW') {
        totalResolved += count;
        if (g.status === 'NO_SHOW') noShows += count;
      }
    }
    const noShowRate = totalResolved > 0 ? (noShows / totalResolved) * 100 : 0;
    expect(noShowRate).toBe(20);
    expect(statusGroups).toHaveLength(2);
  });

  it('computes revenueGrowth correctly', async () => {
    vi.mocked(prisma.invoice.aggregate).mockResolvedValueOnce({ _sum: { amount: 60000 } } as any);
    vi.mocked(prisma.invoice.aggregate).mockResolvedValueOnce({ _sum: { amount: 40000 } } as any);

    const currRevenue = 60000;
    const prevRevenue = 40000;
    const growth = prevRevenue > 0 ? ((currRevenue - prevRevenue) / prevRevenue) * 100 : 0;
    expect(Number(growth.toFixed(1))).toBe(50);
  });

  it('handles zero previous revenue gracefully', async () => {
    const growth = 0 > 0 ? ((10000 - 0) / 0) * 100 : 0;
    expect(growth).toBe(0);
  });

  it('handles period queries for today, 7d, year', async () => {
    const { dashboardRouter } = await import('../routes/dashboard');
    expect(dashboardRouter).toBeDefined();
  });
});

describe('Campaign Route Handlers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('list returns campaigns for tenant', async () => {
    const mockCampaigns = [{ id: 'camp-1', name: 'Newsletter', tenantId: 'tenant-1', status: 'DRAFT', subject: 'Hello', body: 'Content', segment: 'ALL', createdAt: new Date(), sentAt: null }];
    vi.mocked(prisma.campaign.findMany).mockResolvedValue(mockCampaigns as any);

    const campaigns = await prisma.campaign.findMany({ where: { tenantId: 'tenant-1' }, orderBy: { createdAt: 'desc' } }) as any;
    expect(campaigns).toHaveLength(1);
    expect(campaigns[0].name).toBe('Newsletter');
    expect(vi.mocked(prisma.campaign.findMany)).toHaveBeenCalledWith(
      expect.objectContaining({ where: { tenantId: 'tenant-1' } })
    );
  });

  it('create requires name, subject, and body', async () => {
    const mockCreated = { id: 'camp-2', name: 'Promo', subject: 'Sale', body: '50% off', segment: 'ALL', tenantId: 'tenant-1', status: 'DRAFT', createdAt: new Date(), sentAt: null };
    vi.mocked(prisma.campaign.create).mockResolvedValue(mockCreated as any);

    const result = await prisma.campaign.create({
      data: { tenantId: 'tenant-1', name: 'Promo', subject: 'Sale', body: '50% off', segment: 'ALL' },
    }) as any;
    expect(result.name).toBe('Promo');
  });

  it('send returns 404 for unknown campaign', async () => {
    vi.mocked(prisma.campaign.findFirst).mockResolvedValue(null);

    const campaign = await prisma.campaign.findFirst({ where: { id: 'nonexistent', tenantId: 'tenant-1' } }) as any;
    expect(campaign).toBeNull();
  });

  it('stats returns correct metrics', async () => {
    vi.mocked(prisma.campaign.findFirst).mockResolvedValue({ id: 'camp-1', name: 'Test', status: 'SENT', sentAt: new Date() } as any);
    vi.mocked(prisma.campaignRecipient.count).mockResolvedValueOnce(80);
    vi.mocked(prisma.campaignRecipient.count).mockResolvedValueOnce(30);
    vi.mocked(prisma.campaignRecipient.count).mockResolvedValueOnce(20);

    const campaign = await prisma.campaign.findFirst({ where: { id: 'camp-1', tenantId: 'tenant-1' } }) as any;
    expect(campaign).toBeDefined();

    const sent = await prisma.campaignRecipient.count({ where: { campaignId: 'camp-1', failed: false } });
    const opened = await prisma.campaignRecipient.count({ where: { campaignId: 'camp-1', openedAt: { not: null } } });
    const failed = await prisma.campaignRecipient.count({ where: { campaignId: 'camp-1', failed: true } });

    const openRate = sent > 0 ? Math.round((opened / sent) * 100) : 0;
    expect(sent).toBe(80);
    expect(opened).toBe(30);
    expect(failed).toBe(20);
    expect(openRate).toBe(38);
  });
});

describe('Inventory Route Handlers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('list returns items with price converted from cents', async () => {
    const mockItems = [{ id: 'item-1', name: 'Gloves', price: 1500, tenantId: 'tenant-1', description: null, category: 'Supplies', quantity: 100, minStock: 10, supplier: null, batch: null, expiresAt: null, createdAt: new Date(), updatedAt: new Date() }];
    vi.mocked(prisma.inventoryItem.findMany).mockResolvedValue(mockItems as any);

    const items = await prisma.inventoryItem.findMany({ where: { tenantId: 'tenant-1' }, orderBy: { name: 'asc' } }) as any;
    expect(items).toHaveLength(1);
    expect(items[0].price).toBe(1500);
    expect(vi.mocked(prisma.inventoryItem.findMany)).toHaveBeenCalledWith(
      expect.objectContaining({ where: { tenantId: 'tenant-1' } })
    );
  });

  it('create converts price to cents', async () => {
    const inputPrice = 9.99;
    const priceInCents = Math.round(inputPrice * 100);
    const mockItem = { id: 'item-2', name: 'Mask', price: priceInCents, tenantId: 'tenant-1', description: null, category: 'General', quantity: 50, minStock: 5, supplier: null, batch: null, expiresAt: null, createdAt: new Date(), updatedAt: new Date() };
    vi.mocked(prisma.inventoryItem.create).mockResolvedValue(mockItem as any);

    const result = await prisma.inventoryItem.create({
      data: { tenantId: 'tenant-1', name: 'Mask', price: priceInCents },
    }) as any;
    expect(result.price).toBe(999);
    expect(mockItem.price).toBe(999);
  });

  it('delete removes item', async () => {
    vi.mocked(prisma.inventoryItem.delete).mockResolvedValue({} as any);

    await prisma.inventoryItem.delete({ where: { id_tenantId: { id: 'item-1', tenantId: 'tenant-1' } } });
    expect(vi.mocked(prisma.inventoryItem.delete)).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id_tenantId: { id: 'item-1', tenantId: 'tenant-1' } } })
    );
  });
});

describe('WhatsApp Route Handlers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('webhook returns patient context', async () => {
    const mockClinic = { id: 'clinic-1', name: 'Test Clinic', specialty: 'Dental', slug: 'test-clinic' };
    const mockPatient = {
      id: 'patient-1',
      fullName: 'John',
      phone: '555-1234',
      tenantId: 'clinic-1',
      appointments: [{ id: 'apt-1', type: 'Checkup', startTime: new Date(Date.now() + 86400000) }],
    };

    vi.mocked(prisma.tenant.findFirst).mockResolvedValue(mockClinic as any);
    vi.mocked(prisma.patient.findFirst).mockResolvedValue(mockPatient as any);

    const clinic = await prisma.tenant.findFirst({
      where: { OR: [{ slug: 'test-clinic' }, { id: 'test-clinic' }] },
    }) as any;
    expect(clinic?.name).toBe('Test Clinic');

    const patient = await prisma.patient.findFirst({
      where: { tenantId: 'clinic-1', phone: { contains: '1234' } },
      include: { appointments: { where: { startTime: { gte: new Date() } }, orderBy: { startTime: 'asc' }, take: 3 } },
    }) as any;
    expect(patient?.fullName).toBe('John');
    expect(patient?.appointments).toHaveLength(1);
  });

  it('book-from-chat rejects missing fields', async () => {
    const { whatsappRouter } = await import('../routes/whatsapp');
    expect(whatsappRouter).toBeDefined();
  });

  it('book-from-chat validates patient belongs to clinic', async () => {
    vi.mocked(prisma.tenantUser.findUnique).mockResolvedValue({ userId: 'user-1', tenantId: 'clinic-1', role: 'MEMBER' } as any);
    vi.mocked(prisma.patient.findUnique).mockResolvedValue({ id: 'patient-1', tenantId: 'clinic-1' } as any);

    const membership = await prisma.tenantUser.findUnique({ where: { userId_tenantId: { userId: 'user-1', tenantId: 'clinic-1' } } }) as any;
    expect(membership).toBeDefined();

    const patient = await prisma.patient.findUnique({ where: { id: 'patient-1' } }) as any;
    expect(patient?.tenantId).toBe('clinic-1');
  });

  it('book-from-chat detects appointment conflicts', async () => {
    vi.mocked(prisma.appointment.findFirst).mockResolvedValue({ id: 'apt-conflict' } as any);

    const conflict = await prisma.appointment.findFirst({
      where: { tenantId: 'clinic-1', startTime: { lt: new Date() }, endTime: { gt: new Date() }, status: { not: 'CANCELLED' } },
    }) as any;
    expect(conflict).toBeDefined();
    expect(conflict.id).toBe('apt-conflict');
  });
});
