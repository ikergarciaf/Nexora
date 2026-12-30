import "express-async-errors";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import crypto from "crypto";
import compression from "compression";
import cookieParser from "cookie-parser";
import path from "path";
import { fileURLToPath } from "url";
import { apiRouter } from "./server/routes/api.ts";
import { webhookRouter } from "./server/routes/webhooks.ts";
import { gdprRouter } from "./server/routes/gdpr.ts";
import { uploadRouter } from "./server/routes/upload.ts";
import { publicRouter } from "./server/routes/public.ts";
import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import logger from "./server/services/logger.ts";
import prisma from "./server/db.ts";
import { csrfProtection } from "./server/middlewares/auth.ts";
import { validateStripePrices } from "./server/services/stripeService.ts";
import { errorHandler } from "./server/middlewares/errorHandler.ts";
import "dotenv/config";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function validateEnvironment(): void {
  const isProd = process.env.NODE_ENV === 'production';

  const CRITICAL = ['JWT_SECRET', 'DATABASE_URL'];
  const STRIPE_KEYS = ['STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET', 'STRIPE_PRICE_STARTER', 'STRIPE_PRICE_PRO', 'STRIPE_PRICE_PREMIUM'];
  const EMAIL_KEYS = ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS'];
  const AI_KEYS = ['GEMINI_API_KEY', 'GOOGLE_GENAI_API_KEY'];
  const AUTH_KEYS = ['VITE_GOOGLE_CLIENT_ID'];

  const required: string[] = [...CRITICAL];

  if (isProd) {
    required.push('CORS_ORIGIN', 'CRON_API_KEY');
  }

  const missing = required.filter(key => !process.env[key]);
  const warnings: string[] = [];

  if (missing.length > 0) {
    const msg = `Missing required environment variables: ${missing.join(', ')}`;
    console.error(msg);
    logger.fatal({ missing }, msg);
    process.exit(1);
  }

  if (!process.env.DATABASE_URL_DIRECT) {
    process.env.DATABASE_URL_DIRECT = process.env.DATABASE_URL;
    if (process.env.DATABASE_URL?.includes('pgbouncer')) {
      warnings.push('DATABASE_URL has ?pgbouncer=true but DATABASE_URL_DIRECT is not set. Set DATABASE_URL_DIRECT to the direct (non-pooled) connection URL for Prisma migrations.');
    } else {
      warnings.push('DATABASE_URL_DIRECT not set — auto-derived from DATABASE_URL. For Supabase, set DATABASE_URL_DIRECT to the direct connection (port 5432) and DATABASE_URL with ?pgbouncer=true (port 6543)');
    }
  }

  if (isProd) {
    const missingStripe = STRIPE_KEYS.filter(k => !process.env[k]);
    const resendConfigured = Boolean(process.env.RESEND_API_KEY && process.env.RESEND_FROM);
    const missingEmail = resendConfigured ? [] : EMAIL_KEYS.filter(k => !process.env[k]);
    if (missingStripe.length > 0) {
      warnings.push(`Stripe is not fully configured. Missing: ${missingStripe.join(', ')}`);
    }
    if (missingEmail.length > 0) {
      warnings.push(`Email is not fully configured. Missing: ${missingEmail.join(', ')}`);
    }
  } else {
    const devOptional = [...STRIPE_KEYS, ...EMAIL_KEYS, ...AI_KEYS, ...AUTH_KEYS, 'CORS_ORIGIN', 'CRON_API_KEY'];
    const devMissing = devOptional.filter(k => !process.env[k]);
    if (devMissing.length > 0) {
      warnings.push(`Development: missing optional vars: ${devMissing.join(', ')}`);
    }
  }

  const stripeWarnings = validateStripePrices();
  warnings.push(...stripeWarnings);

  if (process.env.NODE_ENV !== 'production' && process.env.JWT_SECRET?.startsWith('change-this')) {
    warnings.push('JWT_SECRET is still the default placeholder — generate a strong secret for production');
  }

  for (const w of warnings) {
    logger.warn(w);
  }
}

