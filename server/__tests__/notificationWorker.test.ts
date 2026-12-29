import { beforeEach, describe, expect, it, vi } from 'vitest';

const { findMany, updateMany, sendEmail, verifySmtpConnection } = vi.hoisted(() => ({
  findMany: vi.fn(),
  updateMany: vi.fn(),
  sendEmail: vi.fn(),
  verifySmtpConnection: vi.fn(),
}));

vi.mock('../db.ts', () => ({
  default: {
    appointment: { findMany, updateMany },
  },
}));

vi.mock('../services/logger.ts', () => ({
  default: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

vi.mock('../services/emailService.ts', () => ({
  sendEmail,
  verifySmtpConnection,
  escapeHtml: (value: string) => value,
}));

describe('appointment reminder worker', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    findMany.mockResolvedValue([{
      id: 'appointment-1',
      startTime: new Date('2027-01-15T10:00:00.000Z'),
      patient: { fullName: 'Paciente Demo', email: 'patient@example.com' },
      tenant: { name: 'Clínica Demo', timezone: 'Europe/Madrid' },
    }]);
    updateMany.mockResolvedValue({ count: 1 });
    sendEmail.mockResolvedValue(true);
    verifySmtpConnection.mockResolvedValue(true);
  });

  it('does not process appointments when SMTP is unavailable', async () => {
    verifySmtpConnection.mockResolvedValue(false);
    const { sendAppointmentReminders } = await import('../services/notificationWorker.ts');

    await expect(sendAppointmentReminders()).rejects.toThrow('SMTP');
    expect(findMany).not.toHaveBeenCalled();
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it('claims and marks an appointment reminder as sent', async () => {
    const { sendAppointmentReminders } = await import('../services/notificationWorker.ts');
    const sent = await sendAppointmentReminders();

    expect(sent).toBe(1);
    expect(updateMany).toHaveBeenCalledTimes(2);
    expect(updateMany.mock.calls[0][0].where.OR).toHaveLength(2);
    expect(updateMany.mock.calls[1][0].data.reminderSentAt).toBeInstanceOf(Date);
    expect(sendEmail).toHaveBeenCalledWith(expect.objectContaining({
      to: 'patient@example.com',
      subject: expect.stringContaining('Clínica Demo'),
    }));
  });

  it('also includes confirmed appointments in reminder processing', async () => {
    const { sendAppointmentReminders } = await import('../services/notificationWorker.ts');

    expect(await sendAppointmentReminders()).toBe(1);
    expect(findMany.mock.calls[0][0].where.status).toEqual({ in: ['SCHEDULED', 'CONFIRMED'] });
    expect(updateMany.mock.calls[0][0].where.status).toEqual({ in: ['SCHEDULED', 'CONFIRMED'] });
  });

  it('does not send if another worker already claimed the reminder', async () => {
    updateMany.mockResolvedValueOnce({ count: 0 });
    const { sendAppointmentReminders } = await import('../services/notificationWorker.ts');

    expect(await sendAppointmentReminders()).toBe(0);
    expect(sendEmail).not.toHaveBeenCalled();
    expect(updateMany).toHaveBeenCalledTimes(1);
  });

  it('releases the claim when email delivery fails', async () => {
    sendEmail.mockResolvedValue(false);
    const { sendAppointmentReminders } = await import('../services/notificationWorker.ts');

    expect(await sendAppointmentReminders()).toBe(0);
    expect(updateMany).toHaveBeenCalledTimes(2);
    expect(updateMany.mock.calls[1][0].data).toEqual({ reminderClaimedAt: null });
  });
});
