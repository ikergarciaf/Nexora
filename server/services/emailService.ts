import nodemailer from 'nodemailer';
import logger from './logger.ts';

let transporter: nodemailer.Transporter | null = null;
let smtpVerified = false;

interface EmailJob {
  to: string;
  subject: string;
  text: string;
  html?: string;
  resolve: (ok: boolean) => void;
}

const emailQueue: EmailJob[] = [];
let processingQueue = false;

async function processQueue(): Promise<void> {
  if (processingQueue) return;
  processingQueue = true;
  const from = process.env.SMTP_FROM || 'noreply@nexora.com';
  const t = await getTransporter();

  while (emailQueue.length > 0) {
    const job = emailQueue.shift()!;
    if (!t) {
      logger.warn({ to: job.to, subject: job.subject }, 'Email queued but SMTP not configured');
      job.resolve(false);
      continue;
    }
    try {
      await t.sendMail({ from, to: job.to, subject: job.subject, text: job.text, html: job.html });
      logger.info({ to: job.to, subject: job.subject }, 'Email sent from queue');
      job.resolve(true);
    } catch (err) {
      logger.error({ error: err, to: job.to }, 'Email from queue failed');
      job.resolve(false);
    }
  }
  processingQueue = false;
}

async function getTransporter(): Promise<nodemailer.Transporter | null> {
  if (transporter && smtpVerified) return transporter;

  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT || '587', 10);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    logger.warn('SMTP not configured. Emails will be logged to console only.');
    return null;
  }

  transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  try {
    await transporter.verify();
    smtpVerified = true;
    logger.info({ host }, 'SMTP connection verified successfully');
  } catch (err) {
    logger.error({ error: err, host }, 'SMTP connection verification failed');
    transporter = null;
    return null;
  }

  return transporter;
}

export async function verifySmtpConnection(): Promise<boolean> {
  const t = await getTransporter();
  return t !== null;
}

export function sendEmail(options: {
  to: string;
  subject: string;
  text: string;
  html?: string;
}): Promise<boolean> {
  return new Promise((resolve) => {
    emailQueue.push({ ...options, resolve });
    processQueue();
  });
}
