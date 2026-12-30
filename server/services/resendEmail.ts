import { randomUUID } from 'node:crypto';

type Message = {
  to: string;
  subject: string;
  text: string;
  html?: string;
};

export function isResendConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.RESEND_FROM);
}

export async function sendWithResend(message: Message, idempotencyKey: string = randomUUID()): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM;
  if (!apiKey || !from) throw new Error('Resend no está configurado.');

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify({ from, ...message }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`Resend devolvió HTTP ${response.status}.`);
  const result = await response.json() as { id?: string };
  if (!result.id) throw new Error('Resend no confirmó la aceptación del mensaje.');
}
