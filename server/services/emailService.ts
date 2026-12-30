import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import logger from './logger.ts';
import { isResendConfigured, sendWithResend } from './resendEmail.ts';
import { randomUUID } from 'node:crypto';

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

let transporter: Transporter | null = null;
let smtpVerified = false;

export function isEmailConfigured(): boolean {
  return isResendConfigured() || Boolean(
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS && process.env.SMTP_FROM,
  );
}

interface EmailJob {
  to: string;
  subject: string;
  text: string;
  html?: string;
  resolve: (ok: boolean) => void;
}

const emailQueue: EmailJob[] = [];
let processingQueue = false;
const configuredQueueSize = Number.parseInt(process.env.EMAIL_QUEUE_MAX || '100', 10);
const MAX_QUEUE_SIZE = Number.isSafeInteger(configuredQueueSize) && configuredQueueSize > 0 ? Math.min(configuredQueueSize, 1000) : 100;
const SEND_RETRY_ATTEMPTS = 3;

async function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

async function processQueue(): Promise<void> {
  if (processingQueue) return;
  processingQueue = true;

  try {
    const useResend = isResendConfigured();
    const from = process.env.SMTP_FROM || '';
    let t: Transporter | null = null;
    if (!useResend) {
      try {
        t = await getTransporter();
      } catch (error) {
        logger.error({ error }, 'Unable to initialize SMTP transport');
      }
    }

    while (emailQueue.length > 0) {
      const job = emailQueue.shift()!;
      if (!useResend && !t) {
        logger.warn('Email skipped because no email provider is configured');
        job.resolve(false);
        continue;
      }

      let sent = false;
      let lastErr: unknown = null;
      const idempotencyKey = randomUUID();
      for (let attempt = 1; attempt <= SEND_RETRY_ATTEMPTS; attempt++) {
        try {
          if (useResend) {
            await sendWithResend({ to: job.to, subject: job.subject, text: job.text, html: job.html }, idempotencyKey);
          } else {
            await t!.sendMail({ from, to: job.to, subject: job.subject, text: job.text, html: job.html });
          }
          logger.info({ to: job.to, subject: job.subject }, 'Email sent from queue');
          sent = true;
          break;
        } catch (err) {
          lastErr = err;
          logger.warn({ to: job.to, attempt }, 'Email send attempt failed, retrying');
          if (attempt < SEND_RETRY_ATTEMPTS) {
            await sleep(500 * Math.pow(2, attempt - 1));
          }
        }
      }

      if (!sent) {
        logger.error({ error: lastErr, to: job.to }, 'Email from queue failed after retries');
      }
      job.resolve(sent);
    }
  } finally {
    processingQueue = false;
  }
}

async function getTransporter(): Promise<Transporter | null> {
  if (transporter && smtpVerified) return transporter;

  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT || '587', 10);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  const from = process.env.SMTP_FROM;
  if (!host || !user || !pass || !from) {
    logger.warn('SMTP_HOST, SMTP_USER, SMTP_PASS and SMTP_FROM must be configured. Emails will not be sent.');
    return null;
  }

  transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
    tls: { rejectUnauthorized: process.env.SMTP_TLS_REJECT !== 'false' },
  });

  try {
    await transporter.verify();
    smtpVerified = true;
    logger.info({ host }, 'SMTP connection verified successfully');
  } catch (err) {
    logger.error({ error: err, host }, 'SMTP connection verification failed - will retry later');
    smtpVerified = false;
    // keep transporter so future attempts may reuse config
  }

  return transporter;
}

export async function verifySmtpConnection(): Promise<boolean> {
  const t = await getTransporter();
  return t !== null && smtpVerified;
}

export async function isEmailReady(): Promise<boolean> {
  if (isResendConfigured()) return true;
  return verifySmtpConnection();
}

export function sendEmail(options: {
  to: string;
  subject: string;
  text: string;
  html?: string;
}): Promise<boolean> {
  return new Promise((resolve) => {
    // enforce queue size
    if (emailQueue.length >= MAX_QUEUE_SIZE) {
      // drop oldest
      const dropped = emailQueue.shift();
      dropped?.resolve(false);
      logger.warn({ queueSize: emailQueue.length }, 'Email queue full, dropping oldest job');
    }
    emailQueue.push({ ...options, resolve });
    processQueue();
  });
}
