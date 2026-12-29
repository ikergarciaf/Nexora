import prisma from '../server/db.ts';
import { sendAppointmentReminders } from '../server/services/notificationWorker.ts';

async function main(): Promise<void> {
  const sent = await sendAppointmentReminders();
  process.stdout.write(`Appointment email reminders sent: ${sent}\\n`);
}

main()
  .catch((error: unknown) => {
    process.stderr.write(`Appointment reminder job failed: ${error instanceof Error ? error.message : String(error)}\\n`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
