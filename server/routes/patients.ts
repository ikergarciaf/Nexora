import { Router } from 'express';
import prisma from '../db.ts';
import { requireAuth, requireRole, getTenantId, validateUuidParam } from '../middlewares/auth.ts';
import logger from '../services/logger.ts';
import { validate, patientSchema, patientUpdateSchema } from '../validation.ts';
import { clearStatsCache } from './dashboard.ts';

export const patientRouter = Router();

patientRouter.use(requireAuth);

patientRouter.get('/', async (req, res) => {
  try {
    let tenantId: string;
    try { tenantId = getTenantId(req); } catch { return res.status(400).json({ error: 'No tenant context' }); }
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20));
    const search = (req.query.search as string || '').trim();

    const where: Record<string, unknown> = { tenantId };
    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
      ];
    }

    const [data, total] = await Promise.all([
      prisma.patient.findMany({
        where, skip: (page - 1) * limit, take: limit,
        orderBy: { fullName: 'asc' },
        select: {
          id: true, fullName: true, email: true, phone: true,
          tags: true, lastVisit: true, createdAt: true,
          _count: { select: { appointments: true } },
        },
      }),
      prisma.patient.count({ where }),
    ]);

    res.json({ data, total, page, limit });
  } catch (error) {
    logger.error({ error }, 'Failed to fetch patients');
    res.status(500).json({ error: 'Error al obtener pacientes' });
  }
});

patientRouter.post('/', requireRole(['OWNER', 'ADMIN', 'STAFF']), validate(patientSchema), async (req, res) => {
  try {
    let tenantId: string;
    try { tenantId = getTenantId(req); } catch { return res.status(400).json({ error: 'No tenant context' }); }
    const { fullName, email, phone } = req.body;

    const newPatient = await prisma.patient.create({
      data: {
        tenantId, fullName,
        email: email || undefined, phone: phone || undefined,
        tags: ['new'],
        createdById: req.user!.id,
      },
      select: { id: true, fullName: true, email: true, phone: true, tags: true, lastVisit: true, createdAt: true },
    });

    clearStatsCache(tenantId);
    res.status(201).json(newPatient);
  } catch (error) {
    logger.error({ error }, 'Failed to create patient');
    res.status(500).json({ error: 'Error al crear el paciente' });
  }
});

patientRouter.put('/:id', validateUuidParam('id'), requireRole(['OWNER', 'STAFF', 'ADMIN']), validate(patientUpdateSchema), async (req, res) => {
  try {
    let tenantId: string;
    try { tenantId = getTenantId(req); } catch { return res.status(400).json({ error: 'No tenant context' }); }
    const { id } = req.params;
    const { fullName, email, phone } = req.body;

    const updated = await prisma.patient.update({
      where: { id_tenantId: { id, tenantId } },
      data: {
        ...(fullName !== undefined && { fullName }),
        ...(email !== undefined && { email }),
        ...(phone !== undefined && { phone }),
      },
      select: { id: true, fullName: true, email: true, phone: true, tags: true, lastVisit: true, createdAt: true },
    });
    clearStatsCache(tenantId);
    res.json(updated);
  } catch (error) {
    const prismaError = error as { code?: string };
    if (prismaError.code === 'P2025') return res.status(404).json({ error: 'Paciente no encontrado' });
    logger.error({ error }, 'Failed to update patient');
    res.status(500).json({ error: 'Error al actualizar el paciente' });
  }
});

patientRouter.delete('/:id', validateUuidParam('id'), requireRole(['ADMIN', 'OWNER']), async (req, res) => {
  try {
    let tenantId: string;
    try { tenantId = getTenantId(req); } catch { return res.status(400).json({ error: 'No tenant context' }); }
    const { id } = req.params;
    await prisma.patient.delete({ where: { id_tenantId: { id, tenantId } } });
    clearStatsCache(tenantId);
    res.json({ success: true });
  } catch (error) {
    const prismaError = error as { code?: string };
    if (prismaError.code === 'P2025') return res.status(404).json({ error: 'Paciente no encontrado' });
    logger.error({ error }, 'Failed to delete patient');
    res.status(500).json({ error: 'Error al eliminar el paciente' });
  }
});

patientRouter.get('/:id', validateUuidParam('id'), async (req, res) => {
  try {
    let tenantId: string;
    try { tenantId = getTenantId(req); } catch { return res.status(400).json({ error: 'No tenant context' }); }
    const { id } = req.params;
    const patient = await prisma.patient.findUnique({
      where: { id_tenantId: { id, tenantId } },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        tags: true,
        lastVisit: true,
        createdAt: true,
        _count: { select: { appointments: true } },
      },
    });
    if (!patient) return res.status(404).json({ error: 'Paciente no encontrado' });
    res.json(patient);
  } catch (error) {
    logger.error({ error }, 'Failed to fetch patient');
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});
