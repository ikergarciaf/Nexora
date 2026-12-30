import { Router } from 'express';
import crypto from 'crypto';
import rateLimit from 'express-rate-limit';
import prisma from '../db.ts';
import logger from '../services/logger.ts';
import { sendEmail, escapeHtml, isEmailConfigured } from '../services/emailService.ts';
import { sendAppointmentReminders } from '../services/notificationWorker.ts';
import { validate, publicBookingSchema, demoRequestSchema } from '../validation.ts';
import { getAppUrl } from '../utils/appUrl.ts';

export const publicRouter = Router();

publicRouter.get('/commercial-availability', (_req, res) => {
  res.json({
    trial: process.env.REGISTRATION_ENABLED === 'true' && isEmailConfigured(),
    proposals: process.env.DEMO_REQUESTS_ENABLED === 'true',
  });
});

const DEFAULT_WORK_START = parseInt(process.env.WORKING_HOURS_START || '9', 10);
const DEFAULT_WORK_END = parseInt(process.env.WORKING_HOURS_END || '20', 10);

function isUuid(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function getPortalSecret(): string {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is required for portal token generation');
  }
  return process.env.JWT_SECRET;
}

function generatePortalToken(patientId: string): string {
  const expiresAt = Date.now() + 90 * 24 * 60 * 60 * 1000;
  const payload = Buffer.from(`${patientId}:${expiresAt}`).toString('base64url');
  const signature = crypto.createHmac('sha256', getPortalSecret()).update(payload).digest('hex');
  return `${payload}.${signature}`;
}

function verifyPortalToken(patientId: string, token: string): boolean {
  if (!token || token.length > 512) return false;
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return false;
    const [payload, signature] = parts;
    if (!payload || !signature) return false;
    const decoded = Buffer.from(payload, 'base64url').toString('utf8');
    const separator = decoded.lastIndexOf(':');
    if (separator < 1) return false;
    const tokenPatientId = decoded.slice(0, separator);
    const expiresAt = Number(decoded.slice(separator + 1));
    if (tokenPatientId !== patientId || !Number.isSafeInteger(expiresAt) || expiresAt <= Date.now()) return false;

    const expected = crypto.createHmac('sha256', getPortalSecret()).update(payload).digest();
    const supplied = Buffer.from(signature, 'hex');
    if (supplied.length !== expected.length) return false;
    return crypto.timingSafeEqual(expected, supplied);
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

const leadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Has enviado demasiadas solicitudes. Inténtalo más tarde.' },
});

const portalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiadas solicitudes. Inténtalo más tarde.' },
});


function getZonedDateParts(date: Date, timeZone: string): { year: number; month: number; day: number; hour: number; minute: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return {
    year: Number(values.year), month: Number(values.month), day: Number(values.day),
    hour: Number(values.hour), minute: Number(values.minute),
  };
}

function zonedDateTimeToUtc(
  year: number, month: number, day: number, hour: number, minute: number, timeZone: string,
): Date {
  const desiredUtc = Date.UTC(year, month - 1, day, hour, minute);
  let guess = desiredUtc;
  for (let attempt = 0; attempt < 4; attempt++) {
    const local = getZonedDateParts(new Date(guess), timeZone);
    const representedUtc = Date.UTC(local.year, local.month - 1, local.day, local.hour, local.minute);
    const difference = desiredUtc - representedUtc;
    if (difference === 0) break;
    guess += difference;
  }
  return new Date(guess);
}

function getLocalDateString(date: Date, timeZone: string): string {
  const parts = getZonedDateParts(date, timeZone);
  return `${parts.year}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`;
}

export function getZonedDayBounds(dateString: string, timeZone: string): { dayStart: Date; dayEnd: Date } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString);
  if (!match) return null;
  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText), month = Number(monthText), day = Number(dayText);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;
  return {
    dayStart: zonedDateTimeToUtc(year, month, day, DEFAULT_WORK_START, 0, timeZone),
    dayEnd: zonedDateTimeToUtc(year, month, day, DEFAULT_WORK_END, 0, timeZone),
  };
}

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
    if (slotEnd <= dayEnd && !conflicted) slots.push(cursor.toISOString());
    cursor = slotEnd;
  }
  return slots;
}

