import { Router } from 'express';
import { requireAuth, getTenantId } from '../middlewares/auth.ts';
import prisma from '../db.ts';
import logger from '../services/logger.ts';
import { trialReportWindow } from '../utils/trialPeriod.ts';

export const dashboardRouter = Router();

dashboardRouter.use(requireAuth);

const statsCache = new Map<string, { data: Record<string, unknown>; expiry: number }>();
const CACHE_TTL = 30_000;

function getCached(key: string) {
  const cached = statsCache.get(key);
  if (cached && cached.expiry > Date.now()) return cached.data;
  return null;
}

function setCache(key: string, data: Record<string, unknown>) {
  statsCache.set(key, { data, expiry: Date.now() + CACHE_TTL });
  if (statsCache.size > 500) {
    const now = Date.now();
    for (const [k, v] of statsCache) {
      if (v.expiry < now) statsCache.delete(k);
    }
  }
}

export function clearStatsCache(tenantId?: string): void {
  if (tenantId) {
    for (const key of statsCache.keys()) {
      if (key.startsWith(tenantId + '_')) statsCache.delete(key);
    }
  } else {
    statsCache.clear();
  }
}

dashboardRouter.get('/trial-summary', async (req, res) => {
  try {
    const tenantId = getTenantId(req);
    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId }, select: { trialEndsAt: true } });
    const window = trialReportWindow(tenant?.trialEndsAt ?? null, new Date());
    if (!window) return res.json({ available: false });
    const { start, end } = window;
    const [patientsCreated, appointmentsCreated, appointmentsCompleted] = await Promise.all([
      prisma.patient.count({ where: { tenantId, createdAt: { gte: start, lt: end } } }),
      prisma.appointment.count({ where: { tenantId, createdAt: { gte: start, lt: end } } }),
      prisma.appointment.count({ where: { tenantId, status: 'COMPLETED', startTime: { gte: start, lt: end } } }),
    ]);
    return res.json({ available: true, start: start.toISOString(), end: end.toISOString(), patientsCreated, appointmentsCreated, appointmentsCompleted });
  } catch (error) {
    logger.error({ error }, 'Trial summary error');
    return res.status(500).json({ error: 'No se pudo cargar el resumen de prueba.' });
  }
});

dashboardRouter.get('/stats', async (req, res) => {
  try {
    let tenantId: string;
    try { tenantId = getTenantId(req); } catch {
      return res.status(400).json({ error: 'No tenant context' });
    }

    const period = (req.query.period as string) || '30d';
    const comparePeriod = req.query.compare as string;

    const cached = !comparePeriod ? getCached(tenantId + '_' + period) : null;
    if (cached) return res.json(cached);

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(startOfToday);
    endOfToday.setDate(endOfToday.getDate() + 1);

    let periodDays: number;
    switch (period) {
      case '7d': periodDays = 7; break;
      case 'today': periodDays = 1; break;
      case 'year': periodDays = 365; break;
      default: periodDays = 30; break;
    }

    const periodStart = new Date();
    periodStart.setDate(periodStart.getDate() - periodDays);

    const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(endOfWeek.getDate() + 7);
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const [appointmentsThisWeek, activePatients, patientsNeedingFollowUp, statusGroups, todayAppointments] = await Promise.all([
      prisma.appointment.count({ where: { tenantId, startTime: { gte: startOfWeek, lt: endOfWeek } } }),
      prisma.patient.count({ where: { tenantId, appointments: { some: { startTime: { gte: sixMonthsAgo } } } } }),
      prisma.patient.count({
        where: {
          tenantId,
          appointments: { some: { status: 'COMPLETED' } },
          NOT: { appointments: { some: { status: 'COMPLETED', startTime: { gte: sixMonthsAgo } } } },
        },
      }),
      prisma.appointment.groupBy({ by: ['status'], where: { tenantId, startTime: { gte: periodStart } }, _count: { status: true } }),
      prisma.appointment.count({ where: { tenantId, startTime: { gte: startOfToday, lt: endOfToday } } }),
    ]);

    let totalResolved = 0;
    let noShows = 0;
    for (const g of statusGroups) {
      const count = ((g._count as Record<string, number>)?.status as number) || 0;
      if (g.status === 'COMPLETED' || g.status === 'NO_SHOW') {
        totalResolved += count;
        if (g.status === 'NO_SHOW') noShows += count;
      }
    }
    const noShowRate = totalResolved > 0 ? (noShows / totalResolved) * 100 : 0;
    const data = {
      appointmentsThisWeek,
      activePatients,
      patientsNeedingFollowUp,
      noShowRate: Number(noShowRate.toFixed(1)),
      todayAppointments,
    };
    if (!comparePeriod) setCache(tenantId + '_' + period, data);
    res.json(data);
  } catch (error) {
    logger.error({ error }, 'Dashboard stats error');
    res.status(500).json({ error: 'Error al obtener estadísticas del dashboard' });
  }
});
