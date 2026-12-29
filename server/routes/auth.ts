import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import rateLimit from 'express-rate-limit';
import prisma from '../db.ts';
import { requireAuth, requireRefreshAuth, generateTokens, generateCsrfToken, setRefreshTokenCookie, clearRefreshTokenCookie, setAccessTokenCookie, clearAccessTokenCookie, csrfProtection } from '../middlewares/auth.ts';
import { sendEmail, escapeHtml, verifySmtpConnection } from '../services/emailService.ts';
import logger from '../services/logger.ts';
import { logAudit } from '../services/audit.ts';
import { OAuth2Client } from 'google-auth-library';
import { getAppUrl } from '../utils/appUrl.ts';
import {
  validate,
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  demoRegisterSchema,
  createTenantSchema,
} from '../validation.ts';

export const authRouter = Router();

const GOOGLE_CLIENT_ID = process.env.VITE_GOOGLE_CLIENT_ID;
const googleClient = GOOGLE_CLIENT_ID ? new OAuth2Client(GOOGLE_CLIENT_ID) : null;
const APP_URL = getAppUrl() || '';

const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;

const authMutationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.' },
});

const registrationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Se ha alcanzado el límite de registros desde esta conexión.' },
});

const passwordResetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiadas solicitudes de recuperación. Inténtalo más tarde.' },
});

const csrfLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiadas solicitudes. Inténtalo de nuevo en 15 minutos.' },
});

authRouter.get('/csrf', csrfLimiter, (_req, res) => {
  const token = generateCsrfToken();
  // Remove the previous path-scoped cookie before issuing a root-scoped token
  // so browser clients can read it and attach the matching request header.
  res.clearCookie('nexora_csrf', { path: '/api/auth' });
  res.cookie('nexora_csrf', token, {
    path: '/',
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 3600000,
  });
  res.json({ csrfToken: token });
});

function sanitize(str: string): string {
  return str.trim();
}

function safeUser(user: { id: string; email: string; name: string; isSuperAdmin: boolean }) {
  return { id: user.id, email: user.email, name: user.name, isSuperAdmin: user.isSuperAdmin };
}

authRouter.post('/register', registrationLimiter, validate(registerSchema), async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (process.env.REGISTRATION_ENABLED !== 'true') return res.status(503).json({ error: 'El registro de nuevas cuentas está desactivado hasta completar la configuración legal y de privacidad.' });
    if (!APP_URL) return res.status(503).json({ error: 'El servicio de correo no está configurado correctamente. Inténtalo más tarde.' });
    const cleanEmail = sanitize(email).toLowerCase();

    const existingUser = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (existingUser) return res.status(409).json({ error: 'Este email ya está registrado' });

    const passwordHash = await bcrypt.hash(password, 12);
    const verificationToken = crypto.randomUUID();

    const user = await prisma.user.create({
      data: {
        email: cleanEmail,
        name: sanitize(name),
        passwordHash,
        isActive: true,
        emailVerificationToken: verificationToken,
      },
    });

    const verifyUrl = `${APP_URL}/verify-email?token=${verificationToken}`;

    const verificationEmailSent = await sendEmail({
      to: user.email,
      subject: 'Confirma tu email — Nexora',
      text: `Hola ${user.name},\\n\\nGracias por registrarte en Nexora. Confirma tu email haciendo clic en el siguiente enlace:\\n\\n${verifyUrl}\\n\\n— Nexora`,
      html: `<p>Hola <strong>${escapeHtml(user.name)}</strong>,</p><p>Gracias por registrarte en <strong>Nexora</strong>.</p><p><a href="${verifyUrl}" style="display:inline-block;padding:12px 24px;background:#008477;color:#fff;text-decoration:none;border-radius:6px;font-weight:bold">Confirmar email</a></p><p>— Nexora</p>`,
    }).catch((error) => {
      logger.error({ error }, 'Failed to send verification email');
      return false;
    });
    if (!verificationEmailSent) {
      await prisma.user.delete({ where: { id: user.id } });
      return res.status(503).json({ error: 'No se pudo enviar el correo de verificación. Comprueba el servicio de correo e inténtalo de nuevo.' });
    }

    const tokens = await generateTokens({ id: user.id, isSuperAdmin: user.isSuperAdmin });
    setRefreshTokenCookie(res, tokens.refreshToken);
    setAccessTokenCookie(res, tokens.accessToken);

    logAudit({ tenantId: '', userId: user.id, action: 'user.register', entity: 'user', entityId: user.id });

    res.status(201).json({
      accessToken: tokens.accessToken,
      user: safeUser(user),
      emailVerificationSent: verificationEmailSent,
    });
  } catch (error) {
    logger.error({ error }, 'Registration error');
    res.status(500).json({ error: 'Error al registrar usuario' });
  }
});

