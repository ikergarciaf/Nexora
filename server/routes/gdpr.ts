import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import prisma from '../db.ts';
import { requireAuth } from '../middlewares/auth.ts';
import logger from '../services/logger.ts';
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

  const patients = await prisma.patient.findMany({
    where: { createdById: userId, tenantId: { in: tenantIds } },
    select: { id: true, fullName: true, email: true, phone: true, createdAt: true, tenantId: true },
  });

  const appointments = await prisma.appointment.findMany({
    where: { doctorId: userId, tenantId: { in: tenantIds } },
    select: { id: true, startTime: true, endTime: true, status: true, type: true, tenantId: true },
  });

  const invoices = await prisma.invoice.findMany({
    where: { createdById: userId, tenantId: { in: tenantIds } },
    select: { id: true, number: true, amount: true, status: true, issuedDate: true, tenantId: true },
  });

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
  res.json(allData);
});

gdprRouter.post('/delete', async (req, res) => {
  const userId = req.user!.id;
  const { password } = req.body;

  if (!password) throw new ValidationError('Contraseña requerida para eliminar la cuenta');

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new NotFoundError('Usuario');

  if (user.passwordHash) {
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) throw new AuthError('Contraseña incorrecta');
  }

  await prisma.$transaction(async (tx) => {
    const memberships = await tx.tenantUser.findMany({
      where: { userId },
      select: { tenantId: true, role: true },
    });

    const ownedTenantIds = memberships
      .filter(m => m.role === 'OWNER')
      .map(m => m.tenantId);

    for (const tenantId of ownedTenantIds) {
      const otherOwners = await tx.tenantUser.count({
        where: { tenantId, role: 'OWNER', userId: { not: userId } },
      });

      if (otherOwners === 0) {
        const tenantPatients = await tx.patient.findMany({
          where: { tenantId },
          select: { id: true, fullName: true },
        });
        const allPatientIds = tenantPatients.map(p => p.id);

        await tx.campaignRecipient.deleteMany({ where: { campaign: { tenantId } } });
        await tx.campaign.deleteMany({ where: { tenantId } });
        await tx.inventoryItem.deleteMany({ where: { tenantId } });
        await tx.pushSubscription.deleteMany({ where: { tenantId } });
        await tx.patientDocument.deleteMany({ where: { patientId: { in: allPatientIds }, tenantId } });
        await tx.consent.deleteMany({ where: { patientId: { in: allPatientIds }, tenantId } });
        await tx.appointment.deleteMany({ where: { patientId: { in: allPatientIds }, tenantId } });
        await tx.invoice.deleteMany({ where: { patientId: { in: allPatientIds }, tenantId } });
        await tx.patient.deleteMany({ where: { tenantId } });
        await tx.shift.deleteMany({ where: { tenantId } });
        await tx.room.deleteMany({ where: { tenantId } });
        await tx.treatment.deleteMany({ where: { tenantId } });
        await tx.tenantUser.deleteMany({ where: { tenantId } });
        await tx.tenant.delete({ where: { id: tenantId } });

        logger.info({ tenantId }, 'Tenant fully deleted (no remaining owners)');
      }
    }

    const remainingTenantIds = memberships
      .filter(m => !ownedTenantIds.includes(m.tenantId))
      .map(m => m.tenantId);

    await tx.appointment.deleteMany({ where: { doctorId: userId, tenantId: { in: remainingTenantIds } } });
    await tx.shift.deleteMany({ where: { userId } });
    await tx.tenantUser.deleteMany({ where: { userId } });
    await tx.user.delete({ where: { id: userId } });
  });

  logger.info({ userId }, 'User GDPR account deletion completed');
  res.json({ success: true, message: 'Cuenta eliminada correctamente' });
});