publicRouter.post('/demo-request', leadLimiter, validate(demoRequestSchema), async (req, res) => {
  try {
    if (process.env.DEMO_REQUESTS_ENABLED !== 'true') {
      return res.status(503).json({ error: 'El formulario de solicitudes está desactivado hasta completar la configuración de privacidad.' });
    }
    const salesEmail = process.env.SALES_EMAIL?.trim();
    if (!salesEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(salesEmail)) {
      return res.status(503).json({ error: 'El canal de solicitudes comerciales no está configurado. Inténtalo más tarde.' });
    }

    const { name, email, phone, clinicType, clinicName, plan, interval } = req.body;
    const sent = await sendEmail({
      to: salesEmail,
      subject: 'Nueva solicitud de demostración — Nexora',
      text: [
        'Se ha recibido una nueva solicitud desde la web de Nexora.',
        '',
        `Contacto: ${name}`,
        `Email: ${email}`,
        `Teléfono: ${phone}`,
        `Tipo de centro: ${clinicType}`,
        `Nombre del centro: ${clinicName}`,
        `Plan de interés: ${plan || 'Por definir'}`,
        `Periodicidad: ${interval === 'year' ? 'Anual' : interval === 'month' ? 'Mensual' : 'Por definir'}`,
        '',
        'La persona ha aceptado la política de privacidad para que Nexora pueda responder a esta solicitud.',
      ].join('\n'),
      html: `<h2>Nueva solicitud de demostración</h2><p><strong>Contacto:</strong> ${escapeHtml(name)}</p><p><strong>Email:</strong> ${escapeHtml(email)}</p><p><strong>Teléfono:</strong> ${escapeHtml(phone)}</p><p><strong>Tipo de centro:</strong> ${escapeHtml(clinicType)}</p><p><strong>Centro:</strong> ${escapeHtml(clinicName)}</p><p><strong>Plan de interés:</strong> ${escapeHtml(plan || 'Por definir')}</p><p><strong>Periodicidad:</strong> ${interval === 'year' ? 'Anual' : interval === 'month' ? 'Mensual' : 'Por definir'}</p><p>La persona ha aceptado la política de privacidad para que Nexora pueda responder a esta solicitud.</p>`,
    });

    if (!sent) return res.status(503).json({ error: 'No se pudo enviar tu solicitud en este momento. Inténtalo más tarde.' });
    logger.info({ event: 'demo_request_received' }, 'Public demo request delivered');
    res.status(201).json({ success: true });
  } catch (error) {
    logger.error({ error }, 'Public demo request failed');
    res.status(500).json({ error: 'No se pudo procesar la solicitud. Inténtalo más tarde.' });
  }
});