authRouter.post('/login', authMutationLimiter, validate(loginSchema), async (req, res) => {
  try {
    const { email, password } = req.body;
    const cleanEmail = sanitize(email).toLowerCase();

    const user = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (!user || !user.isActive || !user.passwordHash) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      return res.status(423).json({ error: 'Cuenta bloqueada temporalmente por muchos intentos. Intenta de nuevo en 15 minutos.' });
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      const newAttempts = (user.loginAttempts || 0) + 1;
      const updateData: Record<string, unknown> = { loginAttempts: newAttempts };
      if (newAttempts >= MAX_LOGIN_ATTEMPTS) {
        updateData.lockedUntil = new Date(Date.now() + LOCKOUT_DURATION_MS);
        updateData.loginAttempts = 0;
      }
      await prisma.user.update({ where: { id: user.id }, data: updateData });
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date(), loginAttempts: 0, lockedUntil: null },
    });

    const tokens = await generateTokens({ id: user.id, isSuperAdmin: user.isSuperAdmin });
    setRefreshTokenCookie(res, tokens.refreshToken);
    setAccessTokenCookie(res, tokens.accessToken);

    logAudit({ tenantId: '', userId: user.id, action: 'user.login', entity: 'user', entityId: user.id, ip: req.ip });

    res.json({
      accessToken: tokens.accessToken,
      user: safeUser(user),
    });
  } catch (error) {
    logger.error({ error }, 'Login error');
    res.status(500).json({ error: 'Error al iniciar sesión' });
  }
});

authRouter.post('/refresh', csrfProtection, requireRefreshAuth, async (req, res) => {
  try {
    const tokens = await generateTokens({ id: req.user!.id, isSuperAdmin: req.user!.isSuperAdmin });
    setRefreshTokenCookie(res, tokens.refreshToken);
    setAccessTokenCookie(res, tokens.accessToken);
    res.json({ accessToken: tokens.accessToken });
  } catch (error) {
    logger.error({ error }, 'Token refresh error');
    res.status(500).json({ error: 'Error al renovar token' });
  }
});

authRouter.post('/logout', requireAuth, csrfProtection, (req, res) => {
  logAudit({ tenantId: '', userId: req.user?.id, action: 'user.logout', entity: 'user', entityId: req.user?.id });
  clearRefreshTokenCookie(res);
  clearAccessTokenCookie(res);
  res.clearCookie('nexora_csrf', { path: '/' });
  res.json({ success: true });
});

authRouter.get('/verify-email', authMutationLimiter, async (req, res) => {
  try {
    const token = req.query.token as string;
    if (!token) return res.status(400).json({ error: 'Token de verificación requerido' });

    const user = await prisma.user.findFirst({
      where: { emailVerificationToken: token },
    });
    if (!user) return res.status(400).json({ error: 'Token de verificación inválido' });

    await prisma.user.update({
      where: { id: user.id },
      data: { emailVerifiedAt: new Date(), emailVerificationToken: null, isActive: true },
    });

    res.json({ success: true, message: 'Email verificado correctamente' });
  } catch (error) {
    logger.error({ error }, 'Email verification error');
    res.status(500).json({ error: 'Error al verificar email' });
  }
});

