import { Router } from 'express';
import crypto from 'crypto';
import rateLimit from 'express-rate-limit';
import prisma from '../db.ts';
import logger from '../services/logger.ts';
import { sendEmail, escapeHtml } from '../services/emailService.ts';
import { sendAppointmentReminders } from '../services/notificationWorker.ts';
import { validate, publicBookingSchema } from '../validation.ts';

export const publicRouter = Router();

const DEFAULT_WORK_START = parseInt(process.env.WORKING_HOURS_START || '9', 10);
const DEFAULT_WORK_END = parseInt(process.env.WORKING_HOURS_END || '20', 10);

function getPortalSecret(): string {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is required for portal token generation');
  }
  return process.env.JWT_SECRET;
}

function generatePortalToken(patientId: string): string {
  return crypto.createHmac('sha256', getPortalSecret()).update(patientId).digest('hex').slice(0, 16);
}

function verifyPortalToken(patientId: string, token: string): boolean {
  if (!token) return false;
  try {
    const a = Buffer.from(generatePortalToken(patientId), 'utf8');
    const b = Buffer.from(token, 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

const bookingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiadas reservas. Inténtalo más tarde.' },
});

const portalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiadas solicitudes. Inténtalo más tarde.' },
});

function getSlotsForDay(
  dayStart: Date,
  dayEnd: Date,
  appointments: { startTime: Date; endTime: Date }[],
  duration: number,
): string[] {
  const slots: string[] = [];
  const now = new Date();
  let cursor = new Date(dayStart);
  while (cursor < dayEnd) {
    if (cursor <= now) {
      cursor = new Date(cursor.getTime() + duration * 60000);
      continue;
    }
    const slotEnd = new Date(cursor.getTime() + duration * 60000);
    const conflicted = appointments.some(a => cursor < a.endTime && slotEnd > a.startTime);
    if (!conflicted) slots.push(cursor.toISOString());
    cursor = slotEnd;
  }
  return slots;
}

publicRouter.get('/:slug/slots', async (req, res) => {
  try {
    const { slug } = req.params;
    const { date } = req.query;

    const tenant = await prisma.tenant.findUnique({
      where: { slug },
      select: {
        id: true, name: true, specialty: true, contactEmail: true,
        contactPhone: true, logoUrl: true, address: true, publicBookingEnabled: true,
        appointmentInterval: true,
      },
    });
    if (!tenant) return res.status(404).json({ error: 'Clínica no encontrada' });
    if (!tenant.publicBookingEnabled) return res.status(403).json({ error: 'Reserva online no disponible' });

    let targetDate: Date;
    if (typeof date === 'string') targetDate = new Date(date);
    else targetDate = new Date();

    const dayStart = new Date(targetDate);
    dayStart.setHours(DEFAULT_WORK_START, 0, 0, 0);
    const dayEnd = new Date(targetDate);
    dayEnd.setHours(DEFAULT_WORK_END, 0, 0, 0);

    if (dayStart < new Date()) dayStart.setTime(Date.now() + 3600000);

    const appointments = await prisma.appointment.findMany({
      where: {
        tenantId: tenant.id,
        startTime: { gte: dayStart, lt: dayEnd },
        status: { not: 'CANCELLED' },
      },
      select: { startTime: true, endTime: true },
    });

    const staff = await prisma.user.findMany({
      where: { memberships: { some: { tenantId: tenant.id } }, isActive: true },
      select: { id: true, name: true },
    });

    const interval = tenant.appointmentInterval || 30;

    res.json({
      clinic: {
        name: tenant.name,
        specialty: tenant.specialty,
        contactEmail: tenant.contactEmail,
        contactPhone: tenant.contactPhone,
        logoUrl: tenant.logoUrl,
        address: tenant.address,
      },
      staff,
      slots: getSlotsForDay(dayStart, dayEnd, appointments, interval),
    });
  } catch (error) {
    logger.error({ error }, 'Public slots error');
    res.status(500).json({ error: 'Error al obtener horarios' });
  }
});

