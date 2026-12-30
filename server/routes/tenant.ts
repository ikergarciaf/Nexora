import { Router } from 'express';
import prisma from '../db.ts';
import logger from '../services/logger.ts';
import { requireAuth, requireRole } from '../middlewares/auth.ts';
import { validate, tenantConfigSchema } from '../validation.ts';

const router = Router();

router.use(requireAuth);

async function resolveTenantId(req: any): Promise<string | null> {
  const headerId = req.headers['x-tenant-id'] as string | undefined;
  const userId = req.user?.id;
  if (!userId) return headerId || null;
  if (headerId) {
    const membership = await prisma.tenantUser.findUnique({
      where: { userId_tenantId: { userId, tenantId: headerId } },
      select: { id: true },
    });
    if (membership || req.user?.isSuperAdmin) return headerId;
    return null;
  }
  return req.user?.tenantId || null;
}

router.get('/config', async (req, res) => {
  try {
    const tenantId = await resolveTenantId(req);
    if (!tenantId) return res.status(401).json({ error: 'Missing or invalid tenant id' });

    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        id: true, name: true, slug: true, address: true, ownerName: true,
        specialty: true, description: true, themeColor: true, logoUrl: true,
        contactPhone: true, contactEmail: true, publicBookingEnabled: true,
        appointmentInterval: true, locale: true, timezone: true, subscriptionPlan: true,
        subscriptionStatus: true, trialEndsAt: true,
      },
    });

    if (!tenant) return res.status(404).json({ error: 'Tenant not found' });

    res.json({
      id: tenant.id,
      name: tenant.name,
      slug: tenant.slug || tenant.id,
      address: tenant.address || '',
      owner: tenant.ownerName || '',
      specialty: tenant.specialty || 'Medicina General',
      description: tenant.description || '',
      themeColor: tenant.themeColor || '#008477',
      logoUrl: tenant.logoUrl || '',
      contactPhone: tenant.contactPhone || '',
      contactEmail: tenant.contactEmail || '',
      aiEnabled: false,
      autoSummaries: false,
      publicBookingEnabled: tenant.publicBookingEnabled,
      appointmentInterval: tenant.appointmentInterval,
      locale: tenant.locale || 'es',
      timezone: tenant.timezone || 'Europe/Madrid',
      plan: tenant.subscriptionPlan,
      subscriptionStatus: tenant.subscriptionStatus,
      trialEndsAt: tenant.trialEndsAt,
    });
  } catch (err) {
    logger.error({ error: err }, 'Failed to fetch tenant config');
    res.status(500).json({ error: 'Internal error' });
  }
});

router.post('/config', requireRole(['OWNER', 'ADMIN']), validate(tenantConfigSchema), async (req, res) => {
  try {
    const tenantId = await resolveTenantId(req);
    if (!tenantId) return res.status(401).json({ error: 'Missing or invalid tenant id' });

    const {
      name, slug, address, owner, specialty, description,
      themeColor, logoUrl,       contactPhone, contactEmail,
      publicBookingEnabled, appointmentInterval, locale, timezone,
    } = req.body;

    const updated = await prisma.tenant.update({
      where: { id: tenantId },
      data: {
        ...(name !== undefined && { name }),
        ...(slug !== undefined && { slug }),
        ...(address !== undefined && { address }),
        ...(owner !== undefined && { ownerName: owner }),
        ...(specialty !== undefined && { specialty }),
        ...(description !== undefined && { description }),
        ...(themeColor !== undefined && { themeColor }),
        ...(logoUrl !== undefined && { logoUrl }),
        ...(contactPhone !== undefined && { contactPhone }),
        ...(contactEmail !== undefined && { contactEmail }),
        ...(publicBookingEnabled !== undefined && { publicBookingEnabled }),
        ...(appointmentInterval !== undefined && { appointmentInterval }),
        ...(locale !== undefined && { locale }),
        ...(timezone !== undefined && { timezone }),
      },
      select: {
        id: true, name: true, slug: true, address: true, ownerName: true,
        specialty: true, description: true, themeColor: true, logoUrl: true,
        contactPhone: true, contactEmail: true, publicBookingEnabled: true,
        appointmentInterval: true, locale: true, timezone: true,
      },
    });

    res.json({ success: true, tenant: updated });
  } catch (err) {
    logger.error({ error: err }, 'Failed to update tenant config');
    res.status(500).json({ error: 'Failed to update configuration' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    if (!req.user?.isSuperAdmin) {
      return res.status(403).json({ error: 'Solo administradores pueden eliminar entornos' });
    }

    const { id } = req.params;

    const tenant = await prisma.tenant.findUnique({ where: { id } });
    if (!tenant) return res.status(404).json({ error: 'Entorno no encontrado' });

    await prisma.tenant.delete({ where: { id } });

    logger.info({ tenantId: id, tenantName: tenant.name }, 'Tenant deleted');
    res.json({ success: true });
  } catch (err) {
    logger.error({ error: err }, 'Failed to delete tenant');
    res.status(500).json({ error: 'Error al eliminar el entorno' });
  }
});

export const tenantRouter = router;