authRouter.post('/google', authMutationLimiter, async (req, res) => {
  try {
    const { credential } = req.body;
    if (!credential) return res.status(400).json({ error: 'Credencial de Google requerida' });
    if (!googleClient) return res.status(503).json({ error: 'Inicio de sesión con Google no disponible' });

    try {
      const ticket = await googleClient.verifyIdToken({ idToken: credential });
      const payload = ticket.getPayload();
      if (!payload || !payload.email) return res.status(400).json({ error: 'Token de Google inválido' });

      const cleanEmail = payload.email.toLowerCase();
      let user = await prisma.user.findUnique({ where: { email: cleanEmail } });
      let tenant = null;

      if (!user) {
        if (process.env.REGISTRATION_ENABLED !== 'true') {
          return res.status(503).json({ error: 'El registro de nuevas cuentas está desactivado hasta completar la configuración legal y de privacidad.' });
        }
        user = await prisma.user.create({
          data: {
            email: cleanEmail,
            name: payload.name || 'Usuario Google',
            googleId: payload.sub,
            isActive: true,
            emailVerifiedAt: new Date(),
          },
        });

        const slug = 'clinica-' + crypto.randomUUID().split('-')[0];
        tenant = await prisma.tenant.create({
          data: {
            name: payload.name ? `Clínica de ${payload.name}` : 'Mi Clínica',
            slug,
            specialty: 'Fisioterapia',
            trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
            subscriptionStatus: 'trialing',
            subscriptionPlan: 'STARTER',
          },
        });

        await prisma.tenantUser.create({
          data: { userId: user.id, tenantId: tenant.id, role: 'OWNER' },
        });
      } else {
        if (!user.googleId) {
          user = await prisma.user.update({
            where: { id: user.id },
            data: { googleId: payload.sub, emailVerifiedAt: user.emailVerifiedAt || new Date() },
          });
        }
      }

      if (!user.isActive) {
        return res.status(403).json({ error: 'Cuenta desactivada' });
      }

      const tokens = await generateTokens({ id: user.id, isSuperAdmin: user.isSuperAdmin });
      setRefreshTokenCookie(res, tokens.refreshToken);
      setAccessTokenCookie(res, tokens.accessToken);

      res.json({
        accessToken: tokens.accessToken,
        user: safeUser(user),
        ...(tenant ? { tenant: { id: tenant.id, name: tenant.name, slug: tenant.slug, specialty: tenant.specialty } } : {}),
      });
    } catch (googleError) {
      logger.warn({ error: googleError }, 'Google OAuth verification failed');
      return res.status(401).json({ error: 'Verificación de Google fallida' });
    }
  } catch (error) {
    logger.error({ error }, 'Google auth error');
    res.status(500).json({ error: 'Error al autenticar con Google' });
  }
});

authRouter.get('/me', requireAuth, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: { id: true, email: true, name: true, isSuperAdmin: true, isActive: true, createdAt: true },
    });
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
    res.json(user);
  } catch (error) {
    logger.error({ error }, 'Get me error');
    res.status(500).json({ error: 'Error al obtener usuario' });
  }
});

