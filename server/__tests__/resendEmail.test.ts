import { afterEach, describe, expect, it, vi } from 'vitest';
import { isResendConfigured, sendWithResend } from '../services/resendEmail.ts';
import { sendEmail, isEmailReady, isEmailConfigured } from '../services/emailService.ts';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('Resend email delivery', () => {
  it('solo considera configurado un proveedor con todos sus datos', () => {
    for (const key of ['RESEND_API_KEY', 'RESEND_FROM', 'SMTP_HOST', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM']) {
      vi.stubEnv(key, '');
    }
    expect(isEmailConfigured()).toBe(false);
    vi.stubEnv('RESEND_API_KEY', 'test-placeholder');
    expect(isEmailConfigured()).toBe(false);
    vi.stubEnv('RESEND_FROM', 'noreply@example.com');
    expect(isEmailConfigured()).toBe(true);
    vi.stubEnv('RESEND_API_KEY', '');
    vi.stubEnv('SMTP_HOST', 'mail.example.com');
    vi.stubEnv('SMTP_USER', 'test-user');
    vi.stubEnv('SMTP_PASS', 'test-placeholder');
    vi.stubEnv('SMTP_FROM', 'noreply@example.com');
    expect(isEmailConfigured()).toBe(true);
  });

  it('sends a transactional message through HTTPS', async () => {
    vi.stubEnv('RESEND_API_KEY', 'test-placeholder');
    vi.stubEnv('RESEND_FROM', 'Nexora <noreply@example.com>');
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: 'email-1' }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    expect(await isEmailReady()).toBe(true);
    expect(await sendEmail({ to: 'clinic@example.com', subject: 'Bienvenida', text: 'Hola' })).toBe(true);
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.resend.com/emails');
    expect(options.headers['Idempotency-Key']).toBeTruthy();
    expect(JSON.parse(options.body)).toEqual({
      from: 'Nexora <noreply@example.com>', to: 'clinic@example.com', subject: 'Bienvenida', text: 'Hola',
    });
  });

  it('reports provider failures without claiming delivery', async () => {
    vi.stubEnv('RESEND_API_KEY', 'test-placeholder');
    vi.stubEnv('RESEND_FROM', 'noreply@example.com');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 429 })));
    await expect(sendWithResend({ to: 'clinic@example.com', subject: 'Hola', text: 'Hola' })).rejects.toThrow('429');
  });

  it('requires both sender and provider configuration', async () => {
    vi.stubEnv('RESEND_API_KEY', '');
    vi.stubEnv('RESEND_FROM', 'noreply@example.com');
    expect(isResendConfigured()).toBe(false);
    await expect(sendWithResend({ to: 'clinic@example.com', subject: 'Hola', text: 'Hola' })).rejects.toThrow('configurado');
  });
});
