import { Router } from 'express';
import prisma from '../db.ts';
import { requireAuth } from '../middlewares/auth.ts';
import { getTenantIdSafe } from '../utils/errors.ts';
import { NotFoundError, ValidationError } from '../utils/errors.ts';

export const prescriptionRouter = Router();

prescriptionRouter.use(requireAuth);

prescriptionRouter.get('/', async (req, res) => {
  const tenantId = getTenantIdSafe(req);
  const patientId = req.query.patientId as string | undefined;
  const status = req.query.status as string | undefined;

  const where: Record<string, unknown> = { tenantId };
  if (patientId) where.patientId = patientId;
  if (status) where.status = status;

  const data = await prisma.prescription.findMany({
    where,
    include: {
      patient: { select: { id: true, fullName: true } },
      doctor: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json(data);
});

prescriptionRouter.post('/', async (req, res) => {
  const tenantId = getTenantIdSafe(req);
  const { patientId, medication, dosage, frequency, duration, notes } = req.body;

  if (!patientId || !medication || !dosage || !frequency) {
    throw new ValidationError('Faltan campos requeridos: patientId, medication, dosage, frequency');
  }

  const patient = await prisma.patient.findUnique({
    where: { id_tenantId: { id: patientId, tenantId } },
  });
  if (!patient) throw new NotFoundError('Paciente');

  const prescription = await prisma.prescription.create({
    data: {
      tenantId,
      patientId,
      doctorId: req.user!.id,
      medication,
      dosage,
      frequency,
      duration,
      notes,
    },
    include: {
      patient: { select: { id: true, fullName: true } },
      doctor: { select: { id: true, name: true } },
    },
  });

  res.status(201).json(prescription);
});

prescriptionRouter.put('/:id', async (req, res) => {
  const tenantId = getTenantIdSafe(req);
  const { id } = req.params;
  const { medication, dosage, frequency, duration, notes, status } = req.body;

  const existing = await prisma.prescription.findUnique({
    where: { id_tenantId: { id, tenantId } },
  });
  if (!existing) throw new NotFoundError('Receta');

  const updated = await prisma.prescription.update({
    where: { id_tenantId: { id, tenantId } },
    data: {
      ...(medication !== undefined && { medication }),
      ...(dosage !== undefined && { dosage }),
      ...(frequency !== undefined && { frequency }),
      ...(duration !== undefined && { duration }),
      ...(notes !== undefined && { notes }),
      ...(status !== undefined && { status }),
    },
    include: {
      patient: { select: { id: true, fullName: true } },
      doctor: { select: { id: true, name: true } },
    },
  });

  res.json(updated);
});

prescriptionRouter.delete('/:id', async (req, res) => {
  const tenantId = getTenantIdSafe(req);
  const { id } = req.params;

  const existing = await prisma.prescription.findUnique({
    where: { id_tenantId: { id, tenantId } },
  });
  if (!existing) throw new NotFoundError('Receta');

  await prisma.prescription.delete({ where: { id_tenantId: { id, tenantId } } });
  res.json({ success: true });
});