publicRouter.get('/:slug/slots', async (req, res) => {
  try {
    const { slug } = req.params;
    const { date } = req.query;

    const tenant = await prisma.tenant.findUnique({
      where: { slug },
      select: {
        id: true, name: true, specialty: true, contactEmail: true,
        contactPhone: true, logoUrl: true, address: true, publicBookingEnabled: true,
        appointmentInterval: true, timezone: true,
      },
    });
    if (!tenant) return res.status(404).json({ error: 'Clínica no encontrada' });
    if (!tenant.publicBookingEnabled) return res.status(403).json({ error: 'Reserva online no disponible' });
    const timeZone = tenant.timezone || 'Europe/Madrid';
    const dateString = typeof date === 'string' ? date : getLocalDateString(new Date(), timeZone);
    const bounds = getZonedDayBounds(dateString, timeZone);
    if (!bounds) return res.status(400).json({ error: 'Fecha no válida. Usa el formato AAAA-MM-DD.' });
    const { dayStart, dayEnd } = bounds;

    const appointments = await prisma.appointment.findMany({
      where: {
        tenantId: tenant.id,
        startTime: { gte: dayStart, lt: dayEnd },
        status: { not: 'CANCELLED' },
      },
      select: { startTime: true, endTime: true },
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
      timezone: timeZone,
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
      select: { id: true, publicBookingEnabled: true, appointmentInterval: true, timezone: true },
    });
    if (!tenant) return res.status(404).json({ error: 'Clínica no encontrada' });
    if (!tenant.publicBookingEnabled) return res.status(403).json({ error: 'Reserva online no disponible' });
    const appUrl = getAppUrl();
    if (!appUrl) return res.status(503).json({ error: 'La dirección pública de la clínica no está configurada. Contacta con el administrador.' });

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
    const timeZone = tenant.timezone || 'Europe/Madrid';
    const localParts = getZonedDateParts(start, timeZone);
    const localDate = `${localParts.year}-${String(localParts.month).padStart(2, '0')}-${String(localParts.day).padStart(2, '0')}`;
    const bounds = getZonedDayBounds(localDate, timeZone);
    if (!bounds || start < bounds.dayStart || end > bounds.dayEnd) {
      return res.status(400).json({ error: 'La cita debe estar dentro del horario de atención' });
    }
    const localMinute = localParts.hour * 60 + localParts.minute;
    const openingMinute = DEFAULT_WORK_START * 60;
    if (localParts.minute % 1 !== 0 || (localMinute - openingMinute) % interval !== 0 || start.getUTCSeconds() !== 0 || start.getUTCMilliseconds() !== 0) {
      return res.status(400).json({ error: 'El horario solicitado no coincide con los intervalos disponibles' });
    }

    let bookingResult: { appointment: any; patientId: string } | null = null;
    try {
      bookingResult = await prisma.$transaction(async (tx) => {
        const conflict = await tx.appointment.findFirst({
          where: {
            tenantId: tenant.id,
            startTime: { lt: end },
            endTime: { gt: start },
            status: { notIn: ['CANCELLED', 'NO_SHOW'] },
          },
          select: { id: true },
        });
        if (conflict) return null;

        let patient = email
          ? await tx.patient.findFirst({ where: { tenantId: tenant.id, email } })
          : null;
        if (!patient) {
          patient = await tx.patient.create({
            data: { tenantId: tenant.id, fullName, email: email || null, phone: phone || null, tags: ['booking_online'] },
          });
        }

        const createdAppointment = await tx.appointment.create({
          data: {
            tenantId: tenant.id,
            patientId: patient.id,
            startTime: start,
            endTime: end,
            status: 'SCHEDULED',
            privacyNoticeAcceptedAt: new Date(),
            privacyNoticeVersion: '2026-12-29-v1',
          },
        });
        return { appointment: createdAppointment, patientId: patient.id };
      }, { isolationLevel: 'Serializable' });
    } catch (error) {
      const prismaError = error as { code?: string };
      if (prismaError.code === 'P2034') {
        return res.status(409).json({ error: 'Ese horario acaba de ser reservado. Elige otro.' });
      }
      throw error;
    }
    if (!bookingResult) return res.status(409).json({ error: 'Ese horario ya no está disponible' });
    const { appointment, patientId } = bookingResult;

    const portalToken = generatePortalToken(patientId);
    const portalLink = `${appUrl}/portal/${slug}/${patientId}?token=${portalToken}`;
    let emailSent = false;
    if (email) {
      emailSent = await sendEmail({
        to: email,
        subject: 'Solicitud de cita recibida — Nexora',
        text: `Hola ${fullName},\n\nHemos recibido tu solicitud de cita para el ${start.toLocaleDateString('es-ES', { timeZone })} a las ${start.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', timeZone })}. La clínica revisará la solicitud y te confirmará la reserva.\n\nPuedes consultar tu solicitud aquí: ${portalLink}\n\n— Nexora`,
        html: `<p>Hola <strong>${escapeHtml(fullName)}</strong>,</p><p>Hemos recibido tu solicitud de cita para el <strong>${start.toLocaleDateString('es-ES', { timeZone })}</strong> a las <strong>${start.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', timeZone })}</strong>. La clínica revisará la solicitud y te confirmará la reserva.</p><p>Puedes consultar tu solicitud: <a href="${portalLink}">Gestionar mi solicitud</a></p><p>— Nexora</p>`,
      }).catch(error => {
        logger.error({ error }, 'Failed to send booking request email');
        return false;
      });
    }

    res.status(201).json({
      success: true,
      appointment: { id: appointment.id, startTime: appointment.startTime, endTime: appointment.endTime, status: appointment.status },
      portalUrl: portalLink,
      emailSent,
    });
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
      select: { id: true, name: true, timezone: true },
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

    res.json({ clinicName: tenant.name, timezone: tenant.timezone || 'Europe/Madrid', patient, upcomingAppointments, pastAppointments });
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
    if (!isUuid(patientId) || !isUuid(appointmentId)) return res.status(400).json({ error: 'Identificador de cita no válido' });
    if (!verifyPortalToken(patientId, token)) {
      return res.status(403).json({ error: 'Acceso denegado. Token inválido.' });
    }

    const tenant = await prisma.tenant.findUnique({ where: { slug }, select: { id: true } });
    if (!tenant) return res.status(404).json({ error: 'Clínica no encontrada' });

    const result = await prisma.appointment.updateMany({
      where: {
        id: appointmentId,
        patientId,
        tenantId: tenant.id,
        status: { in: ['SCHEDULED', 'CONFIRMED'] },
        startTime: { gte: new Date() },
      },
      data: { status: 'CANCELLED', reminderClaimedAt: null },
    });
    if (result.count !== 1) return res.status(404).json({ error: 'Cita no encontrada o ya no se puede cancelar' });
    res.json({ success: true });
  } catch (error) {
    logger.error({ error }, 'Patient cancel error');
    res.status(500).json({ error: 'Error al cancelar cita' });
  }
});