authRouter.post('/forgot-password', passwordResetLimiter, validate(forgotPasswordSchema), async (req, res) => {
  try {
    const { email } = req.body;
    if (!APP_URL) return res.status(503).json({ error: 'El servicio de recuperación no está configurado correctamente. Inténtalo más tarde.' });
    if (!await verifySmtpConnection()) return res.status(503).json({ error: 'El servicio de correo no está disponible. Inténtalo más tarde.' });
    const user = await prisma.user.findUnique({ where: { email: sanitize(email).toLowerCase() } });

    if (!user) {
      return res.json({ success: true });
    }

    const resetToken = crypto.randomUUID();
    const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await prisma.user.update({
      where: { id: user.id },
      data: { resetToken: hashedToken, resetTokenExpiresAt: expiresAt },
    });

    const resetUrl = `${APP_URL}/reset-password?token=${resetToken}`;

    const emailSent = await sendEmail({
      to: email,
      subject: 'Restablece tu contraseña - Nexora',
      text: `Hola ${user.name},\\n\\nRecibimos una solicitud para restablecer tu contraseña.\\n\\nHaz clic en el siguiente enlace para restablecerla:\\n${resetUrl}\\n\\nEste enlace expira en 1 hora.\\n\\nSi no solicitaste esto, ignora este mensaje.\\n\\n— Nexora`,
      html: `<p>Hola <strong>${escapeHtml(user.name)}</strong>,</p><p>Recibimos una solicitud para restablecer tu contraseña.</p><p><a href="${resetUrl}" style="display:inline-block;padding:12px 24px;background:#008477;color:#fff;text-decoration:none;border-radius:6px;font-weight:bold">Restablecer contraseña</a></p><p>Este enlace expira en 1 hora.</p><p>Si no solicitaste esto, ignora este mensaje.</p><p>— Nexora</p>`,
    });
    if (!emailSent) {
      await prisma.user.update({ where: { id: user.id }, data: { resetToken: null, resetTokenExpiresAt: null } });
      logger.error({ userId: user.id }, 'Password reset email delivery failed');
      return res.json({ success: true });
    }

    res.json({ success: true });
  } catch (error) {
    logger.error({ error }, 'Forgot password error');
    res.status(500).json({ error: 'Error al procesar solicitud' });
  }
});

authRouter.post('/reset-password', passwordResetLimiter, validate(resetPasswordSchema), async (req, res) => {
  try {
    const { token, password } = req.body;
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await prisma.user.findFirst({
      where: {
        resetToken: hashedToken,
        resetTokenExpiresAt: { gt: new Date() },
      },
    });
    if (!user) return res.status(400).json({ error: 'Token inválido o expirado' });

    const passwordHash = await bcrypt.hash(password, 12);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        resetToken: null,
        resetTokenExpiresAt: null,
      },
    });

    res.json({ success: true });
  } catch (error) {
    logger.error({ error }, 'Reset password error');
    res.status(500).json({ error: 'Error al restablecer contraseña' });
  }
});

authRouter.get('/tenants', requireAuth, async (req, res) => {
  try {
    const user = req.user!;
    if (user.isSuperAdmin) {
      const allTenants = await prisma.tenant.findMany({
        orderBy: { createdAt: 'desc' },
        select: { id: true, name: true, slug: true, specialty: true, subscriptionStatus: true, subscriptionPlan: true, createdAt: true },
      });
      res.json(allTenants);
    } else {
      const memberships = await prisma.tenantUser.findMany({
        where: { userId: user.id },
        include: {
          tenant: {
            select: { id: true, name: true, slug: true, specialty: true, subscriptionStatus: true, subscriptionPlan: true, createdAt: true },
          },
        },
      });
      res.json(memberships.map(m => m.tenant));
    }
  } catch (error) {
    logger.error({ error }, 'Get tenants error');
    res.status(500).json({ error: 'Error al obtener clínicas' });
  }
});

