import { Router } from 'express';
import prisma from '../db.ts';
import { requireAuth, getTenantId, requireRole, validateUuidParam } from '../middlewares/auth.ts';
import { validate, treatmentSchema, treatmentUpdateSchema } from '../validation.ts';
import logger from '../services/logger.ts';

export const treatmentRouter = Router();

treatmentRouter.use(requireAuth);

treatmentRouter.get('/', async (req, res) => {
  try {
    const treatments = await prisma.treatment.findMany({
      where: { tenantId: getTenantId(req) },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, description: true, category: true, duration: true, price: true, tenantId: true },
    });
    res.json(treatments.map(t => ({ ...t, price: t.price / 100 })));
  } catch (error) {
    logger.error({ error }, 'Failed to fetch treatments');
    res.status(500).json({ error: 'Failed to fetch treatments' });
  }
});

treatmentRouter.post('/', requireRole(['OWNER', 'ADMIN']), validate(treatmentSchema), async (req, res) => {
  try {
    const { name, description, category, duration, price } = req.body;
    const treatment = await prisma.treatment.create({
      data: { tenantId: getTenantId(req), name, description, category, duration, price: Math.round(price * 100) },
    });
    res.status(201).json({ ...treatment, price: treatment.price / 100 });
  } catch (error) {
    logger.error({ error }, 'Failed to create treatment');
    res.status(500).json({ error: 'Failed to create treatment' });
  }
});

treatmentRouter.put('/:id', validateUuidParam('id'), requireRole(['OWNER', 'ADMIN']), validate(treatmentUpdateSchema), async (req, res) => {
  try {
    const { name, description, category, duration, price } = req.body;
    const data = {
      ...(name !== undefined && { name }),
      ...(description !== undefined && { description }),
      ...(category !== undefined && { category }),
      ...(duration !== undefined && { duration }),
      ...(price !== undefined && { price: Math.round(price * 100) }),
    };
    const updated = await prisma.treatment.update({
      where: { id: req.params.id, tenantId: getTenantId(req) },
      data,
    });
    res.json({ ...updated, price: updated.price / 100 });
  } catch (error) {
    logger.error({ error }, 'Failed to update treatment');
    res.status(500).json({ error: 'Failed to update treatment' });
  }
});

treatmentRouter.delete('/:id', validateUuidParam('id'), requireRole(['OWNER', 'ADMIN']), async (req, res) => {
  try {
    await prisma.treatment.delete({
      where: { id: req.params.id, tenantId: getTenantId(req) },
    });
    res.json({ success: true });
  } catch (error) {
    logger.error({ error }, 'Failed to delete treatment');
    res.status(500).json({ error: 'Failed to delete treatment' });
  }
});
