import { Router } from 'express';
import { Prisma } from '@prisma/client';
import prisma from '../db.ts';
import { requireAuth, requireRole, getTenantId, validateUuidParam } from '../middlewares/auth.ts';
import logger from '../services/logger.ts';
import { sendEmail, escapeHtml } from '../services/emailService.ts';
import { validate, appointmentSchema, appointmentUpdateSchema } from '../validation.ts';
import { clearStatsCache } from './dashboard.ts';

class AppointmentConflictError extends Error {}

export const appointmentRouter = Router();

type AppointmentWhereInput = Prisma.AppointmentWhereInput;
type AppointmentUncheckedCreateInput = Prisma.AppointmentUncheckedCreateInput;

appointmentRouter.use(requireAuth);

appointmentRouter.get('/', async (req, res) => {
  try {
    let tenantId: string;
    try { tenantId = getTenantId(req); } catch {
      return res.status(400).json({ error: 'No tenant context' });
    }

    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 50));
    const status = req.query.status as string | undefined;
    const from = req.query.from as string | undefined;
    const to = req.query.to as string | undefined;
    const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 100) : '';

    const where: AppointmentWhereInput = { tenantId };
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { patient: { fullName: { contains: search, mode: 'insensitive' } } },
        { treatment: { name: { contains: search, mode: 'insensitive' } } },
        { status: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (from || to) {
      where.startTime = {};
      if (from) where.startTime.gte = new Date(from);
      if (to) where.startTime.lte = new Date(to);
    }

    const [appointments, total] = await Promise.all([
      prisma.appointment.findMany({
        where,
        include: {
          patient: { select: { id: true, fullName: true, phone: true, email: true } },
          treatment: { select: { id: true, name: true, duration: true, price: true } },
        },
        orderBy: [{ startTime: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.appointment.count({ where }),
    ]);

    res.json({ data: appointments, total, page, limit });
  } catch (error) {
    logger.error({ error }, 'Failed to fetch appointments');
    res.status(500).json({ error: 'Error al obtener citas' });
  }
});

appointmentRouter.post('/', requireRole(['OWNER', 'ADMIN', 'STAFF']), validate(appointmentSchema), async (req, res) => {
  try {
    let tenantId: string;
    try { tenantId = getTenantId(req); } catch {
      return res.status(400).json({ error: 'No tenant context' });
    }

    const { patientId, doctorId, roomId, startTime, durationMinutes } = req.body;
    const patient = await prisma.patient.findUnique({ where: { id: patientId }, select: { tenantId: true } });
    if (!patient || patient.tenantId !== tenantId) {
      return res.status(400).json({ error: 'El paciente no pertenece a esta clínica' });
    }
    if (doctorId) {
      const doctorMembership = await prisma.tenantUser.findUnique({
        where: { userId_tenantId: { userId: doctorId, tenantId } },
        select: { id: true },
      });
      if (!doctorMembership) return res.status(400).json({ error: 'El profesional no pertenece a esta clínica' });
    }
    if (roomId) {
      const room = await prisma.room.findFirst({ where: { id: roomId, tenantId }, select: { id: true } });
      if (!room) return res.status(400).json({ error: 'La sala no pertenece a esta clínica' });
    }

    const start = new Date(startTime);
    const end = new Date(start.getTime() + (durationMinutes || 30) * 60000);

    const created = await prisma.$transaction(async (tx) => {
      const [doctorConflict, roomConflict] = await Promise.all([
        doctorId ? tx.appointment.findFirst({
          where: {
            tenantId, doctorId,
            startTime: { lt: end }, endTime: { gt: start },
            status: { notIn: ['CANCELLED', 'NO_SHOW'] },
          },
          select: { id: true },
        }) : Promise.resolve(null),
        roomId ? tx.appointment.findFirst({
          where: {
            tenantId, roomId,
            startTime: { lt: end }, endTime: { gt: start },
            status: { notIn: ['CANCELLED', 'NO_SHOW'] },
          },
          select: { id: true },
        }) : Promise.resolve(null),
      ]);

      const reasons: string[] = [];
      if (doctorConflict) reasons.push('El profesional ya tiene una cita en este horario');
      if (roomConflict) reasons.push('La sala ya está ocupada en este horario');
      if (reasons.length > 0) throw new AppointmentConflictError(reasons.join('. '));

      const createData: AppointmentUncheckedCreateInput = {
        tenantId, patientId, startTime: start, endTime: end, status: 'SCHEDULED',
      };
      if (doctorId) createData.doctorId = doctorId;
      if (roomId) createData.roomId = roomId;

      return tx.appointment.create({
        data: createData,
        include: { patient: { select: { fullName: true, email: true } } },
      });
    }, { isolationLevel: 'Serializable' });

    if (created.patient?.email) {
      let timeZone = 'Europe/Madrid';
      try {
        const tenantSettings = await prisma.tenant.findUnique({
          where: { id: tenantId },
          select: { timezone: true },
        });
        if (tenantSettings?.timezone) {
          new Intl.DateTimeFormat('es-ES', { timeZone: tenantSettings.timezone });
          timeZone = tenantSettings.timezone;
        }
      } catch {
        // Keep the safe default if tenant settings cannot be read.
      }
      const appointmentDate = new Intl.DateTimeFormat('es-ES', { dateStyle: 'long', timeZone }).format(start);
      const appointmentTime = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit', timeZone }).format(start);
      sendEmail({
        to: created.patient.email,
        subject: 'Cita registrada — Nexora',
        text: `Hola ${created.patient.fullName},\n\nTu cita ha sido registrada para el ${appointmentDate} a las ${appointmentTime}. Si la clínica necesita confirmar algún detalle, se pondrá en contacto contigo.\n\n— Nexora`,
        html: `<p>Hola <strong>${escapeHtml(created.patient.fullName)}</strong>,</p><p>Tu cita ha sido registrada para el <strong>${appointmentDate}</strong> a las <strong>${appointmentTime}</strong>. Si la clínica necesita confirmar algún detalle, se pondrá en contacto contigo.</p><p>— Nexora</p>`,
      }).catch(err => logger.error({ error: err }, 'Failed to send appointment email'));
    }

    clearStatsCache(tenantId);
    res.status(201).json(created);
  } catch (error) {
    if (error instanceof AppointmentConflictError) {
      return res.status(409).json({ error: error.message, code: 'APPOINTMENT_CONFLICT' });
    }
    const prismaError = error as { code?: string };
    if (prismaError.code === 'P2034') {
      return res.status(409).json({ error: 'La agenda ha cambiado. Revisa la disponibilidad e inténtalo de nuevo.', code: 'APPOINTMENT_CONFLICT' });
    }
    logger.error({ error }, 'Failed to create appointment');
    res.status(500).json({ error: 'Error al crear cita' });
  }
});

appointmentRouter.put('/:id', validateUuidParam('id'), requireRole(['OWNER', 'ADMIN', 'STAFF']), validate(appointmentUpdateSchema), async (req, res) => {
  try {
    let tenantId: string;
    try { tenantId = getTenantId(req); } catch {
      return res.status(400).json({ error: 'No tenant context' });
    }

    const { id } = req.params;
    const { patientId, doctorId, roomId, startTime, durationMinutes, status } = req.body;
    const existing = await prisma.appointment.findUnique({
      where: { id_tenantId: { id, tenantId } },
      select: { startTime: true, endTime: true, doctorId: true, roomId: true, status: true },
    });
    if (!existing) return res.status(404).json({ error: 'Cita no encontrada' });

    const dataToUpdate: Prisma.AppointmentUncheckedUpdateInput = {};
    if (patientId) dataToUpdate.patientId = patientId;
    if (doctorId !== undefined) dataToUpdate.doctorId = doctorId || null;
    if (roomId !== undefined) dataToUpdate.roomId = roomId || null;
    if (status) dataToUpdate.status = status;

    const effectiveStart = startTime ? new Date(startTime) : existing.startTime;
    const existingDuration = Math.max(5, Math.round((existing.endTime.getTime() - existing.startTime.getTime()) / 60000));
    const effectiveDuration = durationMinutes ?? existingDuration;
    const effectiveEnd = new Date(effectiveStart.getTime() + effectiveDuration * 60000);
    if (startTime || durationMinutes !== undefined) {
      dataToUpdate.startTime = effectiveStart;
      dataToUpdate.endTime = effectiveEnd;
      dataToUpdate.reminderSentAt = null;
      dataToUpdate.reminderClaimedAt = null;
    }
    if (status === 'CANCELLED' || status === 'NO_SHOW') {
      dataToUpdate.reminderClaimedAt = null;
    }

    if (patientId) {
      const patient = await prisma.patient.findUnique({ where: { id: patientId }, select: { tenantId: true } });
      if (!patient || patient.tenantId !== tenantId) {
        return res.status(400).json({ error: 'El paciente no pertenece a esta clínica' });
      }
    }
    if (doctorId) {
      const doctorMembership = await prisma.tenantUser.findUnique({
        where: { userId_tenantId: { userId: doctorId, tenantId } },
        select: { id: true },
      });
      if (!doctorMembership) return res.status(400).json({ error: 'El profesional no pertenece a esta clínica' });
    }
    if (roomId) {
      const room = await prisma.room.findFirst({ where: { id: roomId, tenantId }, select: { id: true } });
      if (!room) return res.status(400).json({ error: 'La sala no pertenece a esta clínica' });
    }

    const effectiveDoctorId = doctorId !== undefined ? doctorId : existing.doctorId;
    const effectiveRoomId = roomId !== undefined ? roomId : existing.roomId;
    const effectiveStatus = status || existing.status;

    const updated = await prisma.$transaction(async (tx) => {
      if (effectiveStatus !== 'CANCELLED' && effectiveStatus !== 'NO_SHOW' && (effectiveDoctorId || effectiveRoomId)) {
        const [doctorConflict, roomConflict] = await Promise.all([
          effectiveDoctorId ? tx.appointment.findFirst({
            where: {
              tenantId, id: { not: id }, doctorId: effectiveDoctorId,
              startTime: { lt: effectiveEnd }, endTime: { gt: effectiveStart },
              status: { notIn: ['CANCELLED', 'NO_SHOW'] },
            },
            select: { id: true },
          }) : Promise.resolve(null),
          effectiveRoomId ? tx.appointment.findFirst({
            where: {
              tenantId, id: { not: id }, roomId: effectiveRoomId,
              startTime: { lt: effectiveEnd }, endTime: { gt: effectiveStart },
              status: { notIn: ['CANCELLED', 'NO_SHOW'] },
            },
            select: { id: true },
          }) : Promise.resolve(null),
        ]);
        const reasons: string[] = [];
        if (doctorConflict) reasons.push('El profesional ya tiene una cita en este horario');
        if (roomConflict) reasons.push('La sala ya está ocupada en este horario');
        if (reasons.length > 0) throw new AppointmentConflictError(reasons.join('. '));
      }

      dataToUpdate.aiConflictScore = 0;
      dataToUpdate.aiAlertReason = null;
      return tx.appointment.update({
        where: { id_tenantId: { id, tenantId } },
        data: dataToUpdate,
      });
    }, { isolationLevel: 'Serializable' });

    clearStatsCache(tenantId);
    res.json(updated);
  } catch (error) {
    if (error instanceof AppointmentConflictError) {
      return res.status(409).json({ error: error.message, code: 'APPOINTMENT_CONFLICT' });
    }
    const prismaError = error as { code?: string };
    if (prismaError.code === 'P2034') {
      return res.status(409).json({ error: 'La agenda ha cambiado. Revisa la disponibilidad e inténtalo de nuevo.', code: 'APPOINTMENT_CONFLICT' });
    }
    if (prismaError.code === 'P2025') {
      return res.status(404).json({ error: 'Cita no encontrada' });
    }
    logger.error({ error }, 'Failed to update appointment');
    res.status(500).json({ error: 'Error al actualizar cita' });
  }
});

appointmentRouter.delete('/:id', validateUuidParam('id'), requireRole(['OWNER', 'ADMIN', 'STAFF']), async (req, res) => {
  try {
    let tenantId: string;
    try { tenantId = getTenantId(req); } catch {
      return res.status(400).json({ error: 'No tenant context' });
    }

    const { id } = req.params;
    await prisma.appointment.delete({
      where: { id_tenantId: { id, tenantId } },
    });
    clearStatsCache(tenantId);
    res.json({ success: true });
  } catch (error) {
    const prismaError = error as { code?: string };
    if (prismaError.code === 'P2025') {
      return res.status(404).json({ error: 'Cita no encontrada' });
    }
    logger.error({ error }, 'Failed to delete appointment');
    res.status(500).json({ error: 'Error al eliminar cita' });
  }
});