async function checkDatabaseConnection(): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch (err) {
    logger.error({ err: String(err) }, 'Database connection failed');
    if (String(err).includes('prepared statement')) {
      logger.error('If using Supabase PgBouncer, add ?pgbouncer=true to DATABASE_URL and set DATABASE_URL_DIRECT to the direct connection');
    }
    return false;
  }
}

async function startServer() {
  validateEnvironment();

  const dbConnected = await checkDatabaseConnection();
  if (!dbConnected) {
    console.error('Database connection failed');
    logger.error('Database connection failed');
    process.exit(1);
  }
  logger.info('Database connection verified');

  const app = express();
  const PORT = parseInt(process.env.PORT || '3000', 10);

  const isDev = process.env.NODE_ENV !== "production";
  app.use(helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: isDev ? false : {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "https://accounts.google.com"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        imgSrc: ["'self'", "data:", "blob:", "https:"],
        connectSrc: ["'self'", "https://*.stripe.com", "https://accounts.google.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        frameSrc: ["'self'", "https://accounts.google.com"],
      },
    },
  }));

  // Additional security headers
  if (!isDev) {
    app.use(helmet.hsts({ maxAge: 63072000, includeSubDomains: true, preload: true }));
    app.use(helmet.referrerPolicy({ policy: 'strict-origin-when-cross-origin' }));
  }

  app.use(compression());

  app.use((req, res, next) => {
    res.setTimeout(30_000, () => {
      res.status(503).json({ error: 'Request timeout' });
    });
    next();
  });

  app.use(cookieParser());

  const rawCors = process.env.CORS_ORIGIN;
  if (!rawCors && process.env.NODE_ENV === 'production') {
    const msg = 'CORS_ORIGIN is required in production — set it to your frontend URL (e.g. https://nexora.co)';
    console.error(msg);
    logger.fatal(msg);
    process.exit(1);
  }
  const corsOrigins = rawCors
    ? rawCors.split(',').map(s => s.trim()).filter(Boolean)
    : isDev
      ? ['http://localhost:3000', 'http://localhost:5173']
      : [];

  app.use(cors({
    origin: corsOrigins.length > 0 ? corsOrigins : false,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Tenant-ID', 'X-CSRF-Token'],
    credentials: true,
  }));

  app.use((req, res, next) => {
    const correlationId = (req.headers['x-correlation-id'] as string) || crypto.randomUUID();
    req.headers['x-correlation-id'] = correlationId;
    res.setHeader('x-correlation-id', correlationId);
    next();
  });

  app.use('/api/webhooks', webhookRouter);

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  const errorStats = { total: 0, byType: {} as Record<string, number>, lastError: null as string | null };

  app.get('/api/health', async (_req, res) => {
    const dbOk = await checkDatabaseConnection();
    const status = dbOk ? 'ok' : 'degraded';
    const statusCode = dbOk ? 200 : 503;
    const memory = process.memoryUsage();
    res.status(statusCode).json({
      status,
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development',
      memory: {
        rss: Math.round(memory.rss / 1024 / 1024) + 'MB',
        heapTotal: Math.round(memory.heapTotal / 1024 / 1024) + 'MB',
        heapUsed: Math.round(memory.heapUsed / 1024 / 1024) + 'MB',
      },
      errors: {
        total: errorStats.total,
        byType: errorStats.byType,
        lastError: errorStats.lastError,
      },
      message: dbOk ? 'Nexora API is online' : 'Database connection degraded',
    });
  });

  // Per-user rate limiting store
  const userRateLimitStore = new Map<string, { count: number; resetAt: number }>();
  const userRateLimitMiddleware = (maxPerWindow: number, windowMs: number) => {
    return (req: express.Request, res: express.Response, next: express.NextFunction) => {
      const key = req.user?.id || req.ip || 'anonymous';
      const now = Date.now();
      let entry = userRateLimitStore.get(key);
      if (!entry || entry.resetAt < now) {
        entry = { count: 0, resetAt: now + windowMs };
        userRateLimitStore.set(key, entry);
      }
      entry.count++;
      if (entry.count > maxPerWindow) {
        res.status(429).json({ error: "Demasiadas solicitudes. Inténtalo de nuevo más tarde." });
        return;
      }
      next();
    };
  };
  setInterval(() => {
    const now = Date.now();
    if (userRateLimitStore.size > 10_000) {
      for (const [key, entry] of userRateLimitStore) {
        if (entry.resetAt < now) userRateLimitStore.delete(key);
      }
      if (userRateLimitStore.size > 10_000) {
        const entries = [...userRateLimitStore.entries()]
          .sort((a, b) => a[1].resetAt - b[1].resetAt);
        const toDelete = entries.slice(0, Math.floor(entries.length * 0.2));
        for (const [key] of toDelete) userRateLimitStore.delete(key);
      }
    } else {
      for (const [key, entry] of userRateLimitStore) {
        if (entry.resetAt < now) userRateLimitStore.delete(key);
      }
    }
  }, 60_000).unref();

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => {
      if (req.user?.id) return req.user.id;
      return ipKeyGenerator(req.ip || '');
    },
    message: { error: "Demasiadas solicitudes. Inténtalo de nuevo en 15 minutos." },
  });
  app.use("/api", apiLimiter);

  app.use("/api/dashboard", userRateLimitMiddleware(200, 15 * 60 * 1000));
  app.use("/api/patients", userRateLimitMiddleware(200, 15 * 60 * 1000));
  app.use("/api/appointments", userRateLimitMiddleware(200, 15 * 60 * 1000));

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Demasiados intentos. Inténtalo de nuevo en 15 minutos." },
  });
  app.use("/api/auth/login", authLimiter);
  app.use("/api/auth/register", authLimiter);
  app.use("/api/auth/demo-register", authLimiter);
  app.use("/api/auth/forgot-password", authLimiter);
  app.use("/api/auth/reset-password", authLimiter);
  app.use("/api/auth/refresh", authLimiter);
  app.use("/api/auth/google", authLimiter);

  app.use('/api', (req, res, next) => {
    // Exempt only unauthenticated auth endpoints. Authenticated mutations such
    // as POST /auth/tenants must pass CSRF validation like the rest of the API.
    const csrfExemptPaths = [
      '/webhooks',
      '/health',
      '/public',
      '/auth/register',
      '/auth/login',
      '/auth/forgot-password',
      '/auth/reset-password',
      '/auth/google',
      '/auth/demo-register',
    ];
    const isExempt = csrfExemptPaths.some(path => req.path === path || req.path.startsWith(path + '/'));
    if (isExempt) {
      next();
      return;
    }
    csrfProtection(req, res, next);
  });

  app.use("/api", apiRouter);
  app.use("/api/gdpr", gdprRouter);
  app.use("/api/upload", uploadRouter);
  app.use("/api/public", publicRouter);

  // Only public clinic logos are served from this directory. Patient documents are never exposed via static hosting.
  app.get('/uploads/:filename', (req, res) => {
    const filename = path.basename(req.params.filename);
    if (!/^logo-[a-zA-Z0-9-]+\.(png|jpg|jpeg|gif|webp)$/.test(filename)) {
      return res.status(404).end();
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.sendFile(path.join(process.env.UPLOAD_DIR || path.resolve(process.cwd(), 'public', 'uploads'), filename));
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath, {
      maxAge: '1y',
      immutable: true,
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('.html')) {
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        }
      },
    }));
    app.get("*", (_req, res) => {
      res.sendFile(path.resolve(distPath, "index.html"));
    });
  }

  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    errorStats.total++;
    const type = err.name || 'UnknownError';
    errorStats.byType[type] = (errorStats.byType[type] || 0) + 1;
    errorStats.lastError = err.message;
    errorHandler(err, req, res, next);
  });

  const server = app.listen(PORT, "0.0.0.0", () => {
    const url = process.env.APP_URL || `http://localhost:${PORT}`;
    logger.info({ port: PORT, url }, `Nexora server running at ${url}`);
  });

  const shutdown = async () => {
    logger.info('Shutting down gracefully...');
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
    setTimeout(() => {
      logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, 10000).unref();
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  logger.error({ error: err }, 'Failed to start server');
  process.exit(1);
});
