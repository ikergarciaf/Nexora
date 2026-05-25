import { Router } from 'express';
import prisma from '../db.ts';
import { requireAuth } from '../middlewares/auth.ts';
import logger from '../services/logger.ts';

export const adminRouter = Router();

adminRouter.use(requireAuth);

adminRouter.use(async (req, res, next) => {
  if (!req.user?.isSuperAdmin) {
    return res.status(403).json({ error: 'Acceso denegado: solo administradores' });
  }
  next();
});

adminRouter.get('/stats', async (_req, res) => {
  try {
    const lastMonth = new Date();
    lastMonth.setMonth(lastMonth.getMonth() - 1);

    const [tenantCount, userCount, activeSubscriptions, trials, monthlyRevenue] = await Promise.all([
      prisma.tenant.count(),
      prisma.user.count(),
      prisma.tenant.count({ where: { subscriptionStatus: 'active' } }),
      prisma.tenant.count({ where: { subscriptionStatus: 'trialing' } }),
      prisma.invoice.aggregate({
        _sum: { amount: true },
        where: { status: 'PAID', issuedDate: { gte: lastMonth } },
      }),
    ]);

    res.json({
      tenantCount,
      userCount,
      activeSubscriptions,
      trials,
      monthlyRevenue: monthlyRevenue._sum.amount || 0,
    });
  } catch (error) {
    logger.error({ error }, 'Admin stats error');
    res.status(500).json({ error: 'Error al obtener estadísticas' });
  }
});

adminRouter.get('/tenants', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20));
    const skip = (page - 1) * limit;

    const [tenants, total] = await Promise.all([
      prisma.tenant.findMany({
        skip,
        take: limit,
        include: {
          memberships: {
            include: { user: { select: { id: true, name: true, email: true } } },
          },
          _count: { select: { patients: true, appointments: true, invoices: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.tenant.count(),
    ]);

    const mapped = tenants.map(t => ({
      id: t.id,
      name: t.name,
      slug: t.slug,
      specialty: t.specialty,
      plan: t.subscriptionPlan,
      status: t.subscriptionStatus,
      users: t.memberships.length,
      patientCount: t._count.patients,
      appointmentCount: t._count.appointments,
      invoiceCount: t._count.invoices,
      owner: t.memberships.find(m => m.role === 'OWNER')?.user,
      createdAt: t.createdAt,
    }));

    res.json({ data: mapped, total, page, limit });
  } catch (error) {
    logger.error({ error }, 'Admin tenants error');
    res.status(500).json({ error: 'Error al obtener clínicas' });
  }
});

adminRouter.get('/users', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20));
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        skip,
        take: limit,
        select: {
          id: true, name: true, email: true, isActive: true, isSuperAdmin: true, googleId: true, createdAt: true,
          memberships: {
            select: { role: true, tenant: { select: { id: true, name: true } } },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count(),
    ]);

    const mapped = users.map(u => ({
      id: u.id,
      name: u.name,
      email: u.email,
      isActive: u.isActive,
      isSuperAdmin: u.isSuperAdmin,
      hasGoogle: !!u.googleId,
      tenants: u.memberships.map(m => ({ id: m.tenant.id, name: m.tenant.name, role: m.role })),
      createdAt: u.createdAt,
    }));

    res.json({ data: mapped, total, page, limit });
  } catch (error) {
    logger.error({ error }, 'Admin users error');
    res.status(500).json({ error: 'Error al obtener usuarios' });
  }
});

adminRouter.put('/users/:id/toggle-active', async (req, res) => {
  try {
    const { id } = req.params;
    const user = await prisma.user.findUnique({ where: { id }, select: { isActive: true } });
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });

    const updated = await prisma.user.update({
      where: { id },
      data: { isActive: !user.isActive },
    });

    res.json({ id: updated.id, isActive: updated.isActive });
  } catch (error) {
    logger.error({ error }, 'Admin toggle user error');
    res.status(500).json({ error: 'Error al cambiar estado del usuario' });
  }
});

adminRouter.put('/tenants/:id/plan', async (req, res) => {
  try {
    const { id } = req.params;
    const { plan, status } = req.body;
    if (!plan && !status) return res.status(400).json({ error: 'Plan o estado requerido' });

    const data: Record<string, unknown> = {};
    if (plan) data.subscriptionPlan = plan;
    if (status) data.subscriptionStatus = status;

    const updated = await prisma.tenant.update({ where: { id }, data });
    res.json(updated);
  } catch (error) {
    logger.error({ error }, 'Admin update plan error');
    res.status(500).json({ error: 'Error al actualizar plan' });
  }
});
adminRouter.get('/recent-activity', async (_req, res) => {
  try {
    const [recentTenants, recentInvoices] = await Promise.all([
      prisma.tenant.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: { id: true, name: true, specialty: true, createdAt: true, subscriptionPlan: true },
      }),
      prisma.invoice.findMany({
        where: { status: 'PAID' },
        orderBy: { paidAt: 'desc' },
        take: 5,
        include: { tenant: { select: { name: true } }, patient: { select: { fullName: true } } },
      }),
    ]);

    res.json({ recentTenants, recentInvoices });
  } catch (error) {
    logger.error({ error }, 'Admin recent activity error');
    res.status(500).json({ error: 'Failed' });
  }
});