authRouter.post('/demo-register', registrationLimiter, validate(demoRegisterSchema), async (req, res) => {
  try {
    const { name, email, phone, clinicType, clinicName, password } = req.body;
    if (process.env.REGISTRATION_ENABLED !== 'true') return res.status(503).json({ error: 'El registro de nuevas cuentas está desactivado hasta completar la configuración legal y de privacidad.' });
    if (!APP_URL) return res.status(503).json({ error: 'El servicio de correo no está configurado correctamente. Inténtalo más tarde.' });
    const cleanEmail = sanitize(email).toLowerCase();

    const existingUser = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (existingUser) return res.status(409).json({ error: 'El email ya está registrado' });

    const passwordHash = await bcrypt.hash(password, 12);

    const verificationToken = crypto.randomUUID();

    const user = await prisma.user.create({
      data: { email: cleanEmail, name: sanitize(name), passwordHash, isActive: true, emailVerificationToken: verificationToken },
    });

    const verifyUrl = `${APP_URL}/verify-email?token=${verificationToken}`;
    const verificationEmailSent = await sendEmail({
      to: user.email,
      subject: 'Confirma tu email y activa tu clínica — Nexora',
      text: `Hola ${user.name},\n\nTu clínica "${clinicName}" se ha preparado en Nexora. Para activar tu cuenta, confirma tu correo electrónico aquí:\n\n${verifyUrl}\n\n— Nexora`,
      html: `<p>Hola <strong>${escapeHtml(user.name)}</strong>,</p><p>Tu clínica <strong>${escapeHtml(clinicName)}</strong> se ha preparado en Nexora.</p><p>Para activar tu cuenta, confirma tu correo electrónico:</p><p><a href="${verifyUrl}" style="display:inline-block;padding:12px 24px;background:#008477;color:#fff;text-decoration:none;border-radius:6px;font-weight:bold">Confirmar email</a></p><p>— Nexora</p>`,
    }).catch((error) => {
      logger.error({ error }, 'Failed to send demo verification email');
      return false;
    });
    if (!verificationEmailSent) {
      await prisma.user.delete({ where: { id: user.id } });
      return res.status(503).json({ error: 'No se pudo enviar el correo de verificación. Comprueba el servicio de correo e inténtalo de nuevo.' });
    }

    const slug = clinicName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + crypto.randomUUID();

    const tenant = await prisma.$transaction(async (tx) => {
      const createdTenant = await tx.tenant.create({
        data: {
          name: sanitize(clinicName),
          slug,
          specialty: clinicType || 'Fisioterapia',
          contactPhone: phone || '',
          trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
          subscriptionStatus: 'trialing',
          subscriptionPlan: 'STARTER',
        },
      });

      await tx.tenantUser.create({
        data: { userId: user.id, tenantId: createdTenant.id, role: 'OWNER' },
      });
      return createdTenant;
    });

    const tokens = await generateTokens({ id: user.id, isSuperAdmin: user.isSuperAdmin });
    setRefreshTokenCookie(res, tokens.refreshToken);
    setAccessTokenCookie(res, tokens.accessToken);

    res.status(201).json({
      accessToken: tokens.accessToken,
      user: safeUser(user),
      emailVerificationSent: verificationEmailSent,
      tenant: { id: tenant.id, name: tenant.name, slug: tenant.slug, specialty: tenant.specialty },
    });
  } catch (error) {
    logger.error({ error }, 'Demo registration error');
    res.status(500).json({ error: 'Error al crear la cuenta demo' });
  }
});

authRouter.post('/tenants', requireAuth, validate(createTenantSchema), async (req, res) => {
  try {
    if (process.env.REGISTRATION_ENABLED !== 'true') return res.status(503).json({ error: 'La creación de nuevas clínicas está desactivada hasta completar la configuración legal y de privacidad.' });
    const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { emailVerifiedAt: true } });
    if (!user?.emailVerifiedAt) {
      return res.status(403).json({ error: 'Debes verificar tu email antes de crear una clínica. Revisa tu bandeja de entrada.' });
    }

    const { name, specialty } = req.body;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + crypto.randomUUID();

    const tenant = await prisma.tenant.create({
      data: {
        name: sanitize(name),
        slug,
        specialty: specialty || 'Fisioterapia',
        trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      },
    });

    await prisma.tenantUser.create({
      data: {
        userId: req.user!.id,
        tenantId: tenant.id,
        role: 'OWNER',
      },
    });

    res.status(201).json({
      id: tenant.id,
      name: tenant.name,
      slug: tenant.slug,
      specialty: tenant.specialty,
      subscriptionPlan: tenant.subscriptionPlan,
      subscriptionStatus: tenant.subscriptionStatus,
      trialEndsAt: tenant.trialEndsAt,
    });
  } catch (error) {
    logger.error({ error }, 'Create tenant error');
    res.status(500).json({ error: 'Error al crear clínica' });
  }
});