publicRouter.post('/:slug/book', bookingLimiter, validate(publicBookingSchema), async (req, res) => {
  try {
    const { slug } = req.params;
    const { startTime, fullName, email, phone } = req.body;

    const tenant = await prisma.tenant.findUnique({
      where: { slug },
      select: { id: true, publicBookingEnabled: true, appointmentInterval: true },
    });
    if (!tenant) return res.status(404).json({ error: 'Clínica no encontrada' });
    if (!tenant.publicBookingEnabled) return res.status(403).json({ error: 'Reserva online no disponible' });

    const start = new Date(startTime);
    if (Number.isNaN(start.getTime())) {
      return res.status(400).json({ error: 'Fecha de inicio inválida' });
    }

    const now = new Date();
    const minAllowedStart = new Date(now.getTime() + 5 * 60 * 1000);
    if (start < minAllowedStart) {
      return res.status(400).json({ error: 'La fecha de la cita debe estar al menos 5 minutos en el futuro' });
    }

    const interval = tenant.appointmentInterval || 30;
    const end = new Date(start.getTime() + interval * 60000);
    const localStart = new Date(start);
    const bookingDayStart = new Date(localStart);
    bookingDayStart.setHours(DEFAULT_WORK_START, 0, 0, 0);
    const bookingDayEnd = new Date(localStart);
    bookingDayEnd.setHours(DEFAULT_WORK_END, 0, 0, 0);

    if (start < bookingDayStart || end > bookingDayEnd) {
      return res.status(400).json({ error: 'La cita debe estar dentro del horario de atención' });
    }

    const conflict = await prisma.appointment.findFirst({
      where: {
        tenantId: tenant.id,
        startTime: { lt: end },
        endTime: { gt: start },
        status: { not: 'CANCELLED' },
      },
    });
    if (conflict) return res.status(409).json({ error: 'Ese horario ya no está disponible' });

    let patient = await prisma.patient.findFirst({
      where: { tenantId: tenant.id, email: email || '' },
    });
    if (!patient) {
      patient = await prisma.patient.create({
        data: { tenantId: tenant.id, fullName, email, phone, tags: ['booking_online'] },
      });
    }

    const appointment = await prisma.appointment.create({
      data: {
        tenantId: tenant.id,
        patientId: patient.id,
        startTime: start,
        endTime: end,
        status: 'SCHEDULED',
      },
    });

    if (email) {
      const appUrl = process.env.APP_URL || 'http://localhost:3000';
      const portalToken = generatePortalToken(patient.id);
      const portalLink = `${appUrl}/portal/${slug}/${patient.id}?token=${portalToken}`;
      sendEmail({
        to: email,
        subject: 'Cita confirmada — Nexora',
        text: `Hola ${fullName},\n\nTu cita ha sido confirmada para el ${start.toLocaleDateString('es-ES')} a las ${start.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}.\n\nGestiona tus citas aquí: ${portalLink}\n\n— Nexora`,
        html: `<p>Hola <strong>${escapeHtml(fullName)}</strong>,</p><p>Tu cita ha sido confirmada para el <strong>${start.toLocaleDateString('es-ES')}</strong> a las <strong>${start.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</strong>.</p><p>Gestiona tus citas: <a href="${portalLink}">${portalLink}</a></p><p>— Nexora</p>`,
      }).catch(err => logger.error({ error: err }, 'Failed to send booking confirmation email'));
    }

    res.status(201).json({ success: true, appointment });
  } catch (error) {
    logger.error({ error }, 'Public booking error');
    res.status(500).json({ error: 'Error al reservar cita' });
  }
});

publicRouter.get('/:slug/portal/:patientId', portalLimiter, async (req, res) => {
  try {
    const { slug, patientId } = req.params;
    const token = req.query.token as string;
    if (!verifyPortalToken(patientId, token)) {
      return res.status(403).json({ error: 'Acceso denegado. Enlace inválido.' });
    }

    const tenant = await prisma.tenant.findUnique({
      where: { slug },
      select: { id: true, name: true },
    });
    if (!tenant) return res.status(404).json({ error: 'Clínica no encontrada' });

    const patient = await prisma.patient.findFirst({
      where: { id: patientId, tenantId: tenant.id },
      select: { id: true, fullName: true, email: true, phone: true },
    });
    if (!patient) return res.status(404).json({ error: 'Paciente no encontrado' });

    const [upcomingAppointments, pastAppointments] = await Promise.all([
      prisma.appointment.findMany({
        where: { patientId, tenantId: tenant.id, startTime: { gte: new Date() }, status: { not: 'CANCELLED' } },
        orderBy: { startTime: 'asc' },
        select: { id: true, startTime: true, endTime: true, status: true, type: true },
      }),
      prisma.appointment.findMany({
        where: { patientId, tenantId: tenant.id, startTime: { lt: new Date() } },
        orderBy: { startTime: 'desc' },
        take: 10,
        select: { id: true, startTime: true, endTime: true, status: true, type: true },
      }),
    ]);

    res.json({ clinicName: tenant.name, patient, upcomingAppointments, pastAppointments });
  } catch (error) {
    logger.error({ error }, 'Patient portal error');
    res.status(500).json({ error: 'Error al cargar portal' });
  }
});

publicRouter.post('/cron/reminders', async (req, res) => {
  const configuredKey = process.env.CRON_API_KEY;
  const apiKey = req.headers['x-api-key'];
  if (!configuredKey) {
    logger.error('CRON_API_KEY is not configured');
    return res.status(503).json({ error: 'Servicio de recordatorios no configurado' });
  }
  const suppliedKey = typeof apiKey === 'string' ? Buffer.from(apiKey) : Buffer.alloc(0);
  const expectedKey = Buffer.from(configuredKey);
  if (suppliedKey.length !== expectedKey.length || suppliedKey.length === 0 || !crypto.timingSafeEqual(suppliedKey, expectedKey)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  try {
    const sent = await sendAppointmentReminders();
    res.json({ success: true, remindersSent: sent });
  } catch (error) {
    logger.error({ error }, 'Cron reminders error');
    res.status(500).json({ error: 'Worker failed' });
  }
});

publicRouter.post('/:slug/portal/:patientId/cancel', portalLimiter, async (req, res) => {
  try {
    const { slug, patientId } = req.params;
    const { appointmentId, token } = req.body;
    if (!verifyPortalToken(patientId, token)) {
      return res.status(403).json({ error: 'Acceso denegado. Token inválido.' });
    }

    const tenant = await prisma.tenant.findUnique({ where: { slug }, select: { id: true } });
    if (!tenant) return res.status(404).json({ error: 'Clínica no encontrada' });

    const appointment = await prisma.appointment.findFirst({
      where: { id: appointmentId, patientId, tenantId: tenant.id },
    });
    if (!appointment) return res.status(404).json({ error: 'Cita no encontrada' });

    await prisma.appointment.update({
      where: { id: appointmentId },
      data: { status: 'CANCELLED' },
    });
    res.json({ success: true });
  } catch (error) {
    logger.error({ error }, 'Patient cancel error');
    res.status(500).json({ error: 'Error al cancelar cita' });
  }
});
