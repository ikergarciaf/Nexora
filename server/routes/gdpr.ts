import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import prisma from '../db.ts';
import { requireAuth } from '../middlewares/auth.ts';
import logger from '../services/logger.ts';
import { logAudit } from '../services/audit.ts';
import { NotFoundError, AuthError, ValidationError } from '../utils/errors.ts';

export const gdprRouter = Router();

const gdprLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.id || ipKeyGenerator(req.ip || ''),
  message: { error: 'Demasiadas solicitudes. Inténtalo de nuevo en 1 hora.' },
});

gdprRouter.use(requireAuth);

gdprRouter.use(gdprLimiter);

gdprRouter.post('/export', async (req, res) => {
  const userId = req.user!.id;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true, isActive: true, createdAt: true },
  });
  if (!user) throw new NotFoundError('Usuario');

  const memberships = await prisma.tenantUser.findMany({
    where: { userId },
    include: {
      tenant: {
        select: { id: true, name: true, slug: true, specialty: true, subscriptionPlan: true, createdAt: true },
      },
    },
  });

  const tenantIds = memberships.map(m => m.tenantId);

  const [patients, appointments, invoices] = await Promise.all([
    prisma.patient.findMany({
      where: { createdById: userId, tenantId: { in: tenantIds } },
      select: { id: true, fullName: true, email: true, phone: true, createdAt: true, tenantId: true },
    }),
    prisma.appointment.findMany({
      where: { doctorId: userId, tenantId: { in: tenantIds } },
      select: { id: true, startTime: true, endTime: true, status: true, type: true, privacyNoticeAcceptedAt: true, privacyNoticeVersion: true, tenantId: true },
    }),
    prisma.invoice.findMany({
      where: { createdById: userId, tenantId: { in: tenantIds } },
      select: { id: true, number: true, amount: true, status: true, issuedDate: true, tenantId: true },
    }),
  ]);

  const allData = {
    exportedAt: new Date().toISOString(),
    user,
    memberships: memberships.map(m => ({
      tenantId: m.tenantId,
      role: m.role,
      tenant: m.tenant,
    })),
    patients,
    appointments,
    invoices,
  };

  logger.info({ userId }, 'User exported their GDPR data');
  logAudit({ tenantId: '', userId: req.user?.id, action: 'gdpr.export', entity: 'user', entityId: userId });
  res.json(allData);
});

gdprRouter.post('/delete', async (req, res) => {
  const userId = req.user!.id;
  const { password } = req.body;

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new NotFoundError('Usuario');
  if (!user.passwordHash) {
    return res.status(409).json({ error: 'Las cuentas que utilizan únicamente Google deben solicitar la eliminación mediante el canal de privacidad de Nexora.' });
  }
  if (typeof password !== 'string' || !password) {
    throw new ValidationError('Contraseña requerida para eliminar la cuenta');
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) throw new AuthError('Contraseña incorrecta');

  const result = await prisma.$transaction(async (tx) => {
    const memberships = await tx.tenantUser.findMany({
      where: { userId },
      select: { tenantId: true, role: true },
    });
    const ownedTenantIds = memberships.filter(m => m.role === 'OWNER').map(m => m.tenantId);

    if (ownedTenantIds.length > 0) {
      const otherOwners = await tx.tenantUser.findMany({
        where: { tenantId: { in: ownedTenantIds }, role: 'OWNER', userId: { not: userId } },
        select: { tenantId: true },
      });
      const tenantsWithoutAnotherOwner = ownedTenantIds.filter(
        tenantId => !otherOwners.some(owner => owner.tenantId === tenantId),
      );
      if (tenantsWithoutAnotherOwner.length > 0) {
        return { deleted: false as const };
      }
    }

    const tenantIds = memberships.map(m => m.tenantId);
    if (tenantIds.length > 0) {
      // Preserve the clinic's appointment history when this user leaves its team.
      await tx.appointment.updateMany({
        where: { doctorId: userId, tenantId: { in: tenantIds } },
        data: { doctorId: null },
      });
    }

    await tx.tenantUser.deleteMany({ where: { userId } });
    await tx.user.delete({ where: { id: userId } });
    // Retain security/audit history while removing its direct user reference.
    await tx.auditLog.updateMany({ where: { userId }, data: { userId: null } });

    return { deleted: true as const };
  }, { isolationLevel: 'Serializable' });

  if (!result.deleted) {
    return res.status(409).json({
      error: 'Eres el único propietario de una o varias clínicas. Solicita a Nexora la transferencia de propiedad antes de eliminar tu cuenta; así se conservarán los datos del centro.',
    });
  }

  logger.info({ userId }, 'User GDPR account deletion completed');
  logAudit({ tenantId: '', action: 'gdpr.delete', entity: 'user', entityId: userId });
  res.json({ success: true, message: 'Cuenta eliminada correctamente' });
});
