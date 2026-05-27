import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import prisma from '../db.ts';

function getJwtSecret(): string {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET environment variable is required');
  return process.env.JWT_SECRET;
}

const ACCESS_TOKEN_EXPIRY = '15m';
const REFRESH_TOKEN_EXPIRY = '7d';
const CSRF_TOKEN_BYTES = 32;
const CSRF_COOKIE = 'nexora_csrf';
const REFRESH_COOKIE = 'nexora_refresh';

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        tenantId: string | null;
        role: string;
        isSuperAdmin: boolean;
        subscriptionStatus?: string | null;
        subscriptionPlan?: string | null;
        trialEndsAt?: string | null;
      };
    }
  }
}

export async function generateTokens(payload: { id: string; isSuperAdmin: boolean }) {
  const user = await prisma.user.findUnique({
    where: { id: payload.id },
    select: { refreshTokenVersion: true },
  });
  const tokenVersion = user?.refreshTokenVersion ?? 0;
  const accessToken = jwt.sign(payload, getJwtSecret(), { expiresIn: ACCESS_TOKEN_EXPIRY });
    const refreshToken = jwt.sign(
    { id: payload.id, type: 'refresh', tokenVersion },
    getJwtSecret(),
    { expiresIn: REFRESH_TOKEN_EXPIRY },
  );
  return { accessToken, refreshToken };
}

export function generateCsrfToken(): string {
  return crypto.randomBytes(CSRF_TOKEN_BYTES).toString('hex');
}

export function setRefreshTokenCookie(res: Response, refreshToken: string): void {
  res.cookie(REFRESH_COOKIE, refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/api/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function setAccessTokenCookie(res: Response, accessToken: string): void {
  res.cookie('nexora_access', accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: 15 * 60 * 1000, // 15 minutes
  });
}

export function clearAccessTokenCookie(res: Response): void {
  res.clearCookie('nexora_access', { path: '/' });
}

export function clearRefreshTokenCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/api/auth',
  });
}

export const csrfProtection = (req: Request, res: Response, next: NextFunction): void => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    next();
    return;
  }
  const cookieToken = req.cookies?.[CSRF_COOKIE];
  const headerToken = req.headers['x-csrf-token'] as string;
  if (!cookieToken || !headerToken || cookieToken.length !== headerToken.length) {
    res.status(403).json({ error: 'CSRF token inválido' });
    return;
  }
  try {
    const a = Buffer.from(cookieToken, 'utf8');
    const b = Buffer.from(headerToken, 'utf8');
    if (!crypto.timingSafeEqual(a, b)) {
      res.status(403).json({ error: 'CSRF token inválido' });
      return;
    }
  } catch {
    res.status(403).json({ error: 'CSRF token inválido' });
    return;
  }
  next();
};

export const requireAuth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    let token: string | undefined;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } else if (req.cookies && req.cookies['nexora_access']) {
      token = req.cookies['nexora_access'];
    }

    if (!token) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const decoded = jwt.verify(token, getJwtSecret()) as { id: string; isSuperAdmin: boolean };

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { isActive: true },
    });

    if (!user || !user.isActive) {
      res.status(401).json({ error: 'Usuario desactivado o no encontrado' });
      return;
    }

    const requestedTenantId = req.headers['x-tenant-id'] as string;

    let tenantId: string | null = null;
    let role = 'USER';
    let subscriptionStatus: string | null = null;
    let subscriptionPlan: string | null = null;
    let trialEndsAt: string | null = null;

    if (requestedTenantId) {
      if (decoded.isSuperAdmin) {
        tenantId = requestedTenantId;
        role = 'SUPERADMIN';
      } else {
        const [membership, tenant] = await Promise.all([
          prisma.tenantUser.findUnique({
            where: {
              userId_tenantId: {
                userId: decoded.id,
                tenantId: requestedTenantId,
              },
            },
          }),
          prisma.tenant.findUnique({
            where: { id: requestedTenantId },
            select: { subscriptionStatus: true, subscriptionPlan: true, trialEndsAt: true },
          }),
        ]);

        if (!membership) {
          res.status(403).json({ error: 'Access denied for this tenant' });
          return;
        }
        tenantId = membership.tenantId;
        role = membership.role;
        subscriptionStatus = tenant?.subscriptionStatus ?? null;
        subscriptionPlan = tenant?.subscriptionPlan ?? null;
        trialEndsAt = tenant?.trialEndsAt?.toISOString() ?? null;
      }
    }

    req.user = {
      id: decoded.id,
      tenantId,
      role,
      isSuperAdmin: decoded.isSuperAdmin,
      subscriptionStatus,
      subscriptionPlan,
      trialEndsAt,
    };

    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({ error: 'Token expired', code: 'TOKEN_EXPIRED' });
      return;
    }
    res.status(401).json({ error: 'Invalid or expired token' });
  }
};

export const requireRefreshAuth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const refreshToken = req.cookies?.[REFRESH_COOKIE];
    if (!refreshToken) {
      res.status(401).json({ error: 'Refresh token required' });
      return;
    }

    const decoded = jwt.verify(refreshToken, getJwtSecret()) as { id: string; type: string; tokenVersion?: number };
    if (decoded.type !== 'refresh') {
      res.status(401).json({ error: 'Invalid token type' });
      return;
    }

    const user = await prisma.user.findUnique({ where: { id: decoded.id } });
    if (!user || !user.isActive) {
      res.status(401).json({ error: 'User not found or inactive' });
      return;
    }

    // Token rotation / reuse detection
    if (decoded.tokenVersion === undefined || decoded.tokenVersion !== user.refreshTokenVersion) {
      await prisma.user.update({
        where: { id: user.id },
        data: { refreshTokenVersion: { increment: 1 } },
      });
      clearRefreshTokenCookie(res);
      clearAccessTokenCookie(res);
      res.status(401).json({ error: 'Refresh token has been reused or revoked', code: 'TOKEN_REUSE_DETECTED' });
      return;
    }

    // Rotate: increment version so this token cannot be replayed
    await prisma.user.update({
      where: { id: user.id },
      data: { refreshTokenVersion: { increment: 1 } },
    });

    req.user = {
      id: decoded.id,
      tenantId: null,
      role: user.isSuperAdmin ? 'SUPERADMIN' : 'USER',
      isSuperAdmin: user.isSuperAdmin,
    };

    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid or expired refresh token' });
  }
};

export function getTenantId(req: Request): string {
  const id = req.user?.tenantId;
  if (!id) throw new Error('No tenant context available');
  return id;
}

export const requireRole = (allowedRoles: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    if (req.user.isSuperAdmin) {
      next();
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({ error: 'Forbidden: Insufficient privileges' });
      return;
    }

    next();
  };
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function validateUuidParam(paramName: string): (req: Request, res: Response, next: NextFunction) => void {
  return (req: Request, res: Response, next: NextFunction): void => {
    const value = req.params[paramName];
    if (!value || !UUID_REGEX.test(value)) {
      res.status(400).json({ error: `${paramName} inválido` });
      return;
    }
    next();
  };
}