publicRouter.post('/:slug/portal/:patientId/reschedule', portalLimiter, async (req, res) => {
  try {
    const { slug, patientId } = req.params;
    const { appointmentId, newStartTime, token } = req.body;
    if (!isUuid(patientId) || !isUuid(appointmentId) || typeof newStartTime !== 'string') return res.status(400).json({ error: 'Datos de reprogramación no válidos' });
    if (!verifyPortalToken(patientId, token)) {
      return res.status(403).json({ error: 'Acceso denegado. Token inválido.' });
    }

    const tenant = await prisma.tenant.findUnique({
      where: { slug },
      select: { id: true, timezone: true, appointmentInterval: true },
    });
    if (!tenant) return res.status(404).json({ error: 'Clínica no encontrada' });

    const existing = await prisma.appointment.findFirst({
      where: {
        id: appointmentId,
        patientId,
        tenantId: tenant.id,
        status: { in: ['SCHEDULED', 'CONFIRMED'] },
        startTime: { gte: new Date() },
      },
      select: { startTime: true, endTime: true },
    });
    if (!existing) return res.status(404).json({ error: 'Cita no encontrada o no disponible para reprogramar' });

    const start = new Date(newStartTime);
    if (!Number.isFinite(start.getTime()) || start < new Date(Date.now() + 5 * 60 * 1000)) {
      return res.status(400).json({ error: 'La nueva fecha debe estar al menos 5 minutos en el futuro' });
    }
    const durationMinutes = Math.max(5, Math.round((existing.endTime.getTime() - existing.startTime.getTime()) / 60000));
    const end = new Date(start.getTime() + durationMinutes * 60000);
    const timeZone = tenant.timezone || 'Europe/Madrid';
    const localParts = getZonedDateParts(start, timeZone);
    const localDate = `${localParts.year}-${String(localParts.month).padStart(2, '0')}-${String(localParts.day).padStart(2, '0')}`;
    const bounds = getZonedDayBounds(localDate, timeZone);
    if (!bounds || start < bounds.dayStart || end > bounds.dayEnd) {
      return res.status(400).json({ error: 'La nueva cita debe estar dentro del horario de atención' });
    }
    const interval = tenant.appointmentInterval || 30;
    const localMinute = localParts.hour * 60 + localParts.minute;
    if ((localMinute - DEFAULT_WORK_START * 60) % interval !== 0 || start.getUTCSeconds() !== 0 || start.getUTCMilliseconds() !== 0) {
      return res.status(400).json({ error: 'El horario solicitado no coincide con los intervalos disponibles' });
    }

    let updated = null;
    try {
      updated = await prisma.$transaction(async (tx) => {
        const conflict = await tx.appointment.findFirst({
          where: {
            tenantId: tenant.id,
            id: { not: appointmentId },
            startTime: { lt: end },
            endTime: { gt: start },
            status: { notIn: ['CANCELLED', 'NO_SHOW'] },
          },
          select: { id: true },
        });
        if (conflict) return null;
        return tx.appointment.update({
          where: {
            id_tenantId: { id: appointmentId, tenantId: tenant.id },
            patientId,
            status: { in: ['SCHEDULED', 'CONFIRMED'] },
            startTime: { gte: new Date() },
          },
          data: {
            startTime: start,
            endTime: end,
            reminderSentAt: null,
            reminderClaimedAt: null,
          },
        });
      }, { isolationLevel: 'Serializable' });
    } catch (error) {
      const prismaError = error as { code?: string };
      if (prismaError.code === 'P2034') {
        return res.status(409).json({ error: 'Ese horario acaba de ser ocupado. Elige otro.' });
      }
      if (prismaError.code === 'P2025') return res.status(404).json({ error: 'La cita ya no está disponible para reprogramar' });
      throw error;
    }
    if (!updated) return res.status(409).json({ error: 'Ese horario ya no está disponible' });
    res.json({ id: updated.id, startTime: updated.startTime, endTime: updated.endTime, status: updated.status });
  } catch (error) {
    logger.error({ error }, 'Patient reschedule error');
    res.status(500).json({ error: 'Error al reprogramar cita' });
  }
});
