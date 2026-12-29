import prisma from '../db.ts';
import logger from './logger.ts';
import { sendEmail, escapeHtml, verifySmtpConnection } from './emailService.ts';

export async function sendAppointmentReminders(): Promise<number> {
  const smtpReady = await verifySmtpConnection();
  if (!smtpReady) throw new Error('El servicio SMTP no está disponible o no está configurado.');

  const now = new Date();
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const staleClaimBefore = new Date(now.getTime() - 15 * 60 * 1000);

  let appointments = [] as any[];
  try {
    appointments = await prisma.appointment.findMany({
      where: {
        startTime: { gte: now, lte: tomorrow },
        status: { in: ['SCHEDULED', 'CONFIRMED'] },
        reminderSentAt: null,
        patient: { email: { not: null } },
      },
      include: {
        patient: { select: { fullName: true, email: true } },
        tenant: { select: { name: true, timezone: true } },
      },
    });
  } catch (error) {
    logger.error({ error }, 'Failed to fetch appointments for reminders');
    return 0;
  }

  let sent = 0;
  for (const appointment of appointments) {
    const claim = await prisma.appointment.updateMany({
      where: {
        id: appointment.id,
        status: { in: ['SCHEDULED', 'CONFIRMED'] },
        startTime: appointment.startTime,
        reminderSentAt: null,
        OR: [
          { reminderClaimedAt: null },
          { reminderClaimedAt: { lt: staleClaimBefore } },
        ],
      },
      data: { reminderClaimedAt: now },
    });
    if (claim.count !== 1) continue;

    try {
      const timeZone = appointment.tenant.timezone || 'Europe/Madrid';
      const dateText = appointment.startTime.toLocaleDateString('es-ES', {
        weekday: 'long', day: 'numeric', month: 'long', timeZone,
      });
      const timeText = appointment.startTime.toLocaleTimeString('es-ES', {
        hour: '2-digit', minute: '2-digit', timeZone,
      });
      const ok = await sendEmail({
        to: appointment.patient.email,
        subject: `Recordatorio de cita — ${appointment.tenant.name}`,
        text: `Hola ${appointment.patient.fullName},\n\nTe recordamos tu cita en ${appointment.tenant.name} el ${dateText} a las ${timeText}.\n\nSi necesitas cambiarla o cancelarla, contacta directamente con la clínica.\n\n— ${appointment.tenant.name}`,
        html: `<p>Hola <strong>${escapeHtml(appointment.patient.fullName)}</strong>,</p><p>Te recordamos tu cita en <strong>${escapeHtml(appointment.tenant.name)}</strong> el <strong>${dateText}</strong> a las <strong>${timeText}</strong>.</p><p>Si necesitas cambiarla o cancelarla, contacta directamente con la clínica.</p><p>— ${escapeHtml(appointment.tenant.name)}</p>`,
      });

      if (ok) {
        await prisma.appointment.updateMany({
          where: { id: appointment.id, status: { in: ['SCHEDULED', 'CONFIRMED'] }, startTime: appointment.startTime, reminderClaimedAt: now, reminderSentAt: null },
          data: { reminderSentAt: new Date(), reminderClaimedAt: null },
        });
        sent++;
      } else {
        await prisma.appointment.updateMany({
          where: { id: appointment.id, reminderClaimedAt: now, reminderSentAt: null },
          data: { reminderClaimedAt: null },
        });
      }
    } catch (error) {
      logger.error({ error, appointmentId: appointment.id }, 'Failed to send appointment reminder');
      await prisma.appointment.updateMany({
        where: { id: appointment.id, reminderClaimedAt: now, reminderSentAt: null },
        data: { reminderClaimedAt: null },
      }).catch((releaseError: unknown) => logger.error({ error: releaseError, appointmentId: appointment.id }, 'Failed to release reminder claim'));
    }
  }

  return sent;
}
